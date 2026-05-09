"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  Package,
  Users,
  ShoppingCart,
  DollarSign,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";

export default function AdminDashboard() {
  const { user, hasHydrated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!hasHydrated) return;
    if (!user || user.role !== "admin") router.push("/");
  }, [user, hasHydrated]);

  const { data: ordersData } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: () => api.get("/orders?limit=5").then((r) => r.data),
  });

  const { data: productsData } = useQuery({
    queryKey: ["admin-products-count"],
    queryFn: () => api.get("/products?limit=1").then((r) => r.data),
  });

  const { data: usersData } = useQuery({
    queryKey: ["admin-users-count"],
    queryFn: () => api.get("/users?limit=1").then((r) => r.data),
  });

  const { data: lowStockData } = useQuery({
    queryKey: ["low-stock"],
    queryFn: () =>
      api.get("/products?inStock=false&limit=5").then((r) => r.data),
  });

  const totalOrders = ordersData?.meta?.total || 0;
  const totalProducts = productsData?.meta?.total || 0;
  const totalUsers = usersData?.meta?.total || 0;
  const revenue =
    ordersData?.data?.reduce((s: number, o: any) => s + (o.total || 0), 0) || 0;

  const statCards = [
    {
      label: "Total Revenue",
      value: `$${revenue.toFixed(2)}`,
      icon: DollarSign,
      color: "bg-green-50 text-green-600",
    },
    {
      label: "Total Orders",
      value: totalOrders,
      icon: ShoppingCart,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Products",
      value: totalProducts,
      icon: Package,
      color: "bg-purple-50 text-purple-600",
    },
    {
      label: "Users",
      value: totalUsers,
      icon: Users,
      color: "bg-orange-50 text-orange-600",
    },
  ];

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700",
    confirmed: "bg-blue-100 text-blue-700",
    delivered: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
  };

  const adminLinks = [
    {
      href: "/admin/products",
      label: "Manage Products",
      icon: Package,
      desc: "Add, edit, delete products",
    },
    {
      href: "/admin/orders",
      label: "Manage Orders",
      icon: ShoppingCart,
      desc: "View and update order status",
    },
    {
      href: "/admin/users",
      label: "Manage Users",
      icon: Users,
      desc: "View and manage users",
    },
    {
      href: "/admin/banners",
      label: "Manage Banners",
      icon: Package,
      desc: "Homepage & promo banners",
    },
  ];

  if (!hasHydrated || !user)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full" />
      </div>
    );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">
            Welcome back, {user?.name}
          </p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-white rounded-2xl border border-gray-100 p-5"
          >
            <div
              className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}
            >
              <Icon size={20} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-sm text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-gray-900">Recent Orders</h2>
            <Link
              href="/admin/orders"
              className="text-indigo-600 text-sm hover:underline"
            >
              View all
            </Link>
          </div>
          {!ordersData?.data?.length ? (
            <p className="text-gray-400 text-sm text-center py-8">
              No orders yet
            </p>
          ) : (
            <div className="space-y-3">
              {ordersData.data.slice(0, 5).map((order: any) => (
                <div
                  key={order._id}
                  className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-gray-500">
                      {order.user?.name || "Guest"} ·{" "}
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900">
                      ${order.total?.toFixed(2)}
                    </p>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full capitalize ${statusColors[order.status] || "bg-gray-100 text-gray-600"}`}
                    >
                      {order.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick links + Low stock */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Quick Actions</h2>
            <div className="space-y-2">
              {adminLinks.map(({ href, label, icon: Icon, desc }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-indigo-50 transition group"
                >
                  <div className="w-8 h-8 bg-indigo-100 group-hover:bg-indigo-200 rounded-lg flex items-center justify-center text-indigo-600 transition">
                    <Icon size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{label}</p>
                    <p className="text-xs text-gray-500">{desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {lowStockData?.data?.length > 0 && (
            <div className="bg-white rounded-2xl border border-orange-100 p-6">
              <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <AlertTriangle size={16} className="text-orange-500" /> Low
                Stock
              </h2>
              <div className="space-y-2">
                {lowStockData.data.slice(0, 4).map((p: any) => (
                  <div
                    key={p._id}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-gray-700 truncate">{p.name}</span>
                    <span
                      className={`font-medium ml-2 ${p.stock === 0 ? "text-red-600" : "text-orange-600"}`}
                    >
                      {p.stock === 0 ? "Out" : `${p.stock} left`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Package,
  DollarSign,
  ShoppingCart,
  Plus,
  Pencil,
  Trash2,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Product } from "@/types";
import { toast } from "@/lib/toast";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  processing: "bg-purple-100 text-purple-700",
  shipped: "bg-indigo-100 text-indigo-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function SellerDashboard() {
  const { user, hasHydrated } = useAuthStore();
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"overview" | "products" | "orders">(
    "overview",
  );

  useEffect(() => {
    if (!hasHydrated) return;
    if (!user || (user.role !== "seller" && user.role !== "admin"))
      router.push("/");
  }, [user, hasHydrated]);

  const { data: stats } = useQuery({
    queryKey: ["seller-stats"],
    queryFn: () => api.get("/users/seller/stats").then((r) => r.data.data),
    enabled: tab === "overview",
  });

  const { data: products, isLoading: loadingProducts } = useQuery({
    queryKey: ["seller-products"],
    queryFn: () =>
      api
        .get(`/products?seller=${(user as any)?._id || user?.id}&limit=20`)
        .then((r) => r.data),
    enabled: tab === "products" && !!user,
  });

  const { data: orders } = useQuery({
    queryKey: ["seller-orders"],
    queryFn: () => api.get("/orders/my?limit=20").then((r) => r.data),
    enabled: tab === "orders",
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["seller-products"] });
      toast.success("Product deleted");
    },
    onError: () => toast.error("Delete failed"),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["seller-orders"] });
      toast.success("Status updated");
    },
  });

  const tabs = [
    { id: "overview", label: "Overview", icon: TrendingUp },
    { id: "products", label: "Products", icon: Package },
    { id: "orders", label: "Orders", icon: ShoppingCart },
  ] as const;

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
          <h1 className="text-2xl font-bold text-gray-900">Seller Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">
            {user?.name} ·{" "}
            <span className="text-indigo-600 capitalize">{user?.role}</span>
          </p>
        </div>
        {tab === "products" && (
          <Link
            href="/admin/products"
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition"
          >
            <Plus size={16} /> Add Product
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-8 w-fit">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              tab === id
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Total Earnings",
                value: `$${(stats?.totalRevenue || 0).toFixed(2)}`,
                icon: DollarSign,
                color: "text-green-600 bg-green-50",
              },
              {
                label: "Pending Payout",
                value: `$${(stats?.pendingPayout || 0).toFixed(2)}`,
                icon: TrendingUp,
                color: "text-orange-600 bg-orange-50",
              },
              {
                label: "Products",
                value: stats?.totalProducts || 0,
                icon: Package,
                color: "text-blue-600 bg-blue-50",
              },
              {
                label: "Recent Orders",
                value: stats?.recentOrders?.length || 0,
                icon: ShoppingCart,
                color: "text-purple-600 bg-purple-50",
              },
            ].map(({ label, value, icon: Icon, color }) => (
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

          {stats?.recentOrders?.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h3 className="font-semibold text-gray-900 mb-4">
                Recent Orders
              </h3>
              <div className="space-y-3">
                {stats.recentOrders.map((order: any) => (
                  <div
                    key={order._id}
                    className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs font-medium px-2.5 py-1 rounded-full capitalize ${statusColors[order.status] || "bg-gray-100 text-gray-600"}`}
                      >
                        {order.status}
                      </span>
                      <span className="font-bold text-sm text-gray-900">
                        ${order.total?.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="font-semibold text-indigo-900">Pending Payout</p>
              <p className="text-sm text-indigo-600 mt-0.5">
                Payouts are processed every Monday
              </p>
            </div>
            <p className="text-2xl font-bold text-indigo-700">
              ${(stats?.pendingPayout || 0).toFixed(2)}
            </p>
          </div>
        </div>
      )}

      {/* Products */}
      {tab === "products" && (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {loadingProducts ? (
            <div className="p-8 text-center text-gray-400">Loading...</div>
          ) : !products?.data?.length ? (
            <div className="p-12 text-center">
              <Package size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 mb-4">No products yet</p>
              <Link
                href="/admin/products"
                className="text-indigo-600 text-sm font-medium hover:underline"
              >
                Add your first product
              </Link>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-5 py-3.5 font-medium text-gray-600">
                    Product
                  </th>
                  <th className="text-left px-4 py-3.5 font-medium text-gray-600 hidden sm:table-cell">
                    Price
                  </th>
                  <th className="text-left px-4 py-3.5 font-medium text-gray-600 hidden md:table-cell">
                    Stock
                  </th>
                  <th className="text-right px-5 py-3.5 font-medium text-gray-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {products.data.map((p: Product) => (
                  <tr key={p._id} className="hover:bg-gray-50/50">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden relative shrink-0">
                          {p.images?.[0] ? (
                            <Image
                              src={p.images[0]}
                              alt={p.name}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              📦
                            </div>
                          )}
                        </div>
                        <p className="font-medium text-gray-900 line-clamp-1">
                          {p.name}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-semibold text-gray-900 hidden sm:table-cell">
                      ${p.price.toFixed(2)}
                    </td>
                    <td className="px-4 py-4 hidden md:table-cell">
                      <span
                        className={`font-medium ${p.stock === 0 ? "text-red-600" : p.stock < 10 ? "text-orange-500" : "text-green-600"}`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/products/${p.slug}`}
                          className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                        >
                          <Pencil size={15} />
                        </Link>
                        <button
                          onClick={() => deleteMutation.mutate(p._id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Orders */}
      {tab === "orders" && (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {!orders?.data?.length ? (
            <div className="p-12 text-center text-gray-400">
              <ShoppingCart size={40} className="mx-auto mb-3 opacity-50" />
              <p>No orders yet</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-5 py-3.5 font-medium text-gray-600">
                    Order
                  </th>
                  <th className="text-left px-4 py-3.5 font-medium text-gray-600 hidden sm:table-cell">
                    Date
                  </th>
                  <th className="text-left px-4 py-3.5 font-medium text-gray-600">
                    Total
                  </th>
                  <th className="text-left px-4 py-3.5 font-medium text-gray-600">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.data.map((order: any) => (
                  <tr key={order._id} className="hover:bg-gray-50/50">
                    <td className="px-5 py-4">
                      <Link
                        href={`/orders/${order._id}`}
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-4 text-gray-500 hidden sm:table-cell">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-4 font-bold text-gray-900">
                      ${order.total?.toFixed(2)}
                    </td>
                    <td className="px-4 py-4">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          updateStatusMutation.mutate({
                            id: order._id,
                            status: e.target.value,
                          })
                        }
                        className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer ${statusColors[order.status] || "bg-gray-100 text-gray-600"}`}
                      >
                        {[
                          "pending",
                          "confirmed",
                          "processing",
                          "shipped",
                          "delivered",
                          "cancelled",
                        ].map((s) => (
                          <option
                            key={s}
                            value={s}
                            className="bg-white text-gray-900 capitalize"
                          >
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

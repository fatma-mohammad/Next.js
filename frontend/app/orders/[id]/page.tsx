"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";
import { Order } from "@/types";
import { Package, ChevronRight } from "lucide-react";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  processing: "bg-purple-100 text-purple-700",
  shipped: "bg-indigo-100 text-indigo-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
  refunded: "bg-gray-100 text-gray-700",
};

export default function MyOrdersPage() {
  const { user, hasHydrated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!hasHydrated) return;
    if (!user) router.push("/auth/login?next=/orders/my");
  }, [user, hasHydrated]);

  const { data, isLoading } = useQuery<{ data: Order[] }>({
    queryKey: ["my-orders"],
    queryFn: () => api.get("/orders/my").then((r) => r.data),
    enabled: !!user,
  });

  const orders = data?.data || [];

  if (!hasHydrated || !user) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">My Orders</h1>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-gray-100 p-6 animate-pulse h-24"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-24">
          <Package size={64} className="mx-auto text-gray-300 mb-4" />
          <p className="text-xl font-semibold text-gray-700 mb-2">
            No orders yet
          </p>
          <p className="text-gray-500 mb-6">
            Start shopping to see your orders here.
          </p>
          <Link
            href="/products"
            className="inline-block bg-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-indigo-700 transition"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order._id}
              href={`/orders/${order._id}`}
              className="block bg-white rounded-2xl border border-gray-100 p-6 hover:border-indigo-200 hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-900">
                    #{order.orderNumber}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    {order.items.length} item
                    {order.items.length !== 1 ? "s" : ""} ·{" "}
                    {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-bold text-gray-900">
                      ${order.total.toFixed(2)}
                    </p>
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded-full capitalize ${statusColors[order.status] || "bg-gray-100 text-gray-600"}`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <ChevronRight size={18} className="text-gray-400" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Order, OrderStatus } from '@/types';
import Link from 'next/link';
import { toast } from '@/lib/toast';
import { Eye } from 'lucide-react';

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-blue-100 text-blue-700',
  processing: 'bg-purple-100 text-purple-700',
  shipped: 'bg-indigo-100 text-indigo-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
  refunded: 'bg-gray-100 text-gray-700',
};

const allStatuses: OrderStatus[] = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export default function AdminOrdersPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-all-orders', page, statusFilter],
    queryFn: () => api.get(`/orders?page=${page}&limit=15${statusFilter ? `&status=${statusFilter}` : ''}`).then(r => r.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-all-orders'] });
      toast.success('Order status updated');
    },
    onError: () => toast.error('Update failed'),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-xl px-4 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Statuses</option>
          {allStatuses.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left px-5 py-3.5 font-medium text-gray-600">Order</th>
              <th className="text-left px-4 py-3.5 font-medium text-gray-600 hidden md:table-cell">Customer</th>
              <th className="text-left px-4 py-3.5 font-medium text-gray-600 hidden sm:table-cell">Date</th>
              <th className="text-left px-4 py-3.5 font-medium text-gray-600">Total</th>
              <th className="text-left px-4 py-3.5 font-medium text-gray-600">Status</th>
              <th className="text-right px-5 py-3.5 font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {data?.data?.map((order: Order & { user?: { name: string; email: string } }) => (
              <tr key={order._id} className="hover:bg-gray-50/50 transition">
                <td className="px-5 py-4">
                  <p className="font-semibold text-gray-900">{order.orderNumber}</p>
                  <p className="text-xs text-gray-500 capitalize">{order.paymentMethod === 'cod' ? 'Cash' : 'Card'} · {order.paymentStatus}</p>
                </td>
                <td className="px-4 py-4 hidden md:table-cell">
                  <p className="text-gray-700">{(order as any).user?.name || 'Guest'}</p>
                  <p className="text-xs text-gray-400">{(order as any).user?.email || order.guestEmail}</p>
                </td>
                <td className="px-4 py-4 text-gray-500 hidden sm:table-cell">
                  {new Date(order.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-4 font-bold text-gray-900">${order.total.toFixed(2)}</td>
                <td className="px-4 py-4">
                  <select
                    value={order.status}
                    onChange={(e) => updateMutation.mutate({ id: order._id, status: e.target.value as OrderStatus })}
                    className={`text-xs font-medium px-2.5 py-1 rounded-full border-0 cursor-pointer capitalize focus:outline-none focus:ring-2 focus:ring-indigo-500 ${statusColors[order.status] || 'bg-gray-100 text-gray-600'}`}
                  >
                    {allStatuses.map(s => <option key={s} value={s} className="bg-white text-gray-900">{s}</option>)}
                  </select>
                </td>
                <td className="px-5 py-4">
                  <div className="flex justify-end">
                    <Link href={`/orders/${order._id}`} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition">
                      <Eye size={15} />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {data?.meta && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100">
            <p className="text-sm text-gray-500">{data.meta.total} orders</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm disabled:opacity-40">Prev</button>
              <button onClick={() => setPage(p => p + 1)} disabled={page >= data.meta.pages} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

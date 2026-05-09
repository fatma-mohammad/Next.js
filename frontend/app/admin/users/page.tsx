'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { User } from '@/types';
import { Search, UserX, UserCheck } from 'lucide-react';
import { toast } from '@/lib/toast';

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-users', page, search],
    queryFn: () => api.get(`/users?page=${page}&limit=15${search ? `&search=${search}` : ''}`).then(r => r.data),
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/users/${id}/status`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User status updated');
    },
    onError: () => toast.error('Update failed'),
  });

  const roleColors: Record<string, string> = {
    admin: 'bg-red-100 text-red-700',
    seller: 'bg-purple-100 text-purple-700',
    customer: 'bg-blue-100 text-blue-700',
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Users</h1>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search users..."
            className="pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left px-5 py-3.5 font-medium text-gray-600">User</th>
              <th className="text-left px-4 py-3.5 font-medium text-gray-600 hidden md:table-cell">Role</th>
              <th className="text-left px-4 py-3.5 font-medium text-gray-600 hidden sm:table-cell">Joined</th>
              <th className="text-left px-4 py-3.5 font-medium text-gray-600">Status</th>
              <th className="text-right px-5 py-3.5 font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {data?.data?.map((user: User & { createdAt: string }) => (
              <tr key={user.id} className="hover:bg-gray-50/50 transition">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm shrink-0">
                      {user.name[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{user.name}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4 hidden md:table-cell">
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full capitalize ${roleColors[user.role] || 'bg-gray-100'}`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-4 py-4 text-gray-500 hidden sm:table-cell">
                  {new Date((user as any).createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-4">
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${(user as any).isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {(user as any).isActive ? 'Active' : 'Banned'}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex justify-end">
                    <button
                      onClick={() => toggleMutation.mutate((user as any)._id)}
                      className={`p-1.5 rounded-lg transition ${(user as any).isActive ? 'text-gray-400 hover:text-red-600 hover:bg-red-50' : 'text-gray-400 hover:text-green-600 hover:bg-green-50'}`}
                      title={(user as any).isActive ? 'Ban user' : 'Activate user'}
                    >
                      {(user as any).isActive ? <UserX size={16} /> : <UserCheck size={16} />}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {data?.meta && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100">
            <p className="text-sm text-gray-500">{data.meta.total} users</p>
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

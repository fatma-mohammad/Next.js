'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { useRouter } from 'next/navigation';
import { User, Package, Heart, MapPin, Lock, LogOut } from 'lucide-react';
import { toast } from '@/lib/toast';
import Image from 'next/image';
import Link from 'next/link';
import { Order, Product } from '@/types';

type Tab = 'profile' | 'orders' | 'wishlist' | 'addresses' | 'password';

export default function ProfilePage() {
  const { user, setAuth, clearAuth } = useAuthStore();
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('profile');
  const [form, setForm] = useState({ name: user?.name || '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  const { data: orders } = useQuery<{ data: Order[] }>({
    queryKey: ['my-orders'],
    queryFn: () => api.get('/orders/my').then(r => r.data),
    enabled: tab === 'orders',
  });

  const { data: wishlistData } = useQuery<{ data: { wishlist: Product[] } }>({
    queryKey: ['me'],
    queryFn: () => api.get('/auth/me').then(r => r.data),
    enabled: tab === 'wishlist',
  });

  const profileMutation = useMutation({
    mutationFn: () => api.patch('/users/profile', form),
    onSuccess: (res) => {
      setAuth(res.data.data, useAuthStore.getState().accessToken!);
      toast.success('Profile updated');
    },
    onError: () => toast.error('Update failed'),
  });

  const passwordMutation = useMutation({
    mutationFn: () => api.patch('/users/password', passwords),
    onSuccess: () => {
      toast.success('Password changed');
      setPasswords({ currentPassword: '', newPassword: '' });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const handleLogout = async () => {
    await api.post('/auth/logout').catch(() => {});
    clearAuth();
    router.push('/');
  };

  if (!user) {
    router.push('/auth/login');
    return null;
  }

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-700',
    confirmed: 'bg-blue-100 text-blue-700',
    processing: 'bg-purple-100 text-purple-700',
    shipped: 'bg-indigo-100 text-indigo-700',
    delivered: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'password', label: 'Password', icon: Lock },
  ] as const;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="grid md:grid-cols-4 gap-8">
        {/* Sidebar */}
        <aside className="md:col-span-1">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center mb-4">
            <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-2xl mx-auto mb-3">
              {user.avatar ? (
                <Image src={user.avatar} alt={user.name} width={64} height={64} className="rounded-full object-cover" />
              ) : (
                user.name[0].toUpperCase()
              )}
            </div>
            <p className="font-semibold text-gray-900">{user.name}</p>
            <p className="text-sm text-gray-500">{user.email}</p>
            <span className="mt-2 inline-block text-xs px-2 py-0.5 bg-indigo-100 text-indigo-600 rounded-full capitalize">{user.role}</span>
          </div>

          <nav className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`w-full flex items-center gap-3 px-5 py-3.5 text-sm font-medium transition ${
                  tab === id ? 'bg-indigo-50 text-indigo-600 border-r-2 border-indigo-600' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-5 py-3.5 text-sm font-medium text-red-500 hover:bg-red-50 transition"
            >
              <LogOut size={16} /> Logout
            </button>
          </nav>
        </aside>

        {/* Main content */}
        <div className="md:col-span-3">
          {tab === 'profile' && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Edit Profile</h2>
              <form onSubmit={(e) => { e.preventDefault(); profileMutation.mutate(); }} className="space-y-5 max-w-md">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                  <input value={user.email} disabled className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-gray-50 text-gray-400" />
                </div>
                <button
                  type="submit"
                  disabled={profileMutation.isPending}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition disabled:opacity-70"
                >
                  {profileMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          )}

          {tab === 'orders' && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">My Orders</h2>
              {!orders?.data?.length ? (
                <div className="text-center py-12 text-gray-400">
                  <Package size={40} className="mx-auto mb-3 opacity-50" />
                  <p>No orders yet</p>
                  <Link href="/products" className="text-indigo-600 text-sm mt-2 inline-block hover:underline">Start shopping</Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.data.map((order) => (
                    <Link key={order._id} href={`/orders/${order._id}`} className="block border border-gray-100 rounded-xl p-4 hover:border-indigo-200 transition">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">{order.orderNumber}</p>
                          <p className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                        </div>
                        <span className={`text-xs font-medium px-2.5 py-1 rounded-full capitalize ${statusColors[order.status] || 'bg-gray-100 text-gray-600'}`}>
                          {order.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">{order.items.length} item{order.items.length !== 1 ? 's' : ''}</span>
                        <span className="font-bold text-gray-900">${order.total.toFixed(2)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">My Wishlist</h2>
              {!wishlistData?.data?.wishlist?.length ? (
                <div className="text-center py-12 text-gray-400">
                  <Heart size={40} className="mx-auto mb-3 opacity-50" />
                  <p>No saved items yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {wishlistData.data.wishlist.map((product: any) => (
                    <Link key={product._id} href={`/products/${product.slug}`} className="border border-gray-100 rounded-xl overflow-hidden hover:shadow-md transition">
                      <div className="aspect-square bg-gray-100 relative">
                        {product.images?.[0] && <Image src={product.images[0]} alt={product.name} fill className="object-cover" />}
                      </div>
                      <div className="p-3">
                        <p className="text-sm font-medium text-gray-900 line-clamp-1">{product.name}</p>
                        <p className="text-indigo-600 font-bold text-sm mt-1">${product.price?.toFixed(2)}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Saved Addresses</h2>
              {!user.addresses?.length ? (
                <div className="text-center py-12 text-gray-400">
                  <MapPin size={40} className="mx-auto mb-3 opacity-50" />
                  <p>No saved addresses</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {user.addresses.map((addr) => (
                    <div key={addr._id} className="border border-gray-100 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-semibold text-gray-900">{addr.label}</span>
                        {addr.isDefault && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Default</span>}
                      </div>
                      <p className="text-sm text-gray-600">{addr.street}, {addr.city}, {addr.country}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'password' && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Change Password</h2>
              <form onSubmit={(e) => { e.preventDefault(); passwordMutation.mutate(); }} className="space-y-5 max-w-md">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Current Password</label>
                  <input
                    type="password"
                    required
                    value={passwords.currentPassword}
                    onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={passwords.newPassword}
                    onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                {passwordMutation.isError && (
                  <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                    {(passwordMutation.error as any)?.response?.data?.message || 'Failed'}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={passwordMutation.isPending}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition disabled:opacity-70"
                >
                  {passwordMutation.isPending ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

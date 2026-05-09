'use client';

import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import { useCartStore } from '@/store/cart.store';
import { ShoppingCart, User, Search, Menu, X, Package, Wallet, LayoutDashboard, Store } from 'lucide-react';
import { useState } from 'react';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function Navbar() {
  const { user, clearAuth } = useAuthStore();
  const { itemCount, toggleCart } = useCartStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) { router.push(`/products?search=${encodeURIComponent(search)}`); setMenuOpen(false); }
  };

  const handleLogout = async () => {
    await api.post('/auth/logout').catch(() => {});
    clearAuth();
    router.push('/');
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          <Link href="/" className="text-xl font-bold text-indigo-600 shrink-0">shopify</Link>

          <form onSubmit={handleSearch} className="flex-1 max-w-xl hidden md:flex">
            <div className="relative w-full">
              <input
                value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-4 pr-10 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-600">
                <Search size={16} />
              </button>
            </div>
          </form>

          <div className="flex items-center gap-2">
            <button onClick={toggleCart} className="relative p-2 text-gray-600 hover:text-indigo-600">
              <ShoppingCart size={22} />
              {itemCount() > 0 && (
                <span className="absolute -top-1 -right-1 bg-indigo-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {itemCount()}
                </span>
              )}
            </button>

            {user ? (
              <div className="relative group">
                <button className="flex items-center gap-2 text-sm text-gray-700 hover:text-indigo-600 px-2 py-1">
                  <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
                    {user.name[0].toUpperCase()}
                  </div>
                  <span className="hidden md:inline">{user.name.split(' ')[0]}</span>
                </button>
                <div className="absolute right-0 mt-1 w-52 bg-white border border-gray-100 rounded-2xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all py-1">
                  <div className="px-4 py-3 border-b border-gray-50">
                    <p className="text-sm font-semibold text-gray-900">{user.name}</p>
                    <p className="text-xs text-gray-400 capitalize">{user.role}</p>
                  </div>
                  <Link href="/profile" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">
                    <User size={14} /> Profile
                  </Link>
                  <Link href="/orders/my" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">
                    <Package size={14} /> My Orders
                  </Link>
                  <Link href="/wallet" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">
                    <Wallet size={14} /> Wallet
                  </Link>
                  {user.role === 'seller' && (
                    <Link href="/seller/dashboard" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-indigo-600 hover:bg-indigo-50">
                      <Store size={14} /> Seller Dashboard
                    </Link>
                  )}
                  {user.role === 'admin' && (
                    <Link href="/admin/dashboard" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-indigo-600 hover:bg-indigo-50">
                      <LayoutDashboard size={14} /> Admin Panel
                    </Link>
                  )}
                  <div className="border-t border-gray-50 mt-1">
                    <button onClick={handleLogout} className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                      Logout
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <Link href="/auth/login" className="text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-lg transition">
                Login
              </Link>
            )}

            <button className="md:hidden p-2 text-gray-600" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden pb-4 space-y-3 border-t border-gray-100 pt-4">
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none"
              />
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium">Go</button>
            </form>
            <Link href="/products" onClick={() => setMenuOpen(false)} className="block text-sm text-gray-700 py-1 hover:text-indigo-600">All Products</Link>
            {user?.role === 'seller' && (
              <Link href="/seller/dashboard" onClick={() => setMenuOpen(false)} className="block text-sm text-indigo-600 py-1">Seller Dashboard</Link>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}

'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Product } from '@/types';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import Image from 'next/image';
import { toast } from '@/lib/toast';

interface ProductForm {
  name: string;
  description: string;
  price: string;
  comparePrice: string;
  stock: string;
  category: string;
  sku: string;
  isFeatured: boolean;
}

const emptyForm: ProductForm = {
  name: '', description: '', price: '', comparePrice: '',
  stock: '', category: '', sku: '', isFeatured: false,
};

export default function AdminProductsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);

  const { data } = useQuery({
    queryKey: ['admin-products', page, search],
    queryFn: () => api.get(`/products?page=${page}&limit=10${search ? `&search=${search}` : ''}`).then(r => r.data),
  });

  const { data: cats } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-products'] }); toast.success('Product deleted'); },
    onError: () => toast.error('Delete failed'),
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const body = new FormData();
      Object.entries(form).forEach(([k, v]) => body.append(k, String(v)));
      return editing
        ? api.patch(`/products/${editing._id}`, body)
        : api.post('/products', body);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-products'] });
      toast.success(editing ? 'Product updated' : 'Product created');
      setShowModal(false);
      setEditing(null);
      setForm(emptyForm);
    },
    onError: () => toast.error('Save failed'),
  });

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name, description: p.description, price: String(p.price),
      comparePrice: String(p.comparePrice || ''), stock: String(p.stock),
      category: (p.category as any)?._id || String(p.category),
      sku: p.sku || '', isFeatured: p.isFeatured,
    });
    setShowModal(true);
  };

  const set = (k: keyof ProductForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Products</h1>
        <button
          onClick={() => { setEditing(null); setForm(emptyForm); setShowModal(true); }}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition"
        >
          <Plus size={16} /> Add Product
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search products..."
          className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left px-5 py-3.5 font-medium text-gray-600">Product</th>
              <th className="text-left px-4 py-3.5 font-medium text-gray-600 hidden md:table-cell">Category</th>
              <th className="text-left px-4 py-3.5 font-medium text-gray-600">Price</th>
              <th className="text-left px-4 py-3.5 font-medium text-gray-600 hidden sm:table-cell">Stock</th>
              <th className="text-right px-5 py-3.5 font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {data?.data?.map((p: Product) => (
              <tr key={p._id} className="hover:bg-gray-50/50 transition">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden relative shrink-0">
                      {p.images?.[0] ? <Image src={p.images[0]} alt={p.name} fill className="object-cover" /> : <div className="w-full h-full flex items-center justify-center">📦</div>}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 line-clamp-1">{p.name}</p>
                      {p.isFeatured && <span className="text-xs text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded">Featured</span>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4 text-gray-600 hidden md:table-cell">{(p.category as any)?.name}</td>
                <td className="px-4 py-4 font-semibold text-gray-900">${p.price.toFixed(2)}</td>
                <td className="px-4 py-4 hidden sm:table-cell">
                  <span className={`font-medium ${p.stock === 0 ? 'text-red-600' : p.stock < 10 ? 'text-orange-600' : 'text-green-600'}`}>
                    {p.stock}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => openEdit(p)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => deleteMutation.mutate(p._id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {data?.meta && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100">
            <p className="text-sm text-gray-500">{data.meta.total} products</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm disabled:opacity-40">Prev</button>
              <button onClick={() => setPage(p => p + 1)} disabled={page >= data.meta.pages} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-gray-900 mb-5">{editing ? 'Edit Product' : 'New Product'}</h3>
            <div className="space-y-4">
              {([
                { k: 'name', label: 'Name', type: 'text' },
                { k: 'price', label: 'Price', type: 'number' },
                { k: 'comparePrice', label: 'Compare Price', type: 'number' },
                { k: 'stock', label: 'Stock', type: 'number' },
                { k: 'sku', label: 'SKU', type: 'text' },
              ] as const).map(({ k, label, type }) => (
                <div key={k}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  <input type={type} value={form[k] as string} onChange={set(k)} className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
              ))}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select value={form.category} onChange={set('category')} className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  <option value="">Select category</option>
                  {cats?.data?.map((c: any) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={form.description} onChange={set('description')} rows={3} className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.isFeatured} onChange={set('isFeatured')} className="rounded" />
                <span className="text-sm text-gray-700">Featured product</span>
              </label>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="px-5 py-2.5 border border-gray-300 rounded-xl text-sm font-medium hover:bg-gray-50 transition">Cancel</button>
              <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl text-sm font-medium transition disabled:opacity-70">
                {saveMutation.isPending ? 'Saving...' : editing ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

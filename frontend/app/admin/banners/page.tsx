'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import Image from 'next/image';
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import { toast } from '@/lib/toast';

interface BannerForm {
  title: string;
  subtitle: string;
  link: string;
  buttonText: string;
  position: 'hero' | 'sidebar' | 'promo';
  order: string;
  isActive: boolean;
}

const emptyForm: BannerForm = {
  title: '', subtitle: '', link: '', buttonText: '',
  position: 'hero', order: '0', isActive: true,
};

export default function AdminBannersPage() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<BannerForm>(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const { data } = useQuery({
    queryKey: ['admin-banners'],
    queryFn: () => api.get('/banners').then(r => r.data),
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (imageFile) fd.append('image', imageFile);
      return editing
        ? api.patch(`/banners/${editing._id}`, fd)
        : api.post('/banners', fd);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-banners'] });
      toast.success(editing ? 'Banner updated' : 'Banner created');
      setShowModal(false);
      setEditing(null);
      setForm(emptyForm);
      setImageFile(null);
    },
    onError: () => toast.error('Save failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/banners/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-banners'] }); toast.success('Banner deleted'); },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/banners/${id}`, { isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-banners'] }),
  });

  const openEdit = (b: any) => {
    setEditing(b);
    setForm({ title: b.title, subtitle: b.subtitle || '', link: b.link || '', buttonText: b.buttonText || '', position: b.position, order: String(b.order), isActive: b.isActive });
    setShowModal(true);
  };

  const set = (k: keyof BannerForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });

  const positionLabels: Record<string, string> = { hero: 'Hero (Homepage main)', sidebar: 'Sidebar', promo: 'Promo Strip' };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Banners</h1>
          <p className="text-sm text-gray-500 mt-1">Manage homepage & promotional banners</p>
        </div>
        <button
          onClick={() => { setEditing(null); setForm(emptyForm); setShowModal(true); }}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition"
        >
          <Plus size={16} /> New Banner
        </button>
      </div>

      {/* Position groups */}
      {(['hero', 'sidebar', 'promo'] as const).map((pos) => {
        const banners = data?.data?.filter((b: any) => b.position === pos) || [];
        return (
          <div key={pos} className="mb-8">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">{positionLabels[pos]}</h2>
            {banners.length === 0 ? (
              <div className="bg-white border border-dashed border-gray-200 rounded-2xl p-6 text-center text-gray-400 text-sm">
                No banners for this position
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {banners.map((banner: any) => (
                  <div key={banner._id} className={`bg-white rounded-2xl border overflow-hidden ${banner.isActive ? 'border-gray-100' : 'border-gray-200 opacity-60'}`}>
                    <div className="relative aspect-video bg-gray-100">
                      {banner.image ? (
                        <Image src={banner.image} alt={banner.title} fill className="object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300 text-3xl">🖼️</div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-end p-3">
                        <div>
                          <p className="text-white font-semibold text-sm">{banner.title}</p>
                          {banner.subtitle && <p className="text-white/70 text-xs">{banner.subtitle}</p>}
                        </div>
                      </div>
                    </div>
                    <div className="p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500">Order: {banner.order}</span>
                        {banner.buttonText && <span className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded">{banner.buttonText}</span>}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => toggleMutation.mutate({ id: banner._id, isActive: !banner.isActive })}
                          className={`p-1.5 rounded-lg transition ${banner.isActive ? 'text-green-600 hover:bg-green-50' : 'text-gray-400 hover:bg-gray-50'}`}
                        >
                          {banner.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                        </button>
                        <button onClick={() => openEdit(banner)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => deleteMutation.mutate(banner._id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-gray-900 mb-5">{editing ? 'Edit Banner' : 'New Banner'}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Banner Image</label>
                <input
                  type="file" accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:text-sm file:font-medium hover:file:bg-indigo-100"
                />
              </div>

              {[
                { k: 'title', label: 'Title *' },
                { k: 'subtitle', label: 'Subtitle' },
                { k: 'link', label: 'Link URL' },
                { k: 'buttonText', label: 'Button Text' },
                { k: 'order', label: 'Display Order' },
              ].map(({ k, label }) => (
                <div key={k}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  <input
                    value={form[k as keyof BannerForm] as string}
                    onChange={set(k as keyof BannerForm)}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              ))}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Position</label>
                <select
                  value={form.position} onChange={set('position')}
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {Object.entries(positionLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.isActive} onChange={set('isActive')} className="rounded" />
                <span className="text-sm text-gray-700">Active (visible on site)</span>
              </label>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="px-5 py-2.5 border border-gray-300 rounded-xl text-sm font-medium hover:bg-gray-50 transition">
                Cancel
              </button>
              <button
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending || !form.title}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl text-sm font-medium transition disabled:opacity-70"
              >
                {saveMutation.isPending ? 'Saving...' : editing ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

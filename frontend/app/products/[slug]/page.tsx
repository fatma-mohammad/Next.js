'use client';

import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { Product, Review } from '@/types';
import Image from 'next/image';
import { useState } from 'react';
import { ShoppingCart, Heart, Star, Truck, Shield, RotateCcw } from 'lucide-react';
import { useCartStore } from '@/store/cart.store';
import { toast } from '@/lib/toast';

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { setCart, toggleCart } = useCartStore();
  const [qty, setQty] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);

  const { data: product, isLoading } = useQuery<Product>({
    queryKey: ['product', slug],
    queryFn: () => api.get(`/products/${slug}`).then(r => r.data.data),
  });

  const { data: reviews } = useQuery<Review[]>({
    queryKey: ['reviews', product?._id],
    queryFn: () => api.get(`/products/${product!._id}/reviews`).then(r => r.data.data),
    enabled: !!product,
  });

  const addToCart = useMutation({
    mutationFn: () => api.post('/cart/items', { productId: product!._id, quantity: qty }),
    onSuccess: (res) => {
      setCart(res.data.data);
      toggleCart();
      toast.success('Added to cart');
    },
    onError: () => toast.error('Failed to add to cart'),
  });

  if (isLoading) return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="grid md:grid-cols-2 gap-12">
        <div className="bg-gray-100 rounded-2xl aspect-square animate-pulse" />
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-6 bg-gray-100 rounded animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );

  if (!product) return <div className="text-center py-24 text-gray-400">Product not found</div>;

  const discount = product.comparePrice
    ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="grid md:grid-cols-2 gap-12">
        {/* Images */}
        <div>
          <div className="relative aspect-square bg-gray-100 rounded-2xl overflow-hidden mb-4">
            {product.images?.[selectedImage] ? (
              <Image src={product.images[selectedImage]} alt={product.name} fill className="object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl">📦</div>
            )}
            {discount > 0 && (
              <span className="absolute top-4 left-4 bg-red-500 text-white text-sm font-bold px-3 py-1 rounded-full">
                -{discount}%
              </span>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`relative w-16 h-16 rounded-lg overflow-hidden border-2 transition ${selectedImage === i ? 'border-indigo-500' : 'border-gray-200'}`}
                >
                  <Image src={img} alt="" fill className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <p className="text-sm text-indigo-600 font-medium mb-2">{product.category?.name}</p>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">{product.name}</h1>

          {product.ratings.count > 0 && (
            <div className="flex items-center gap-2 mb-4">
              <div className="flex">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    size={16}
                    className={i < Math.round(product.ratings.average) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200 fill-gray-200'}
                  />
                ))}
              </div>
              <span className="text-sm text-gray-500">({product.ratings.count} reviews)</span>
            </div>
          )}

          <div className="flex items-end gap-3 mb-6">
            <span className="text-4xl font-bold text-gray-900">${product.price.toFixed(2)}</span>
            {product.comparePrice && (
              <span className="text-xl text-gray-400 line-through mb-1">${product.comparePrice.toFixed(2)}</span>
            )}
          </div>

          <p className="text-gray-600 leading-relaxed mb-8">{product.description}</p>

          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center border border-gray-300 rounded-xl">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-l-xl">-</button>
              <span className="px-4 py-3 font-medium w-12 text-center">{qty}</span>
              <button onClick={() => setQty(Math.min(product.stock, qty + 1))} className="px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-r-xl">+</button>
            </div>
            <span className="text-sm text-gray-500">{product.stock} in stock</span>
          </div>

          <div className="flex gap-3 mb-8">
            <button
              onClick={() => addToCart.mutate()}
              disabled={product.stock === 0 || addToCart.isPending}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingCart size={18} />
              {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <button className="p-3 border border-gray-300 rounded-xl hover:bg-red-50 hover:border-red-300 hover:text-red-500 transition">
              <Heart size={20} />
            </button>
          </div>

          <div className="space-y-3 text-sm text-gray-600">
            <div className="flex items-center gap-3"><Truck size={16} className="text-green-600" /> Free shipping on orders over $100</div>
            <div className="flex items-center gap-3"><Shield size={16} className="text-blue-600" /> Secure payment & buyer protection</div>
            <div className="flex items-center gap-3"><RotateCcw size={16} className="text-orange-600" /> 30-day easy returns</div>
          </div>

          {product.seller && (
            <p className="mt-6 text-sm text-gray-500">Sold by <span className="font-medium text-gray-700">{product.seller.name}</span></p>
          )}
        </div>
      </div>

      {/* Reviews */}
      {reviews && reviews.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Customer Reviews</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {reviews.map((r) => (
              <div key={r._id} className="bg-white rounded-2xl p-6 border border-gray-100">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                    {r.user.name[0]}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{r.user.name}</p>
                    <div className="flex">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={12} className={i < r.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200 fill-gray-200'} />
                      ))}
                    </div>
                  </div>
                </div>
                <p className="font-semibold text-sm text-gray-900 mb-1">{r.title}</p>
                <p className="text-sm text-gray-600">{r.body}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

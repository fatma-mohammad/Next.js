"use client";

import { Product } from "@/types";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingCart, Star } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import api from "@/lib/api";
import { useCartStore } from "@/store/cart.store";
import { useAuthStore } from "@/store/auth.store";
import { toast } from "@/lib/toast";
import { useRouter } from "next/navigation";

interface Props {
  product: Product;
}

export default function ProductCard({ product }: Props) {
  const { setCart } = useCartStore();
  const { user } = useAuthStore();
  const router = useRouter();

  const discount = product.comparePrice
    ? Math.round(
        ((product.comparePrice - product.price) / product.comparePrice) * 100,
      )
    : 0;

  const addToCart = useMutation({
    mutationFn: () =>
      api.post("/cart/items", { productId: product._id, quantity: 1 }),
    onSuccess: (res) => {
      setCart(res.data.data);
      toast.success("Added to cart");
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Failed to add to cart";
      toast.error(msg);
    },
  });

  const wishlistMutation = useMutation({
    mutationFn: () => api.post(`/users/wishlist/${product._id}`),
    onSuccess: () => toast.success("Added to wishlist"),
    onError: () => toast.error("Login to add to wishlist"),
  });

  // ✅ FIX: Check auth before adding to cart or wishlist
  const handleAddToCart = () => {
    if (!user) {
      toast.error("Please login to add items to cart");
      router.push("/auth/login");
      return;
    }
    addToCart.mutate();
  };

  const handleWishlist = () => {
    if (!user) {
      toast.error("Please login to save items");
      router.push("/auth/login");
      return;
    }
    wishlistMutation.mutate();
  };

  return (
    <div className="group bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-lg transition-shadow">
      <Link
        href={`/products/${product.slug}`}
        className="block relative aspect-square bg-gray-100 overflow-hidden"
      >
        {product.images?.[0] ? (
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            // ✅ FIX: onError fallback so broken images show placeholder
            onError={(e) => {
              const target = e.currentTarget as HTMLImageElement;
              target.style.display = "none";
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300 text-4xl">
            📦
          </div>
        )}
        {discount > 0 && (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            -{discount}%
          </span>
        )}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="bg-white text-gray-800 text-sm font-medium px-3 py-1 rounded-full">
              Out of Stock
            </span>
          </div>
        )}
      </Link>

      <div className="p-4">
        <p className="text-xs text-gray-400 mb-1">{product.category?.name}</p>
        <Link href={`/products/${product.slug}`}>
          <h3 className="font-medium text-gray-900 text-sm line-clamp-2 hover:text-indigo-600 transition">
            {product.name}
          </h3>
        </Link>

        {product.ratings.count > 0 && (
          <div className="flex items-center gap-1 mt-1">
            <Star size={12} className="text-yellow-400 fill-yellow-400" />
            <span className="text-xs text-gray-500">
              {product.ratings.average.toFixed(1)} ({product.ratings.count})
            </span>
          </div>
        )}

        <div className="flex items-center justify-between mt-3">
          <div>
            <span className="text-lg font-bold text-gray-900">
              ${product.price.toFixed(2)}
            </span>
            {product.comparePrice && (
              <span className="text-sm text-gray-400 line-through ml-2">
                ${product.comparePrice.toFixed(2)}
              </span>
            )}
          </div>
          <div className="flex gap-1">
            <button
              onClick={handleWishlist}
              className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition"
            >
              <Heart size={16} />
            </button>
            <button
              onClick={handleAddToCart}
              disabled={product.stock === 0 || addToCart.isPending}
              className="p-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingCart size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

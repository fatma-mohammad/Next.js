"use client";

import { useCartStore } from "@/store/cart.store";
import { useMutation } from "@tanstack/react-query";
import api from "@/lib/api";
import Image from "next/image";
import Link from "next/link";
import { Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { toast } from "@/lib/toast";

export default function CartPage() {
  const { cart, setCart } = useCartStore();

  const removeMutation = useMutation({
    mutationFn: (productId: string) => api.delete(`/cart/items/${productId}`),

    onSuccess: (res) => setCart(res.data.data),

    onError: () => toast.error("Failed to remove item"),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      productId,
      quantity,
    }: {
      productId: string;
      quantity: number;
    }) => api.patch("/cart/items", { productId, quantity }),

    onSuccess: (res) => setCart(res.data.data),
  });

  const clearMutation = useMutation({
    mutationFn: () => api.delete("/cart"),

    onSuccess: (res) => setCart(res.data.data),
  });

  // ✅ فلترة أي items بايظة أو product = null
  const validItems =
    cart?.items?.filter((item) => item?.product && item.product._id) || [];

  if (!validItems.length) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <ShoppingBag size={64} className="mx-auto text-gray-300 mb-6" />

        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Your cart is empty
        </h2>

        <p className="text-gray-500 mb-8">
          Looks like you haven't added anything yet.
        </p>

        <Link
          href="/products"
          className="inline-flex items-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-indigo-700 transition"
        >
          Start Shopping <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  const subtotal = validItems.reduce((s, i) => s + i.price * i.quantity, 0);

  const shipping = subtotal >= 100 ? 0 : 9.99;
  const tax = subtotal * 0.1;
  const total = subtotal + shipping + tax;

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Shopping Cart</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Items */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-500">
              {validItems.length} item
              {validItems.length !== 1 ? "s" : ""}
            </span>

            <button
              onClick={() => clearMutation.mutate()}
              className="text-sm text-red-500 hover:text-red-700 hover:underline"
            >
              Clear all
            </button>
          </div>

          {validItems.map((item, index) => (
            <div
              key={`${item.product._id}-${index}`}
              className="bg-white rounded-2xl p-5 border border-gray-100 flex gap-5"
            >
              <Link
                href={`/products/${item.product.slug}`}
                className="relative w-24 h-24 rounded-xl overflow-hidden bg-gray-100 shrink-0"
              >
                {item.product?.images?.[0] ? (
                  <Image
                    src={item.product.images[0]}
                    alt={item.product.name}
                    fill
                    sizes="96px"
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-2xl">
                    📦
                  </div>
                )}
              </Link>

              <div className="flex-1 min-w-0">
                <Link
                  href={`/products/${item.product.slug}`}
                  className="font-semibold text-gray-900 hover:text-indigo-600 line-clamp-1"
                >
                  {item.product.name}
                </Link>

                <p className="text-sm text-gray-500 mt-1">
                  {item.product.category?.name || "Category"}
                </p>

                <p className="text-indigo-600 font-bold mt-1">
                  ${item.price.toFixed(2)}
                </p>

                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center border border-gray-200 rounded-lg">
                    <button
                      onClick={() =>
                        updateMutation.mutate({
                          productId: item.product._id,
                          quantity: item.quantity - 1,
                        })
                      }
                      disabled={item.quantity <= 1}
                      className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 disabled:opacity-40 rounded-l-lg"
                    >
                      -
                    </button>

                    <span className="px-4 py-1.5 font-medium text-sm border-x border-gray-200">
                      {item.quantity}
                    </span>

                    <button
                      onClick={() =>
                        updateMutation.mutate({
                          productId: item.product._id,
                          quantity: item.quantity + 1,
                        })
                      }
                      disabled={item.quantity >= item.product.stock}
                      className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 disabled:opacity-40 rounded-r-lg"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-bold text-gray-900">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>

                    <button
                      onClick={() => removeMutation.mutate(item.product._id)}
                      className="text-gray-400 hover:text-red-500 transition"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 sticky top-24">
            <h2 className="text-lg font-bold text-gray-900 mb-6">
              Order Summary
            </h2>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>

                <span>${subtotal.toFixed(2)}</span>
              </div>

              <div className="flex justify-between text-gray-600">
                <span>Shipping</span>

                <span
                  className={shipping === 0 ? "text-green-600 font-medium" : ""}
                >
                  {shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}
                </span>
              </div>

              <div className="flex justify-between text-gray-600">
                <span>Tax (10%)</span>

                <span>${tax.toFixed(2)}</span>
              </div>

              {subtotal < 100 && (
                <p className="text-xs text-indigo-600 bg-indigo-50 px-3 py-2 rounded-lg">
                  Add ${(100 - subtotal).toFixed(2)} more to get free shipping!
                </p>
              )}

              <div className="border-t border-gray-100 pt-3 flex justify-between font-bold text-gray-900 text-base">
                <span>Total</span>

                <span>${total.toFixed(2)}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              className="mt-6 w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-medium transition"
            >
              Proceed to Checkout <ArrowRight size={16} />
            </Link>

            <Link
              href="/products"
              className="mt-3 w-full text-center block text-sm text-gray-500 hover:text-indigo-600"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

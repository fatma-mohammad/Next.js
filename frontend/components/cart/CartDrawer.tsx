"use client";

import { useCartStore } from "@/store/cart.store";
import { X, Trash2, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import api from "@/lib/api";

export default function CartDrawer() {
  const { cart, isOpen, toggleCart, setCart } = useCartStore();

  const removeMutation = useMutation({
    mutationFn: (productId: string) => api.delete(`/cart/items/${productId}`),

    onSuccess: (res) => setCart(res.data.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      productId,
      quantity,
    }: {
      productId: string;
      quantity: number;
    }) =>
      api.patch("/cart/items", {
        productId,
        quantity,
      }),

    onSuccess: (res) => setCart(res.data.data),
  });

  if (!isOpen) return null;

  const validItems = cart?.items?.filter((item) => item?.product) || [];

  const subtotal =
    validItems.reduce((sum, item) => sum + item.price * item.quantity, 0) ?? 0;

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-50" onClick={toggleCart} />

      <div className="fixed top-0 right-0 h-full w-full max-w-md bg-white z-50 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">
            Your Cart ({validItems.length})
          </h2>

          <button onClick={toggleCart}>
            <X size={22} />
          </button>
        </div>

        {!validItems.length ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-gray-400">
            <ShoppingBag size={48} />

            <p>Your cart is empty</p>

            <Link
              href="/products"
              onClick={toggleCart}
              className="text-indigo-600 text-sm font-medium hover:underline"
            >
              Start shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {validItems.map((item, index) => (
                <div
                  key={`${item.product?._id}-${index}`}
                  className="flex gap-3"
                >
                  <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                    {item.product?.images?.[0] ? (
                      <Image
                        src={item.product.images[0]}
                        alt={item.product.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-200 flex items-center justify-center text-xs text-gray-400">
                        No Image
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {item.product?.name}
                    </p>

                    <p className="text-indigo-600 text-sm font-semibold">
                      ${item.price.toFixed(2)}
                    </p>

                    <div className="flex items-center gap-2 mt-1">
                      <button
                        onClick={() =>
                          updateMutation.mutate({
                            productId: item.product._id,
                            quantity: item.quantity - 1,
                          })
                        }
                        className="w-6 h-6 rounded border text-sm flex items-center justify-center hover:bg-gray-100"
                      >
                        -
                      </button>

                      <span className="text-sm w-4 text-center">
                        {item.quantity}
                      </span>

                      <button
                        onClick={() =>
                          updateMutation.mutate({
                            productId: item.product._id,
                            quantity: item.quantity + 1,
                          })
                        }
                        className="w-6 h-6 rounded border text-sm flex items-center justify-center hover:bg-gray-100"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => removeMutation.mutate(item.product._id)}
                    className="text-gray-400 hover:text-red-500 shrink-0"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <div className="p-4 border-t space-y-3">
              <div className="flex justify-between font-semibold">
                <span>Subtotal</span>

                <span>${subtotal.toFixed(2)}</span>
              </div>

              <Link
                href="/checkout"
                onClick={toggleCart}
                className="block w-full text-center bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-medium transition"
              >
                Checkout
              </Link>

              <Link
                href="/cart"
                onClick={toggleCart}
                className="block w-full text-center text-sm text-gray-600 hover:text-indigo-600"
              >
                View full cart
              </Link>
            </div>
          </>
        )}
      </div>
    </>
  );
}

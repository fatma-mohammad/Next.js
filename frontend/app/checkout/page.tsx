"use client";

import { useState } from "react";
import { useCartStore } from "@/store/cart.store";
import { useAuthStore } from "@/store/auth.store";
import { useQuery, useMutation } from "@tanstack/react-query";
import api from "@/lib/api";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { CreditCard, Truck, Tag, Wallet } from "lucide-react";

interface ShippingForm {
  name: string;
  street: string;
  city: string;
  state: string;
  country: string;
  zip: string;
  phone: string;
}

export default function CheckoutPage() {
  const { cart, setCart } = useCartStore();
  const { user } = useAuthStore();
  const router = useRouter();

  const [step, setStep] = useState<"shipping" | "payment">("shipping");
  const [paymentMethod, setPaymentMethod] = useState<
    "stripe" | "paypal" | "cod" | "wallet"
  >("cod");
  const [promoCode, setPromoCode] = useState("");
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [guestEmail, setGuestEmail] = useState("");
  const [shipping, setShipping] = useState<ShippingForm>({
    name: user?.name || "",
    street: "",
    city: "",
    state: "",
    country: "",
    zip: "",
    phone: "",
  });

  const { data: walletData } = useQuery({
    queryKey: ["wallet"],
    queryFn: () => api.get("/users/wallet").then((r) => r.data.data),
    enabled: !!user,
  });

  const subtotal =
    cart?.items.reduce((s, i) => s + i.price * i.quantity, 0) ?? 0;
  const shippingCost = subtotal >= 100 ? 0 : 9.99;
  const tax = subtotal * 0.1;
  const total = subtotal + shippingCost + tax - promoDiscount;
  const walletBalance = walletData?.balance ?? 0;

  const promoMutation = useMutation({
    mutationFn: () =>
      api.post("/promo/validate", { code: promoCode, subtotal }),
    onSuccess: (res) => {
      setPromoDiscount(res.data.data.discount);
      toast.success(`Promo applied! -$${res.data.data.discount.toFixed(2)}`);
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || "Invalid promo code"),
  });

  const orderMutation = useMutation({
    mutationFn: () =>
      api.post("/orders", {
        shippingAddress: shipping,
        paymentMethod,
        promoCode: promoDiscount > 0 ? promoCode : undefined,
        guestEmail: !user ? guestEmail : undefined,
      }),
    onSuccess: (res) => {
      const { order, clientSecret, paypalApprovalUrl } = res.data.data;

      // ✅ FIX: Clear cart after successful order
      setCart({ _id: "", items: [] });

      if (paymentMethod === "stripe" && clientSecret) {
        router.push(
          `/orders/${order._id}?payment=stripe&client_secret=${clientSecret}`,
        );
      } else if (paymentMethod === "paypal" && paypalApprovalUrl) {
        window.location.href = paypalApprovalUrl;
      } else {
        router.push(`/orders/${order._id}?success=true`);
      }
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || "Failed to place order"),
  });

  if (!cart?.items.length)
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center text-gray-500">
        <p>Your cart is empty.</p>
      </div>
    );

  const paymentOptions = [
    {
      id: "cod",
      label: "Cash on Delivery",
      icon: "💵",
      desc: "Pay when you receive",
    },
    {
      id: "stripe",
      label: "Credit Card",
      icon: "💳",
      desc: "Visa, Mastercard, etc.",
    },
    {
      id: "paypal",
      label: "PayPal",
      icon: "🅿️",
      desc: "Pay with PayPal account",
    },
    ...(user
      ? [
          {
            id: "wallet",
            label: "Wallet",
            icon: "👛",
            desc: `Balance: $${walletBalance.toFixed(2)}`,
          },
        ]
      : []),
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>
      <div className="grid lg:grid-cols-5 gap-8">
        <div className="lg:col-span-3 space-y-6">
          {/* Steps */}
          <div className="flex items-center gap-3 mb-2">
            {(["shipping", "payment"] as const).map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition ${step === s ? "bg-indigo-600 text-white" : step === "payment" && s === "shipping" ? "bg-green-500 text-white" : "bg-gray-100 text-gray-400"}`}
                >
                  {step === "payment" && s === "shipping" ? "✓" : i + 1}
                </div>
                <span
                  className={`text-sm font-medium capitalize ${step === s ? "text-gray-900" : "text-gray-400"}`}
                >
                  {s}
                </span>
                {i === 0 && <div className="w-12 h-px bg-gray-200" />}
              </div>
            ))}
          </div>

          {step === "shipping" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setStep("payment");
              }}
              className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4"
            >
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Truck size={18} /> Shipping Info
              </h2>
              {!user && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Email
                  </label>
                  <input
                    required
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="you@example.com"
                  />
                </div>
              )}
              {(Object.keys(shipping) as (keyof ShippingForm)[]).map(
                (field) => (
                  <div key={field}>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 capitalize">
                      {field}
                    </label>
                    <input
                      required={!["state", "zip"].includes(field)}
                      value={shipping[field]}
                      onChange={(e) =>
                        setShipping({ ...shipping, [field]: e.target.value })
                      }
                      className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                ),
              )}
              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-medium transition"
              >
                Continue to Payment
              </button>
            </form>
          )}

          {step === "payment" && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <CreditCard size={18} /> Payment
              </h2>

              <div className="grid grid-cols-2 gap-3">
                {paymentOptions.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setPaymentMethod(m.id as any)}
                    className={`flex flex-col items-start gap-1 p-4 border-2 rounded-xl transition text-left ${paymentMethod === m.id ? "border-indigo-500 bg-indigo-50" : "border-gray-200 hover:border-gray-300"}`}
                  >
                    <span className="text-2xl">{m.icon}</span>
                    <span className="text-sm font-semibold text-gray-800">
                      {m.label}
                    </span>
                    <span className="text-xs text-gray-500">{m.desc}</span>
                    {m.id === "wallet" && walletBalance < total && (
                      <span className="text-xs text-red-500 mt-1">
                        Insufficient balance
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {paymentMethod === "wallet" && walletBalance < total && (
                <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 text-sm text-orange-700">
                  Your wallet balance (${walletBalance.toFixed(2)}) is less than
                  the order total.
                  <a href="/wallet" className="underline ml-1 font-medium">
                    Top up wallet
                  </a>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                  <Tag size={14} /> Promo Code
                </label>
                <div className="flex gap-2">
                  <input
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="SAVE10"
                    className="flex-1 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 uppercase"
                  />
                  <button
                    onClick={() => promoMutation.mutate()}
                    disabled={!promoCode || promoMutation.isPending}
                    className="px-4 py-2.5 bg-gray-900 text-white text-sm rounded-xl hover:bg-gray-700 transition disabled:opacity-50"
                  >
                    Apply
                  </button>
                </div>
                {promoDiscount > 0 && (
                  <p className="text-green-600 text-sm mt-1">
                    ✓ Discount: -${promoDiscount.toFixed(2)}
                  </p>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setStep("shipping")}
                  className="px-5 py-3 border border-gray-300 rounded-xl text-sm font-medium hover:bg-gray-50"
                >
                  Back
                </button>
                <button
                  onClick={() => orderMutation.mutate()}
                  disabled={
                    orderMutation.isPending ||
                    (paymentMethod === "wallet" && walletBalance < total)
                  }
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-medium transition disabled:opacity-70"
                >
                  {orderMutation.isPending
                    ? "Placing Order..."
                    : `Place Order · $${total.toFixed(2)}`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 sticky top-24">
            <h2 className="text-lg font-bold text-gray-900 mb-5">Summary</h2>
            <div className="space-y-3 mb-5">
              {cart.items.map((item) => (
                <div
                  key={item.product._id}
                  className="flex justify-between text-sm"
                >
                  <span className="text-gray-600 truncate max-w-[70%]">
                    {item.product.name} × {item.quantity}
                  </span>
                  <span className="font-medium text-gray-900">
                    ${(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-100 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Shipping</span>
                <span className={shippingCost === 0 ? "text-green-600" : ""}>
                  {shippingCost === 0 ? "Free" : `$${shippingCost.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Tax</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              {promoDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount</span>
                  <span>-${promoDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-gray-900 text-base pt-2 border-t border-gray-100">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

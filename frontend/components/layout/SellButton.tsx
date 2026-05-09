"use client";

import Link from "next/link";
import { useAuthStore } from "@/store/auth.store";

export default function SellButton() {
  const { user, hasHydrated } = useAuthStore();

  // Show placeholder while store hydrates from localStorage
  if (!hasHydrated) {
    return (
      <div className="border-2 border-white/50 text-white/50 font-semibold px-8 py-3 rounded-xl select-none">
        Sell on shopify
      </div>
    );
  }

  const href = user
    ? user.role === "seller" || user.role === "admin"
      ? "/seller/dashboard"
      : "/profile"
    : "/auth/register";

  const label = user
    ? user.role === "seller" || user.role === "admin"
      ? "Go to Dashboard"
      : "Become a Seller"
    : "Sell on ShopHub";

  return (
    <Link
      href={href}
      className="border-2 border-white text-white font-semibold px-8 py-3 rounded-xl hover:bg-white/10 transition"
    >
      {label}
    </Link>
  );
}

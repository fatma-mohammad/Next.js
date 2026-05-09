"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useCartStore } from "@/store/cart.store";
import { useAuthStore } from "@/store/auth.store";
import { setAccessToken } from "@/lib/api";
import api from "@/lib/api";

function StoreInitializer() {
  const setHasHydrated = useAuthStore((s) => s.setHasHydrated);
  const accessToken = useAuthStore((s) => s.accessToken);
  const setCart = useCartStore((s) => s.setCart);

  useEffect(() => {
    if (accessToken) setAccessToken(accessToken);
    setHasHydrated(true);

    api
      .get("/cart")
      .then((res) => {
        if (res.data?.data) setCart(res.data.data);
      })
      .catch(() => {});
  }, []);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 1000 * 60, retry: 1 },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <StoreInitializer />
      {children}
    </QueryClientProvider>
  );
}

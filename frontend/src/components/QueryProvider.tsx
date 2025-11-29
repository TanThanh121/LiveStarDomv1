"use client";

import { QueryClientProvider as Provider } from "@tanstack/react-query";
import queryClient from "@/lib/queryClient";
import { ReactNode, useEffect } from "react";
import { useAuthStore } from "@/stores/authStore";
import { useUserStore } from "@/stores/userStore";
import api from "@/lib/api";

export default function QueryProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    try {
      const cookie = typeof document !== "undefined" ? document.cookie : "";
      const match = cookie.match(/(?:^|; )token=([^;]+)/);
      const token = match ? decodeURIComponent(match[1]) : "";
      if (token) {
        useAuthStore.getState().setToken(token);
        api
          .get("/auth/me")
          .then((res) => {
            const user = res.data?.data?.user ?? res.data?.user;
            if (user) {
              useUserStore
                .getState()
                .setUser({
                  id: user.id,
                  username: user.username,
                  role: user.role,
                });
            }
          })
          .catch(() => {});
      }
    } catch {}
  }, []);
  return <Provider client={queryClient}>{children}</Provider>;
}

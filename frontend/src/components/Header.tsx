"use client";

import { useUiStore } from "@/stores/uiStore";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useAuthStore } from "@/stores/authStore";
import { useUserStore } from "@/stores/userStore";
import { useMemo } from "react";

export default function Header() {
  const { theme, setTheme } = useUiStore();
  const token = useAuthStore((s) => s.token);
  const user = useUserStore((s) => s.user);
  const isAuthed = useMemo(() => Boolean(token), [token]);

  const handleLogout = () => {
    useAuthStore.getState().setToken(null);
    useUserStore.getState().setUser(null);
    document.cookie = `token=; path=/; max-age=0; samesite=lax`;
  };

  return (
    <header className="p-4 border-b flex justify-between items-center">
      <Link href="/">Livestardom</Link>
      <div className="flex items-center gap-2">
        {!isAuthed ? (
          <>
            <Link href="/login">
              <Button
                variant="outline"
                className="transition-transform hover:scale-[1.02] hover:shadow-sm"
              >
                Đăng nhập
              </Button>
            </Link>
            <Link href="/register">
              <Button className="transition-transform hover:scale-[1.02] hover:shadow-sm">
                Đăng ký
              </Button>
            </Link>
          </>
        ) : (
          <>
            <span className="text-sm">{user?.username}</span>
            <Link href="/channels/me">
              <Button
                variant="outline"
                className="transition-transform hover:scale-[1.02] hover:shadow-sm"
              >
                Kênh của tôi
              </Button>
            </Link>
            <Button variant="ghost" onClick={handleLogout}>
              Đăng xuất
            </Button>
          </>
        )}
        <Button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
          {theme === "light" ? "Dark" : "Light"}
        </Button>
      </div>
    </header>
  );
}

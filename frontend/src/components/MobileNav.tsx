"use client";

import Link from "next/link";
import { useAuthStore } from "@/stores/authStore";

export default function MobileNav() {
  const token = useAuthStore((s) => s.token);
  const isAuthed = !!token;
  return (
    <nav className="fixed bottom-0 w-full border-t p-2 md:hidden">
      <div className="flex justify-around">
        <Link href="/">Home</Link>
        {isAuthed ? (
          <Link href="/dashboard/go-live">Live</Link>
        ) : (
          <Link href="/login">Login</Link>
        )}
      </div>
    </nav>
  );
}

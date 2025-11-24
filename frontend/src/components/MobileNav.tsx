"use client";

import Link from "next/link";

export default function MobileNav() {
  return (
    <nav className="fixed bottom-0 w-full border-t p-2 md:hidden">
      <div className="flex justify-around">
        <Link href="/">Home</Link>
        <Link href="/dashboard/go-live">Live</Link>
      </div>
    </nav>
  );
}

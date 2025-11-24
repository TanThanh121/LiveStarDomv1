// "use client";

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import QueryProvider from "@/components/QueryProvider";
import ThemeSetter from "@/components/ThemeSetter";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import MobileNav from "@/components/MobileNav";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Livestardom",
  description: "Live streaming platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className} suppressHydrationWarning>
        <ThemeSetter />
        <QueryProvider>
          <Header />
          <div className="flex">
            <Sidebar />
            <main className="flex-1">{children}</main>
          </div>
          <MobileNav />
          <Toaster />
        </QueryProvider>
      </body>
    </html>
  );
}

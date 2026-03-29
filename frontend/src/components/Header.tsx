"use client";

import { useUiStore } from "@/stores/uiStore";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useAuthStore } from "@/stores/authStore";
import { useUserStore } from "@/stores/userStore";
import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Home,
  Video,
  Search,
  Grid3X3,
  User as UserIcon,
  LogOut,
  Moon,
  ChevronDown,
  Menu,
  LayoutDashboard,
  Shield,
  LifeBuoy,
  Gift,
  BadgeCheck,
  Wallet,
  Settings,
  Sliders,
  Globe,
  ChevronRight,
  List,
  Bell,
  Trophy,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";

export default function Header() {
  const { theme, setTheme } = useUiStore();
  const token = useAuthStore((s) => s.token);
  const user = useUserStore((s) => s.user);
  const backendBase =
    (process.env.NEXT_PUBLIC_API_URL || "")
      .replace(/\/$/, "")
      .replace(/\/api$/, "") || "http://localhost:4000";
  const resolveAvatar = (src?: string | null) => {
    if (!src) return "";
    return src.startsWith("/uploads") ? `${backendBase}${src}` : src;
  };
  const isAuthed = useMemo(() => Boolean(token), [token]);
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState("");

  const handleLogout = () => {
    useAuthStore.getState().setToken(null);
    useUserStore.getState().setUser(null);
    document.cookie = `token=; path=/; max-age=0; samesite=lax`;
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="font-semibold">
            Livestardom
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            <Link
              href="/"
              className={buttonVariants({
                variant: pathname === "/" ? "default" : "ghost",
                size: "sm",
              })}
            >
              <Home className="size-4 mr-1" /> Trang chủ
            </Link>
            <Link
              href="/watch"
              className={buttonVariants({
                variant: pathname?.startsWith("/watch") ? "default" : "ghost",
                size: "sm",
              })}
            >
              <Video className="size-4 mr-1" /> Xem live
            </Link>
            <Link
              href="/categories"
              className={buttonVariants({
                variant: pathname?.startsWith("/categories")
                  ? "default"
                  : "ghost",
                size: "sm",
              })}
            >
              <Grid3X3 className="size-4 mr-1" /> Danh mục
            </Link>
            <Link
              href="/search"
              className={buttonVariants({
                variant: pathname?.startsWith("/search") ? "default" : "ghost",
                size: "sm",
              })}
            >
              <Search className="size-4 mr-1" /> Tìm kiếm
            </Link>
            <Link
              href="/notifications"
              className={buttonVariants({
                variant: pathname?.startsWith("/notifications")
                  ? "default"
                  : "ghost",
                size: "sm",
              })}
            >
              <Bell className="size-4 mr-1" /> Thông báo
            </Link>
            <Link
              href="/leaderboard"
              className={buttonVariants({
                variant: pathname?.startsWith("/leaderboard")
                  ? "default"
                  : "ghost",
                size: "sm",
              })}
            >
              <Trophy className="size-4 mr-1" /> Bảng xếp hạng
            </Link>
            {isAuthed ? (
              <Link
                href="/dashboard/go-live"
                className={buttonVariants({
                  variant: pathname?.startsWith("/dashboard/go-live")
                    ? "default"
                    : "ghost",
                  size: "sm",
                })}
              >
                Go Live
              </Link>
            ) : (
              <Link
                href="/register"
                className={buttonVariants({
                  variant: pathname === "/register" ? "default" : "ghost",
                  size: "sm",
                })}
              >
                Đăng ký
              </Link>
            )}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden md:block">
            <div className="relative">
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter")
                    router.push(`/search?q=${encodeURIComponent(q)}`);
                }}
                placeholder="Tìm kiếm..."
                className="h-8 w-52"
              />
              <button
                type="button"
                className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-muted"
                onClick={() =>
                  router.push(`/search?q=${encodeURIComponent(q)}`)
                }
              >
                <Search className="size-4" />
              </button>
            </div>
          </div>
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
            <div className="relative">
              <button
                type="button"
                className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-muted"
                onClick={() => setOpen((v) => !v)}
              >
                <Avatar className="size-7">
                  {user?.avatar ? (
                    <AvatarImage src={resolveAvatar(user.avatar)} alt="" />
                  ) : null}
                  <AvatarFallback>
                    {user?.username?.[0]?.toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm hidden sm:inline">
                  {user?.username}
                </span>
                <ChevronDown className="size-4" />
              </button>
              {open ? (
                <div
                  className="absolute right-0 mt-2 w-48 rounded-md border bg-popover shadow-md"
                  onMouseLeave={() => setOpen(false)}
                >
                  <div className="py-2">
                    <Link
                      href="/search"
                      className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                    >
                      <Search className="size-4" /> Tìm kiếm
                    </Link>
                    <Link
                      href="/account"
                      className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                    >
                      <UserIcon className="size-4" /> Tài khoản
                    </Link>
                    <Link
                      href="/notifications"
                      className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                    >
                      <Bell className="size-4" /> Thông báo
                    </Link>
                    <Link
                      href="/leaderboard"
                      className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                    >
                      <Trophy className="size-4" /> Bảng xếp hạng
                    </Link>
                    <Link
                      href="/channels/me"
                      className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                    >
                      <Video className="size-4" /> Kênh của tôi
                    </Link>
                    <Link
                      href="/dashboard/go-live"
                      className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                    >
                      <Video className="size-4" /> Go Live
                    </Link>
                    <div className="h-px bg-border my-1" />
                    <label className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted cursor-pointer">
                      <Moon className="size-4" /> <span>Chủ đề tối</span>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={theme === "dark"}
                        onChange={() =>
                          setTheme(theme === "light" ? "dark" : "light")
                        }
                      />
                      <span
                        className={`ml-auto relative inline-flex h-5 w-9 items-center rounded-full ${
                          theme === "dark" ? "bg-foreground" : "bg-muted"
                        }`}
                      >
                        <span
                          className={`h-4 w-4 rounded-full bg-background shadow transform transition ${
                            theme === "dark" ? "translate-x-4" : "translate-x-1"
                          }`}
                        />
                      </span>
                    </label>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted text-destructive"
                      onClick={() => {
                        setOpen(false);
                        handleLogout();
                      }}
                    >
                      <LogOut className="size-4" /> Đăng xuất
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}
          <div className="relative">
            <button
              type="button"
              className="rounded-md p-2 hover:bg-muted"
              onClick={() => setMenuOpen((v: boolean) => !v)}
            >
              <Menu className="size-5" />
            </button>
            {menuOpen ? (
              <div
                className="absolute right-0 mt-2 w-72 rounded-md border bg-popover shadow-md"
                onMouseLeave={() => setMenuOpen(false)}
              >
                <div className="px-3 py-2 flex items-center gap-2">
                  <Avatar className="size-8">
                    {user?.avatar ? (
                      <AvatarImage src={resolveAvatar(user.avatar)} alt="" />
                    ) : null}
                    <AvatarFallback>
                      {user?.username?.[0]?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="font-medium text-sm">
                    {user?.username || "Khách"}
                  </div>
                </div>
                <div className="h-px bg-border" />
                <div className="py-1">
                  <Link
                    href="/channels/me"
                    className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                  >
                    <Video className="size-4" /> Kênh
                  </Link>
                  <Link
                    href="/notifications"
                    className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                  >
                    <Bell className="size-4" /> Thông báo
                  </Link>
                  <Link
                    href="/leaderboard"
                    className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                  >
                    <Trophy className="size-4" /> Bảng xếp hạng
                  </Link>
                  <Link
                    href="/dashboard/go-live"
                    className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                  >
                    <LayoutDashboard className="size-4" /> Bảng điều khiển
                  </Link>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted"
                    onClick={() =>
                      toast.info("Tóm tắt chương trình sẽ khả dụng sau")
                    }
                  >
                    <List className="size-4" /> Tóm tắt chương trình
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted"
                    onClick={() =>
                      toast.info("Trung tâm quyền riêng tư sẽ khả dụng sau")
                    }
                  >
                    <Shield className="size-4" /> Trung tâm quyền riêng tư
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted"
                    onClick={() => toast.info("Cổng khiếu nại sẽ khả dụng sau")}
                  >
                    <LifeBuoy className="size-4" /> Cổng khiếu nại
                  </button>
                  <div className="h-px bg-border my-1" />

                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted"
                    onClick={() =>
                      toast.info("Quà tặng & Phần thưởng sẽ khả dụng sau")
                    }
                  >
                    <Gift className="size-4" /> Quà tặng & Phần thưởng
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted"
                    onClick={() =>
                      toast.info("Huy hiệu mạng xã hội sẽ khả dụng sau")
                    }
                  >
                    <BadgeCheck className="size-4" /> Huy hiệu mạng xã hội
                  </button>
                  <Link
                    href="/wallet"
                    className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                  >
                    <Wallet className="size-4" /> Ví
                  </Link>
                  <Link
                    href="/dashboard/finance"
                    className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                  >
                    <List className="size-4" /> Tài chính
                  </Link>
                  <Link
                    href="/account"
                    className="flex items-center gap-2 px-3 py-2 hover:bg-muted"
                  >
                    <Settings className="size-4" /> Cài đặt
                  </Link>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted"
                    onClick={() =>
                      toast.info("Tinh chỉnh nội dung sẽ khả dụng sau")
                    }
                  >
                    <Sliders className="size-4" /> Tinh chỉnh nội dung
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted"
                    onClick={() => toast.info("Đổi ngôn ngữ sẽ khả dụng sau")}
                  >
                    <Globe className="size-4" /> Ngôn ngữ{" "}
                    <ChevronRight className="size-4 ml-auto" />
                  </button>
                  <label className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted cursor-pointer">
                    <Moon className="size-4" /> <span>Chủ đề tối</span>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={theme === "dark"}
                      onChange={() =>
                        setTheme(theme === "light" ? "dark" : "light")
                      }
                    />
                    <span
                      className={`ml-auto relative inline-flex h-5 w-9 items-center rounded-full ${
                        theme === "dark" ? "bg-foreground" : "bg-muted"
                      }`}
                    >
                      <span
                        className={`h-4 w-4 rounded-full bg-background shadow transform transition ${
                          theme === "dark" ? "translate-x-4" : "translate-x-1"
                        }`}
                      />
                    </span>
                  </label>
                  {isAuthed ? (
                    <>
                      <div className="h-px bg-border my-1" />
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted text-destructive"
                        onClick={handleLogout}
                      >
                        <LogOut className="size-4" /> Đăng xuất
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}

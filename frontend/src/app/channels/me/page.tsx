"use client";

import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Image from "next/image";
import Link from "next/link";
import { useAuthStore } from "@/stores/authStore";
import { useUserStore } from "@/stores/userStore";
import { toast } from "sonner";
import { Users, Eye, UserIcon } from "lucide-react";

type Channel = {
  _id: string;
  name: string;
  description?: string;
  banner?: string;
  category?: string;
  tags?: string[];
  followers: number;
  totalViews: number;
  customURL?: string;
  isVerified?: boolean;
};

export default function MyChannelPage() {
  const token = useAuthStore((s) => s.token);
  const user = useUserStore((s) => s.user);
  const isAuthed = useMemo(() => Boolean(token), [token]);
  const [channel, setChannel] = useState<Channel | null>(null);
  const [loading, setLoading] = useState(true);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [showAvatarEditor, setShowAvatarEditor] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string>("");

  useEffect(() => {
    const run = async () => {
      if (!isAuthed) return;
      try {
        const [meRes, profileRes, chRes] = await Promise.all([
          api.get("/auth/me"),
          api.get("/users/profile"),
          api.get("/channels/me"),
        ]);
        const meUser = meRes.data?.data?.user || meRes.data?.user;
        const profUser = profileRes.data?.data?.user || profileRes.data?.user;
        if (meUser) {
          useUserStore.getState().setUser({
            id: meUser.id,
            username: meUser.username,
            role: meUser.role,
            avatar: profUser?.avatar,
          });
          setAvatarUrl(profUser?.avatar || "");
        }
        const ch = chRes.data?.data || chRes.data;
        setChannel(ch);
      } catch (e: unknown) {
        const status = (
          e as { response?: { status?: number; data?: { message?: string } } }
        ).response?.status;
        if (status === 404) {
          setChannel(null);
        } else if (status === 401) {
          toast.error("Bạn cần đăng nhập để xem kênh của mình");
        } else {
          const msg =
            (e as { response?: { data?: { message?: string } } }).response?.data
              ?.message || "Không tải được kênh";
          toast.error(msg);
        }
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [isAuthed]);

  if (!isAuthed) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center space-y-4">
            <div className="text-lg">
              Vui lòng đăng nhập để xem kênh của bạn
            </div>
            <div className="flex gap-2 justify-center">
              <Link href="/login">
                <Button variant="outline">Đăng nhập</Button>
              </Link>
              <Link href="/register">
                <Button>Đăng ký</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen p-6">
        <div className="animate-pulse space-y-4 max-w-5xl mx-auto">
          <div className="h-40 rounded-md bg-muted" />
          <div className="flex items-center gap-4">
            <div className="size-16 rounded-full bg-muted" />
            <div className="h-6 w-40 bg-muted rounded" />
          </div>
          <div className="h-24 bg-muted rounded" />
        </div>
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Card className="w-full max-w-xl">
          <CardContent className="p-6 space-y-4 text-center">
            <div className="text-xl">Bạn chưa có kênh</div>
            <div className="text-muted-foreground">
              Tạo kênh để bắt đầu phát trực tiếp và xây dựng cộng đồng.
            </div>
            <Button asChild>
              <Link href="/channels/create">Tạo kênh</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-0">
      <div className="relative z-0 w-full h-48 sm:h-56 md:h-64 overflow-hidden">
        <Image
          src={(() => {
            const b = channel.banner;
            if (!b) return "/default-banner.png";
            if (
              b.startsWith("http://") ||
              b.startsWith("https://") ||
              b.startsWith("data:")
            )
              return b;
            return `/${b}`;
          })()}
          alt="Banner"
          fill
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/10 to-transparent" />
      </div>
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 md:px-8 -mt-16">
        <div className="flex items-end gap-4">
          <Avatar className="size-28 -mt-16 border-2 border-background shadow-sm ring-2 ring-background">
            {avatarPreview || user?.avatar ? (
              <AvatarImage
                alt=""
                src={(avatarPreview || user?.avatar) as string}
              />
            ) : null}
            <AvatarFallback>
              {user?.username?.[0]?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <div className="text-3xl font-semibold">{channel.name}</div>
              {channel.isVerified ? (
                <Badge className="bg-blue-600">Verified</Badge>
              ) : null}
            </div>
            <div className="mt-1 inline-flex items-center text-sm font-medium rounded-full px-3 py-1 
  bg-white/10 backdrop-blur-md text-white 
  border border-white/20 shadow-lg shadow-black/20">
              @{channel.customURL || user?.username}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="default" className="px-2 py-1 flex items-center gap-1">
                <Users className="size-3" />{channel.followers}
              </Badge>
              <Badge variant="secondary" className="px-2 py-1 flex items-center gap-1">
                <Eye className="size-3" />{channel.totalViews}
              </Badge>
            </div>
            <div className="mt-3 flex gap-2 flex-wrap">
              {(() => {
                const slug = channel.customURL || channel._id || user?.username || "";
                return (
                  <>
                    <Button variant="outline" asChild className="h-8">
                      <Link href={`/channels/${encodeURIComponent(slug)}/followers`}>Followers</Link>
                    </Button>
                    <Button variant="outline" asChild className="h-8">
                      <Link href={`/channels/${encodeURIComponent(slug)}/following`}>Following</Link>
                    </Button>
                  </>
                );
              })()}
              <Button
                asChild
                className="transition-transform hover:scale-[1.02] hover:shadow-sm"
              >
                <Link href="/dashboard/go-live">Go Live</Link>
              </Button>
              <Button
                variant="outline"
                asChild
                className="transition-transform hover:scale-[1.02] hover:shadow-sm"
              >
                <Link href="#">Chỉnh sửa kênh</Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="transition-transform hover:scale-[1.02] hover:shadow-sm"
                onClick={() => setShowAvatarEditor((v) => !v)}
              >
                Đổi avatar
              </Button>
            </div>
          </div>
        </div>
        {showAvatarEditor ? (
          <Card className="mt-4">
            <CardContent className="p-4 space-y-3">
              <div className="text-sm font-medium">Cập nhật avatar (URL)</div>
              <div className="flex items-center gap-2">
                <input
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-9 rounded-md border bg-background px-3 text-sm w-full"
                />
                <Button
                  type="button"
                  onClick={async () => {
                    const v = (avatarUrl || "").trim();
                    if (
                      !v ||
                      !(v.startsWith("http://") || v.startsWith("https://"))
                    ) {
                      toast.error("Vui lòng nhập URL http(s) hợp lệ");
                      return;
                    }
                    try {
                      await api.put("/users/profile", { avatar: v });
                      setAvatarPreview(v);
                      useUserStore.getState().setUser({
                        id: user!.id,
                        username: user!.username,
                        role: user!.role,
                        avatar: v,
                      });
                      toast.success("Đã cập nhật avatar");
                    } catch (err) {
                      const resp = (
                        err as { response?: { data?: { message?: string } } }
                      ).response?.data;
                      toast.error(resp?.message || "Cập nhật avatar thất bại");
                    }
                  }}
                >
                  Lưu
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 8 }).map((_, i) => {
                  const url = `https://i.pravatar.cc/300?img=${i + 1}`;
                  return (
                    <button
                      key={url}
                      type="button"
                      className="relative size-12 rounded-full overflow-hidden border hover:scale-[1.03] transition-transform"
                      onClick={() => setAvatarUrl(url)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ) : null}
        <Card className="mt-6">
          <CardContent className="p-6 space-y-3">
            <div className="text-lg font-medium">Giới thiệu</div>
            <div className="text-sm text-muted-foreground">
              {channel.description || "Chưa có mô tả"}
            </div>
            <div className="flex flex-wrap gap-2">
              {channel.tags?.map((t) => (
                <Badge key={t} variant="secondary">
                  #{t}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="size-4" />Followers</div>
              <div className="text-2xl font-semibold">{channel.followers}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><Eye className="size-4" />Views</div>
              <div className="text-2xl font-semibold">{channel.totalViews}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><UserIcon className="size-4" />Trạng thái</div>
              <div className="text-2xl font-semibold">{user?.role === "creator" ? "Streamer" : "User"}</div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";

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
  owner?: { username: string; displayName?: string; avatar?: string };
};

export default function ChannelPublicPage() {
  const { customURL: slug } = useParams() as { customURL: string };
  const [channel, setChannel] = useState<Channel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [curViewers, setCurViewers] = useState<number>(0);
  const [peakViewers, setPeakViewers] = useState<number>(0);

  useEffect(() => {
    const run = async () => {
      try {
        const res = await api.get(`/channels/@${slug}`);
        setChannel(res.data?.data || res.data);
      } catch {
        setError(
          "Không tìm thấy kênh"
        );
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [slug]);

  useEffect(() => {
    const fetchViewers = async () => {
      try {
        const id = channel?._id;
        if (!id) return;
        const res = await api.get(`/channels/${id}/viewers`);
        const d = res.data?.data || res.data;
        if (typeof d?.current === 'number') setCurViewers(d.current);
        if (typeof d?.peak === 'number') setPeakViewers(d.peak);
      } catch {}
    };
    fetchViewers();
  }, [channel]);

  useEffect(() => {
    const check = async () => {
      try {
        const token = useAuthStore.getState().token;
        if (!token) return;
        const id = channel?._id;
        if (!id) return;
        const res = await api.get(`/follows/${id}/check`);
        const data = res.data?.data || res.data;
        setIsFollowing(!!data?.isFollowing);
      } catch {
        setIsFollowing(null);
      }
    };
    check();
  }, [channel]);

  const toggleFollow = async () => {
    if (!channel || saving) return;
    const token = useAuthStore.getState().token;
    if (!token) {
      window.location.href = "/login";
      return;
    }
    setSaving(true);
    try {
      if (isFollowing) {
        await api.delete(`/follows/${channel._id}`);
        setIsFollowing(false);
        setChannel((prev) => (prev ? { ...prev, followers: Math.max((prev.followers||0) - 1, 0) } : prev));
      } else {
        await api.post(`/follows/${channel._id}`, { notifications: true });
        setIsFollowing(true);
        setChannel((prev) => (prev ? { ...prev, followers: (prev.followers||0) + 1 } : prev));
      }
    } catch {
      } finally {
        setSaving(false);
      }
  };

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

  if (error || !channel) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Card className="w-full max-w-xl">
          <CardContent className="p-6 space-y-3 text-center">
            <div className="text-xl">{error || "Không tìm thấy kênh"}</div>
            <Link
              href="/channels/create"
              className="text-primary hover:underline"
            >
              Tạo kênh mới
            </Link>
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
      </div>
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 md:px-8 mt-4">
        <div className="flex items-end gap-4">
          <Avatar className="size-36 -mt-12 border-2 border-background shadow-sm ring-2 ring-background">
            {(() => {
              const a = channel.owner?.avatar;
              if (!a) return null;
              const src =
                a.startsWith("http://") ||
                a.startsWith("https://") ||
                a.startsWith("data:")
                  ? a
                  : `/${a}`;
              return <AvatarImage alt="" src={src} />;
            })()}
            <AvatarFallback>
              {channel.owner?.username?.[0]?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <div className="text-2xl font-semibold">{channel.name}</div>
              {channel.isVerified ? (
                <Badge className="bg-blue-600">Verified</Badge>
              ) : null}
            </div>
            <div className="text-sm text-muted-foreground">
              @{channel.customURL} · {channel.followers} followers · {channel.totalViews} views · {curViewers} viewers (peak {peakViewers})
            </div>
            <div className="mt-3 flex gap-2">
              <Link
                href={`/watch?room=${encodeURIComponent(channel._id || slug)}`}
                className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
              >
                Xem live
              </Link>
              <Link
                href="/dashboard/go-live"
                className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
              >
                Go Live
              </Link>
              <button type="button" onClick={toggleFollow} disabled={saving} className="text-xs px-3 py-1 rounded-md border hover:bg-muted">
                {isFollowing ? "Bỏ theo dõi" : "Theo dõi"}
              </button>
              <Link
                href={`/channels/${encodeURIComponent(slug)}/followers`}
                className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
              >
                Followers
              </Link>
              <Link
                href={`/channels/${encodeURIComponent(slug)}/following`}
                className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
              >
                Following
              </Link>
            </div>
          </div>
        </div>
        <div className="mt-6">
          <div className="flex items-center gap-2 border-b px-1">
            <button type="button" className="h-9 px-3 rounded-t-md border-b-2 border-b-foreground">Giới thiệu</button>
            <button type="button" className="h-9 px-3 rounded-t-md text-muted-foreground hover:text-foreground">Video</button>
            <button type="button" className="h-9 px-3 rounded-t-md text-muted-foreground hover:text-foreground">Clips</button>
            <button type="button" className="h-9 px-3 rounded-t-md text-muted-foreground hover:text-foreground">Lịch phát</button>
          </div>
          <Card className="mt-2">
            <CardContent className="p-6 space-y-3">
              <div className="text-lg font-medium">Giới thiệu</div>
              <div className="text-sm text-muted-foreground">
                {channel.description || "Chưa có mô tả"}
              </div>
              <div className="flex flex-wrap gap-2">
                {channel.tags?.map((t) => (
                  <Badge key={t} variant="secondary">#{t}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card className="mt-4">
            <CardContent className="p-6 space-y-3">
              <div className="text-lg font-medium">Lịch phát (UI-only)</div>
              <div className="grid grid-cols-1 sm:grid-cols-7 gap-2 text-sm">
                {["T2","T3","T4","T5","T6","T7","CN"].map((d, i) => (
                  <div key={d} className="p-2 rounded border">
                    <div className="font-medium mb-2">{d}</div>
                    <div className="space-y-1">
                      {Array.from({ length: 2 - (i % 2) }).map((_, k) => (
                        <div key={k} className="px-2 py-1 rounded bg-muted flex items-center justify-between">
                          <span>20:{k === 0 ? "00" : "30"}</span>
                          <Badge variant="outline">LIVE soon</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

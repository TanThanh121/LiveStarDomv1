"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Users } from "lucide-react";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";

type FollowingItem = {
  id: string;
  name: string;
  slug?: string;
  avatar?: string;
  isLive: boolean;
  viewers: number;
  peak?: number;
  playbackUrl?: string;
};

export default function ChannelFollowingPage() {
  const { customURL } = useParams() as { customURL: string };
  const token = useAuthStore((s) => s.token);
  const isAuthed = useMemo(() => Boolean(token), [token]);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<FollowingItem[]>([]);
  const [filter, setFilter] = useState<"all" | "live" | "offline">("all");
  const backendBase = useMemo(() => {
    const base = (process.env.NEXT_PUBLIC_API_URL || "")
      .replace(/\/$/, "")
      .replace(/\/api$/, "") || "http://localhost:4000";
    return base;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        if (!isAuthed) {
          setItems([]);
          return;
        }
        const res = await api.get("/follows/me");
        const follows = (res.data?.data || res.data || []) as Array<{
          following?: {
            _id?: string;
            name?: string;
            customURL?: string;
            banner?: string;
            category?: string;
            followers?: number;
            totalViews?: number;
          };
        }>;
        const baseList = follows
          .map((f) => {
            const ch = f.following || {};
            const id = ch._id || "";
            const name = ch.name || ch.customURL || id || "Kênh";
            const slug = ch.customURL || undefined;
            let avatar = ch.banner || "";
            if (avatar.startsWith("/uploads")) avatar = `${backendBase}${avatar}`;
            return { id, name, slug, avatar, isLive: false, viewers: 0, peak: 0 } as FollowingItem;
          })
          .filter((x) => x.id);

        const liveInfos = await Promise.all(
          baseList.map(async (ch) => {
            try {
              const sRes = await api.get(`/streams/channel/${ch.id}`);
              const s = sRes.data?.data || sRes.data || null;
              if (s && s.playbackUrl) {
                return {
                  id: ch.id,
                  isLive: true,
                  viewers: Number(s.viewers || 0),
                  peak: Number(s.peakViewers || 0),
                  playbackUrl: s.playbackUrl as string,
                };
              }
            } catch {}
            return { id: ch.id, isLive: false, viewers: 0, peak: 0, playbackUrl: undefined };
          })
        );
        const merged = baseList.map((ch) => {
          const li = liveInfos.find((x) => x.id === ch.id);
          if (li) return { ...ch, isLive: li.isLive, viewers: li.viewers, peak: li.peak, playbackUrl: li.playbackUrl };
          return ch;
        });
        if (!cancelled) setItems(merged);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [customURL, isAuthed, backendBase]);

  const filtered = useMemo(
    () => items.filter((i) => (filter === "all" ? true : filter === "live" ? i.isLive : !i.isLive)),
    [items, filter]
  );

  return (
    <div className="p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h1 className="text-xl font-semibold">Kênh bạn đang theo dõi</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={`h-8 px-3 rounded-md border ${filter === "all" ? "bg-foreground text-background" : "bg-background"}`}
            onClick={() => setFilter("all")}
          >
            Tất cả
          </button>
          <button
            type="button"
            className={`h-8 px-3 rounded-md border ${filter === "live" ? "bg-foreground text-background" : "bg-background"}`}
            onClick={() => setFilter("live")}
          >
            Đang live
          </button>
          <button
            type="button"
            className={`h-8 px-3 rounded-md border ${filter === "offline" ? "bg-foreground text-background" : "bg-background"}`}
            onClick={() => setFilter("offline")}
          >
            Offline
          </button>
        </div>
      </div>
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ch) => (
            <div key={ch.id} className="rounded border p-3 flex items-center gap-3">
              <Avatar className="size-10">
                {ch.avatar ? <AvatarImage src={ch.avatar} alt={ch.name} /> : null}
                <AvatarFallback>{ch.name.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate flex items-center gap-2">
                  {ch.name}
                  {ch.isLive ? (
                    <Badge className="bg-red-600">LIVE</Badge>
                  ) : (
                    <Badge variant="secondary">Offline</Badge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <Users className="size-3" />
                  {ch.viewers} {typeof ch.peak === "number" && ch.peak > 0 ? `(peak ${ch.peak})` : ""}
                </div>
              </div>
              {ch.isLive ? (
                <Link href={`/watch?${ch.playbackUrl ? `url=${encodeURIComponent(ch.playbackUrl)}&` : ""}room=${encodeURIComponent(ch.slug || ch.id)}`} className="text-xs px-2 py-1 rounded border hover:bg-muted">
                  Xem live
                </Link>
              ) : (
                <Link href={`/channels/${encodeURIComponent(ch.slug || ch.id)}`} className="text-xs px-2 py-1 rounded border hover:bg-muted">
                  Xem kênh
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

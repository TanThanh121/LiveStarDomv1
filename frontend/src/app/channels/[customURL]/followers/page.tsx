"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import api from "@/lib/api";

type Follower = { id: string; username: string; avatar?: string; role: "vip" | "viewer" };

export default function ChannelFollowersPage() {
  const { customURL } = useParams() as { customURL: string };
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Follower[]>([]);
  const [q, setQ] = useState("");
  const [role, setRole] = useState<"all" | "vip" | "viewer">("all");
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
        const chRes = await api.get(`/channels/@${encodeURIComponent(customURL)}`);
        const ch = chRes.data?.data || chRes.data;
        const chId = ch?._id || ch?.id;
        if (!chId) {
          setItems([]);
          return;
        }
        const foRes = await api.get(`/follows/${chId}/followers`);
        const list = (foRes.data?.data || foRes.data || []) as Array<{
          follower?: { _id?: string; username?: string; displayName?: string; avatar?: string; isVerified?: boolean };
        }>;
        const mapped: Follower[] = list
          .map((f) => {
            const u = f?.follower || {};
            const id = u._id || "";
            const username = u.username || u.displayName || id || "";
            let avatar = u.avatar || "";
            if (avatar.startsWith("/uploads")) avatar = `${backendBase}${avatar}`;
            const role: "vip" | "viewer" = u.isVerified ? "vip" : "viewer";
            return { id, username, avatar, role };
          })
          .filter((x) => x.id);
        if (!cancelled) setItems(mapped);
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [customURL, backendBase]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items
      .filter((i) => (role === "all" ? true : i.role === role))
      .filter((i) => (term ? i.username.toLowerCase().includes(term) : true));
  }, [items, q, role]);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h1 className="text-xl font-semibold">Followers của @{customURL}</h1>
        <div className="text-sm">Tổng: {items.length}</div>
      </div>
      <div className="mb-3 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo username" />
        <div className="flex items-center gap-2">
          {["all", "vip", "viewer"].map((r) => (
            <button
              key={r}
              type="button"
              className={`h-9 px-3 rounded-md border ${role === r ? "bg-foreground text-background" : "bg-background"}`}
              onClick={() => setRole(r as "all" | "vip" | "viewer")}
            >
              {String(r).toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {filtered.map((u) => (
            <div key={u.id} className="flex items-center gap-3 rounded border p-2">
              <Avatar className="size-8">
                {u.avatar ? <AvatarImage src={u.avatar} alt={u.username} /> : null}
                <AvatarFallback>{u.username.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate flex items-center gap-2">
                  {u.username}
                  <Badge variant={u.role === "viewer" ? "outline" : "secondary"}>{u.role}</Badge>
                </div>
              </div>
              <button type="button" className="text-xs px-2 py-1 rounded border hover:bg-muted">
                Xem hồ sơ
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

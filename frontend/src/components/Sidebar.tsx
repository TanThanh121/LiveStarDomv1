"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

type ChannelItem = { _id: string; name?: string; customURL?: string; owner?: { username?: string; avatar?: string }; followers?: number; avatar?: string; _randomViewers?: number; isLive?: boolean; _isLive?: boolean; _isFollowing?: boolean };

export default function Sidebar() {
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(false);
  const followingMock = useMemo(
    () => [
      { id: "fav-1", name: "Kênh A", avatar: "", viewers: 124, isLive: true },
      { id: "fav-2", name: "Kênh B", avatar: "", viewers: 89, isLive: false },
      { id: "fav-3", name: "Kênh C", avatar: "", viewers: 203, isLive: true },
      { id: "fav-4", name: "Kênh D", avatar: "", viewers: 56, isLive: false },
    ],
    []
  );

  useEffect(() => {
    const fetchChannels = async () => {
      try {
        setLoading(true);
        const res = await api.get("/channels?limit=20");
        const list: ChannelItem[] = (res.data?.data?.channels || res.data?.channels || []).map((c: ChannelItem) => ({ ...c, _randomViewers: Math.floor(10 + Math.random() * 100), _isLive: c.isLive ?? Math.random() > 0.5, _isFollowing: Math.random() > 0.6 }));
        setChannels(list.filter((c) => c._isLive));
      } catch (err) {
        void err;
      } finally {
        setLoading(false);
      }
    };
    fetchChannels();
  }, []);

  return (
    <aside className="w-64 border-r hidden md:block">
      <div className="sticky top-14 h-[calc(100vh-56px)] overflow-y-auto p-3">
        <nav className="mb-3">
          <ul className="space-y-1">
            <li>
              <Link href="/" className="block px-2 py-2 rounded hover:bg-muted">Trang chủ</Link>
            </li>
            <li>
              <Link href="/dashboard/go-live" className="block px-2 py-2 rounded hover:bg-muted">Go Live</Link>
            </li>
          </ul>
        </nav>
        <div className="mb-3">
          <div className="text-sm font-medium px-2 py-1">Đang theo dõi</div>
          <div className="space-y-1">
            {followingMock.map((f) => (
              <div key={f.id} className="flex items-center gap-2 px-2 py-2">
                <Avatar className="size-6">
                  {f.avatar ? <AvatarImage src={f.avatar} alt="" /> : null}
                  <AvatarFallback>{f.name.slice(0,1).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 truncate">
                  <div className="text-sm truncate flex items-center gap-2">
                    {f.name}
                    {f.isLive ? (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] bg-destructive text-white">LIVE</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Offline</span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1"><Users className="size-3" />{f.viewers}</div>
                </div>
                <Link href={`/watch?room=${encodeURIComponent(f.id)}`} className="ml-auto text-xs px-2 py-1 rounded border hover:bg-muted">Xem</Link>
              </div>
            ))}
          </div>
        </div>
        {loading ? (
          <div className="px-2 py-1">
            <Skeleton className="h-4 w-28" />
          </div>
        ) : (
          <div className="flex items-center gap-1 px-2 py-1 text-sm">
            <Users className="size-3" />
            <span>Đang theo dõi:</span>
            <span className="font-medium">{channels.filter((c) => c._isFollowing).length}</span>
          </div>
        )}
        <div className="text-sm font-medium px-2 py-1">Dành cho bạn</div>
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2 px-2 py-2">
                <Skeleton className="h-6 w-6 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1">
            {channels.map((c) => (
              <div key={c._id} className="group relative">
                <Link href={`/channels/${c.customURL || c._id}`} className="flex items-center gap-2 px-2 py-2 rounded hover:bg-muted">
                  <Avatar className="size-6">
                    {c.owner?.avatar || c.avatar ? <AvatarImage src={(c.owner?.avatar || c.avatar) as string} alt="" /> : null}
                    <AvatarFallback>{(c.owner?.username || c.name || "U").slice(0,1).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 truncate">
                    <div className="text-sm truncate">{c.name || c.owner?.username || "Kênh"}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1"><Users className="size-3" />{c.followers ?? c._randomViewers ?? 0} đang xem</div>
                  </div>
                </Link>
                <div className="hidden group-hover:block absolute left-[calc(100%+8px)] top-0 z-40 w-64 rounded-md border bg-popover shadow-md p-2">
                  <div className="h-36 bg-black rounded mb-2" />
                  <div className="flex items-center justify-between text-sm">
                    <span>{c.name || c.owner?.username || "Kênh"}</span>
                    <span className="inline-flex items-center gap-1 text-muted-foreground"><Users className="size-3" />{c.followers ?? c._randomViewers ?? 0}</span>
                  </div>
                  <Link href={`/watch?room=${encodeURIComponent(c._id)}`} className="mt-2 block text-center px-3 py-1 rounded border hover:bg-muted">Xem live</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}

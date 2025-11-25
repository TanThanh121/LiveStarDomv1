"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Users } from "lucide-react";

type ChannelItem = { _id: string; name?: string; customURL?: string; owner?: { username?: string; avatar?: string }; followers?: number; avatar?: string; _randomViewers?: number };

export default function Sidebar() {
  const [channels, setChannels] = useState<ChannelItem[]>([]);

  useEffect(() => {
    const fetchChannels = async () => {
      try {
        const res = await api.get("/channels?limit=20");
        const list: ChannelItem[] = (res.data?.data?.channels || res.data?.channels || []).map((c: ChannelItem) => ({ ...c, _randomViewers: Math.floor(10 + Math.random() * 100) }));
        setChannels(list);
      } catch (err) {
        void err;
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
        <div className="text-sm font-medium px-2 py-1">Dành cho bạn</div>
        <div className="space-y-1">
          {channels.map((c) => (
            <Link key={c._id} href={`/channels/${c.customURL || c._id}`} className="flex items-center gap-2 px-2 py-2 rounded hover:bg-muted">
              <Avatar className="size-6">
                {c.owner?.avatar || c.avatar ? <AvatarImage src={(c.owner?.avatar || c.avatar) as string} alt="" /> : null}
                <AvatarFallback>{(c.owner?.username || c.name || "U").slice(0,1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex-1 truncate">
                <div className="text-sm truncate">{c.name || c.owner?.username || "Kênh"}</div>
                <div className="text-xs text-muted-foreground flex items-center gap-1"><Users className="size-3" />{c.followers ?? c._randomViewers ?? 0} đang xem</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </aside>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Users } from 'lucide-react';

type FollowItem = {
  id: string;
  name: string;
  avatar?: string;
  banner?: string;
  isLive: boolean;
  viewers: number;
  peak?: number;
};

export default function FollowingPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<FollowItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'live' | 'offline'>('all');

  useEffect(() => {
    const t = setTimeout(() => {
      const demo: FollowItem[] = [
        { id: 'ch-1', name: 'GamerVN', avatar: 'https://i.pravatar.cc/100?u=gamervn', banner: 'https://images.unsplash.com/photo-1542751371-653f8b61b8e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', isLive: true, viewers: 820, peak: 1020 },
        { id: 'ch-2', name: 'ChillTalk', avatar: 'https://i.pravatar.cc/100?u=chilltalk', banner: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', isLive: true, viewers: 540, peak: 800 },
        { id: 'ch-3', name: 'LofiVN', avatar: 'https://i.pravatar.cc/100?u=lofivn', banner: 'https://images.unsplash.com/photo-1511379938547-c1f6941983b9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', isLive: false, viewers: 0, peak: 700 },
        { id: 'ch-4', name: 'AgentVN', avatar: 'https://i.pravatar.cc/100?u=agentvn', banner: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', isLive: true, viewers: 690, peak: 950 },
      ];
      setItems(demo);
      setLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, []);

  const filtered = useMemo(() => {
    return items.filter((i) => filter === 'all' ? true : filter === 'live' ? i.isLive : !i.isLive);
  }, [items, filter]);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h1 className="text-xl font-semibold">Đang theo dõi</h1>
        <div className="flex items-center gap-2">
          <button type="button" className={`h-8 px-3 rounded-md border ${filter === 'all' ? 'bg-foreground text-background' : 'bg-background'}`} onClick={() => setFilter('all')}>Tất cả</button>
          <button type="button" className={`h-8 px-3 rounded-md border ${filter === 'live' ? 'bg-foreground text-background' : 'bg-background'}`} onClick={() => setFilter('live')}>Đang live</button>
          <button type="button" className={`h-8 px-3 rounded-md border ${filter === 'offline' ? 'bg-foreground text-background' : 'bg-background'}`} onClick={() => setFilter('offline')}>Offline</button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ch) => (
            <Card key={ch.id} className="transition-all hover:shadow-md hover:border-ring">
              <CardContent className="p-3 flex items-center gap-3">
                <Avatar className="size-10">
                  {ch.avatar ? <AvatarImage src={ch.avatar} alt={ch.name} /> : null}
                  <AvatarFallback>{ch.name.slice(0,1).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate flex items-center gap-2">
                    {ch.name}
                    {ch.isLive ? <Badge className="bg-red-600">LIVE</Badge> : <Badge variant="secondary">Offline</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1"><Users className="size-3" />{ch.viewers} {typeof ch.peak === 'number' && ch.peak > 0 ? `(peak ${ch.peak})` : ''}</div>
                </div>
                {ch.isLive ? (
                  <Link href={`/watch?room=${encodeURIComponent(ch.id)}`} className="text-xs px-2 py-1 rounded border hover:bg-muted">Xem live</Link>
                ) : (
                  <Link href={`/channels/${encodeURIComponent(ch.id)}`} className="text-xs px-2 py-1 rounded border hover:bg-muted">Xem kênh</Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

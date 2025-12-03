'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Users } from 'lucide-react';
import api from '@/lib/api';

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
    const run = async () => {
      setLoading(true);
      try {
        const meRes = await api.get('/follows/me', { params: { limit: 60 } });
        const raw = (meRes.data?.data || meRes.data) as { following?: { _id?: string; id?: string; name?: string; customURL?: string; banner?: string } }[];
        const liveRes = await api.get('/streams/live', { params: { limit: 100 } }).catch(() => ({ data: { data: { streams: [] } } } as unknown as { data: { data: { streams: [] } } }));
        const liveStreams = (liveRes.data?.data?.streams || []) as { channel?: { _id?: string; id?: string } }[];
        const liveSet = new Set<string>(liveStreams.map((s) => s?.channel?._id || s?.channel?.id).filter((v): v is string => !!v));
        const list: FollowItem[] = (raw || []).map((f) => {
          const ch = f?.following || {};
          const chId = ch?._id || ch?.id || '';
          return {
            id: chId,
            name: ch?.name || ch?.customURL || 'Kênh',
            avatar: ch?.banner,
            banner: ch?.banner,
            isLive: chId ? liveSet.has(chId) : false,
            viewers: 0,
          };
        });
        try {
          const results = await Promise.allSettled(list.map((i) => api.get(`/channels/${i.id}/viewers`)));
          results.forEach((r, idx) => {
            if (r.status === 'fulfilled') {
              const d = (r.value.data?.data || r.value.data) as { current?: number; peak?: number };
              list[idx].viewers = typeof d?.current === 'number' ? d.current : list[idx].viewers;
              list[idx].peak = typeof d?.peak === 'number' ? d.peak : list[idx].peak;
            }
          });
        } catch {}
        setItems(list);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    };
    run();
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

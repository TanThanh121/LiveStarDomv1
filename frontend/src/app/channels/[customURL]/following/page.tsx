'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Users } from 'lucide-react';
import api from '@/lib/api';

type FollowingItem = { id: string; name: string; slug?: string; avatar?: string; isLive: boolean; viewers: number; peak?: number };

export default function ChannelFollowingPage() {
  const { customURL } = useParams() as { customURL: string };
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<FollowingItem[]>([]);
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
        const list: FollowingItem[] = (raw || []).map((f) => {
          const ch = f?.following || {};
          const chId = ch?._id || ch?.id || '';
          return {
            id: chId,
            name: ch?.name || ch?.customURL || 'Kênh',
            slug: ch?.customURL,
            avatar: ch?.banner,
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
  }, [customURL]);

  const filtered = useMemo(() => items.filter((i) => filter==='all'?true:filter==='live'?i.isLive:!i.isLive), [items, filter]);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h1 className="text-xl font-semibold">Following của @{customURL}</h1>
        <div className="flex items-center gap-2">
          <button type="button" className={`h-8 px-3 rounded-md border ${filter==='all'?'bg-foreground text-background':'bg-background'}`} onClick={() => setFilter('all')}>Tất cả</button>
          <button type="button" className={`h-8 px-3 rounded-md border ${filter==='live'?'bg-foreground text-background':'bg-background'}`} onClick={() => setFilter('live')}>Đang live</button>
          <button type="button" className={`h-8 px-3 rounded-md border ${filter==='offline'?'bg-foreground text-background':'bg-background'}`} onClick={() => setFilter('offline')}>Offline</button>
        </div>
      </div>
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ch) => (
            <div key={ch.id} className="rounded border p-3 flex items-center gap-3">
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
                <Link href={`/channels/${encodeURIComponent(ch.slug || ch.id)}`} className="text-xs px-2 py-1 rounded border hover:bg-muted">Xem kênh</Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

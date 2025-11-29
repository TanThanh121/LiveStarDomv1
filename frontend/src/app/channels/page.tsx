'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Users } from 'lucide-react';

type ChannelItem = {
  _id: string;
  name?: string;
  customURL?: string;
  description?: string;
  banner?: string;
  category?: string;
  tags?: string[];
  owner?: { username?: string; avatar?: string };
  followers?: number;
  totalViews?: number;
  isLive?: boolean;
  avatar?: string;
  _randomViewers?: number;
  _isLive?: boolean;
};

export default function ChannelsPage() {
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'live' | 'offline'>('all');
  const [cat, setCat] = useState<string>('all');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const res = await api.get('/channels?limit=36');
        const list: ChannelItem[] = (res.data?.data?.channels || res.data?.channels || []).map((c: ChannelItem) => ({
          ...c,
          _randomViewers: Math.floor(10 + Math.random() * 300),
          _isLive: c.isLive ?? Math.random() > 0.5,
        }));
        if (!cancelled) setChannels(list);
      } catch {
        const mock: ChannelItem[] = Array.from({ length: 12 }).map((_, i) => ({
          _id: `ch-${i + 1}`,
          name: `Kênh #${i + 1}`,
          customURL: `kenh_${i + 1}`,
          banner: `https://placehold.co/1200x400?text=Banner+${i + 1}`,
          category: i % 2 === 0 ? 'gaming' : 'irl',
          tags: ['vi', 'chill'],
          followers: Math.floor(100 + Math.random() * 2000),
          totalViews: Math.floor(1000 + Math.random() * 50000),
          _randomViewers: Math.floor(10 + Math.random() * 300),
          _isLive: Math.random() > 0.5,
        }));
        if (!cancelled) setChannels(mock);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    channels.forEach((c) => { if (c.category) set.add(c.category); });
    return ['all', ...Array.from(set)];
  }, [channels]);

  const filtered = useMemo(() => {
    return channels
      .filter((c) => {
        if (filter === 'live') return !!c._isLive;
        if (filter === 'offline') return !c._isLive;
        return true;
      })
      .filter((c) => {
        if (cat === 'all') return true;
        return (c.category || 'other') === cat;
      })
      .filter((c) => {
        const term = q.trim().toLowerCase();
        if (!term) return true;
        const name = (c.name || '').toLowerCase();
        const handle = (c.customURL || '').toLowerCase();
        return name.includes(term) || handle.includes(term);
      });
  }, [channels, filter, cat, q]);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h1 className="text-xl font-semibold">Kênh</h1>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2 w-full max-w-3xl">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm kênh" />
          <div className="flex items-center gap-2">
            <Button type="button" variant={filter === 'all' ? 'default' : 'outline'} className="h-9" onClick={() => setFilter('all')}>Tất cả</Button>
            <Button type="button" variant={filter === 'live' ? 'default' : 'outline'} className="h-9" onClick={() => setFilter('live')}>Đang live</Button>
            <Button type="button" variant={filter === 'offline' ? 'default' : 'outline'} className="h-9" onClick={() => setFilter('offline')}>Offline</Button>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            {categories.map((c) => (
              <button key={c} type="button" onClick={() => setCat(c)} className={`h-9 px-3 rounded-md border ${cat === c ? 'bg-foreground text-background' : 'bg-background'}`}>{c.toUpperCase()}</button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ch) => {
            const handle = ch.customURL ? `/channels/${ch.customURL}` : `/channels/${ch._id}`;
            return (
              <Card key={ch._id} className="group transition-all hover:shadow-md hover:border-ring">
                <CardContent className="p-0">
                  <div className="relative w-full h-28 overflow-hidden rounded-t-md">
                    <Image src={(ch.banner || `https://placehold.co/800x240?text=${encodeURIComponent(ch.name || ch.customURL || ch._id)}`)} alt="Banner" fill className="object-cover" />
                    <div className="absolute top-2 left-2 flex items-center gap-2">
                      {ch._isLive ? (
                        <Badge className="bg-red-600">LIVE</Badge>
                      ) : (
                        <Badge variant="secondary">Offline</Badge>
                      )}
                      <span className="px-2 py-0.5 rounded bg-black/50 text-white text-xs flex items-center gap-1">
                        <Users className="size-3" />
                        {ch._randomViewers}
                      </span>
                    </div>
                  </div>
                  <div className="p-3 flex items-center gap-3">
                    <Avatar className="size-9">
                      {(() => {
                        const a = ch.avatar || ch.owner?.avatar;
                        if (!a) return null;
                        const src = a.startsWith('http://') || a.startsWith('https://') || a.startsWith('data:') ? a : `/${a}`;
                        return <AvatarImage alt="" src={src} />;
                      })()}
                      <AvatarFallback>{(ch.name || ch.owner?.username || 'U').slice(0,1).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{ch.name || ch.owner?.username || 'Kênh'}</div>
                      <div className="text-xs text-muted-foreground truncate">@{ch.customURL || ch._id}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {ch.category ? <Badge variant="outline">{ch.category}</Badge> : null}
                        {Array.isArray(ch.tags) ? ch.tags.slice(0, 3).map((t) => (
                          <Badge key={t} variant="secondary">#{t}</Badge>
                        )) : null}
                      </div>
                    </div>
                  </div>
                  <div className="px-3 pb-3 flex items-center gap-2">
                    <Link href={handle} className="text-xs px-2 py-1 rounded border hover:bg-muted">Xem kênh</Link>
                    {ch._isLive ? (
                      <Link href={`/watch?room=${encodeURIComponent(ch._id)}`} className="text-xs px-2 py-1 rounded border hover:bg-muted">Xem live</Link>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}


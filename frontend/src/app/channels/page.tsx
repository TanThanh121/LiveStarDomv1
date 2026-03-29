'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
 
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
  const demo: ChannelItem[] = [
    { _id: 'ch-1', name: 'GamerVN', customURL: 'gamervn', banner: 'https://images.unsplash.com/photo-1542751371-653f8b61b8e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', category: 'gaming', tags: ['vi','rank'], followers: 1200, totalViews: 52000, _randomViewers: 820, _isLive: true, avatar: 'https://i.pravatar.cc/100?u=gamervn' },
    { _id: 'ch-2', name: 'ChillTalk', customURL: 'chilltalk', banner: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', category: 'irl', tags: ['chat','chill'], followers: 980, totalViews: 31000, _randomViewers: 540, _isLive: true, avatar: 'https://i.pravatar.cc/100?u=chilltalk' },
    { _id: 'ch-3', name: 'LofiVN', customURL: 'lofivn', banner: 'https://images.unsplash.com/photo-1511379938547-c1f6941983b9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', category: 'music', tags: ['lofi','chill'], followers: 1500, totalViews: 45000, _randomViewers: 0, _isLive: false, avatar: 'https://i.pravatar.cc/100?u=lofivn' },
    { _id: 'ch-4', name: 'AgentVN', customURL: 'agentvn', banner: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', category: 'gaming', tags: ['fps'], followers: 1100, totalViews: 38000, _randomViewers: 690, _isLive: true, avatar: 'https://i.pravatar.cc/100?u=agentvn' },
    { _id: 'ch-5', name: 'PianoVN', customURL: 'pianovn', banner: 'https://images.unsplash.com/photo-1507874457470-272b3c8d8ee2?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', category: 'music', tags: ['piano'], followers: 760, totalViews: 22000, _randomViewers: 0, _isLive: false, avatar: 'https://i.pravatar.cc/100?u=pianovn' },
    { _id: 'ch-6', name: 'BuilderVN', customURL: 'buildervn', banner: 'https://images.unsplash.com/photo-1551033406-611cf9a28f76?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', category: 'gaming', tags: ['minecraft'], followers: 860, totalViews: 26000, _randomViewers: 510, _isLive: true, avatar: 'https://i.pravatar.cc/100?u=buildervn' },
  ];
  const [channels] = useState<ChannelItem[]>(demo);
  const loading = false;
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'live' | 'offline'>('all');
  const [cat, setCat] = useState<string>('all');

  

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
                    <Image src={(ch.banner || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=240&q=80')} alt="Banner" fill className="object-cover" />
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

'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Users } from 'lucide-react';
import StreamCard from '@/components/StreamCard';
import api from '@/lib/api';
import { Stream } from '@/types';
type ChannelItem = { _id: string; name?: string; customURL?: string; avatar?: string; banner?: string; isLive?: boolean; followers?: number; category?: string; _randomViewers?: number };

export default function SearchPage() {
  const [q, setQ] = useState('');
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<'streams' | 'channels'>('streams');
  const [loading, setLoading] = useState(false);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [channels, setChannels] = useState<ChannelItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        interface StreamsResponse { data?: { data?: { streams?: Stream[] } } }
        interface ChannelsResponse { data?: { data?: { channels?: ChannelItem[] } } }
        const [sRes, cRes]: [StreamsResponse, ChannelsResponse] = await Promise.all([
          api.get('/streams/live').catch(() => ({ } as StreamsResponse)),
          api.get('/channels?limit=36').catch(() => ({ } as ChannelsResponse)),
        ]);
        const sList: Stream[] = sRes.data?.data?.streams ?? [];
        const cListRaw: ChannelItem[] = cRes.data?.data?.channels ?? [];
        const cList: ChannelItem[] = cListRaw.map((c) => ({ ...c, _randomViewers: Math.floor(10 + Math.random() * 300) }));
        if (!cancelled) {
          setStreams(sList.length ? sList : Array.from({ length: 9 }).map((_, i) => ({ id: `live-${i+1}`, title: `Live #${i+1}`, thumbnail: `https://placehold.co/640x360?text=Live+${i+1}`, category: i%2? 'irl':'gaming', viewers: Math.floor(50+Math.random()*500) })));
          setChannels(cList.length ? cList : Array.from({ length: 9 }).map((_, i) => ({ _id: `ch-${i+1}`, name: `Kênh #${i+1}`, customURL: `kenh_${i+1}`, isLive: Math.random()>0.5, followers: Math.floor(100+Math.random()*2000), category: i%2? 'irl':'gaming', _randomViewers: Math.floor(10+Math.random()*300) })));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const v = searchParams.get('q') || '';
    setQ(v);
  }, [searchParams]);

  const sFiltered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return streams;
    return streams.filter((s) => s.title.toLowerCase().includes(term) || s.category.toLowerCase().includes(term));
  }, [q, streams]);
  const cFiltered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return channels;
    return channels.filter((c) => (c.name || '').toLowerCase().includes(term) || (c.customURL || '').toLowerCase().includes(term) || (c.category || '').toLowerCase().includes(term));
  }, [q, channels]);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h1 className="text-xl font-semibold">Tìm kiếm</h1>
        <div className="flex items-center gap-2">
          <button type="button" className={`h-8 px-3 rounded-md border ${tab === 'streams' ? 'bg-foreground text-background' : 'bg-background'}`} onClick={() => setTab('streams')}>Streams</button>
          <button type="button" className={`h-8 px-3 rounded-md border ${tab === 'channels' ? 'bg-foreground text-background' : 'bg-background'}`} onClick={() => setTab('channels')}>Kênh</button>
        </div>
      </div>
      <div className="mb-3">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nhập từ khoá: tiêu đề, danh mục, tên kênh..." />
      </div>

      {tab === 'streams' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-48" />)
          ) : (
            sFiltered.map((stream) => (
              <Link key={stream.id} href={`/watch?${stream.playbackUrl ? `url=${encodeURIComponent(stream.playbackUrl)}&` : ''}room=${encodeURIComponent(stream.id)}`} className="block">
                <StreamCard stream={stream} />
              </Link>
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-56" />)
          ) : (
            cFiltered.map((ch) => (
              <Card key={ch._id} className="transition-all hover:shadow-md hover:border-ring">
                <CardContent className="p-3 flex items-center gap-3">
                  <Avatar className="size-10">
                    {ch.avatar ? <AvatarImage src={ch.avatar} alt={ch.name || ch.customURL || 'Kênh'} /> : null}
                    <AvatarFallback>{(ch.name || ch.customURL || 'U').slice(0,1).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate flex items-center gap-2">
                      {ch.name || ch.customURL}
                      {ch.isLive ? <Badge className="bg-red-600">LIVE</Badge> : <Badge variant="secondary">Offline</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1"><Users className="size-3" />{ch._randomViewers ?? 0}</div>
                  </div>
                  <Link href={ch.isLive ? `/watch?room=${encodeURIComponent(ch._id)}` : `/channels/${encodeURIComponent(ch.customURL || ch._id)}`} className="text-xs px-2 py-1 rounded border hover:bg-muted">Xem</Link>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}

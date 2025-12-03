'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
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
type ChannelItem = { _id: string; name?: string; customURL?: string; avatar?: string; banner?: string; isLive?: boolean; followers?: number; category?: string; currentViewers?: number; peakViewers?: number };

function SearchContent() {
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
        const qRaw = q || searchParams.get('q') || '';
        const qNormalized = qRaw.replace(/^@+/, '').trim();
        const [sRes, cRes] = await Promise.all([
          api.get('/streams/live').catch(() => ({ data: { data: { streams: [] } } })),
          api.get('/channels', { params: { limit: 36, q: qNormalized || undefined } }).catch(() => ({ data: { data: [] } })),
        ]);
        const liveRaw = (sRes.data?.data?.streams || []) as { _id?: string; id?: string; title?: string; thumbnail?: string; category?: string; viewers?: number; playbackUrl?: string; channel?: { _id?: string; id?: string; name?: string; customURL?: string } }[];
        const sList: Stream[] = liveRaw.filter((s) => s?._id || s?.id).map((s) => ({
          id: String(s?._id || s?.id),
          title: s?.title || 'Untitled',
          thumbnail: s?.thumbnail || `https://placehold.co/640x360/png?text=${encodeURIComponent(s?.title || 'Live')}`,
          category: s?.category || 'other',
          viewers: typeof s?.viewers === 'number' ? s.viewers : 0,
          playbackUrl: s?.playbackUrl,
          channel: s?.channel ? { name: s.channel.name, customURL: s.channel.customURL } : undefined,
        }));
        const cListRaw = (cRes.data?.data || []) as { _id?: string; id?: string; name?: string; customURL?: string; avatar?: string; banner?: string; followers?: number; category?: string }[];
        const liveByChannel = new Map<string, { id: string; playbackUrl?: string; viewers: number }>();
        for (const s of liveRaw) {
          const chId = s?.channel?._id || s?.channel?.id;
          if (chId) liveByChannel.set(chId, { id: String(s?._id || s?.id || ''), playbackUrl: s?.playbackUrl, viewers: s?.viewers || 0 });
        }
        let cList: ChannelItem[] = cListRaw.map((c) => {
          const id = c?._id || c?.id;
          const live = id ? liveByChannel.get(id) : undefined;
          return {
            _id: id,
            name: c?.name,
            customURL: c?.customURL,
            avatar: c?.avatar,
            banner: c?.banner,
            isLive: !!live,
            followers: c?.followers,
            category: c?.category,
            currentViewers: live ? live.viewers : 0,
            peakViewers: 0,
          } as ChannelItem;
        });
        if (qNormalized) {
          try {
            const slugRes = await api.get(`/channels/@${qNormalized}`);
            const ch = slugRes.data?.data || slugRes.data;
            if (ch?._id && !cList.some((x) => x._id === ch._id)) {
              const live = liveByChannel.get(ch._id);
              cList.unshift({
                _id: ch._id,
                name: ch.name,
                customURL: ch.customURL,
                avatar: ch.avatar,
                banner: ch.banner,
                isLive: !!live,
                followers: ch.followers,
                category: ch.category,
                currentViewers: live ? live.viewers : 0,
                peakViewers: 0,
              });
            }
          } catch {}
        }
        try {
          const viewerResults = await Promise.allSettled(
            cList.map((c) => api.get(`/channels/${c._id}/viewers`))
          );
          const byId = new Map<string, { current?: number; peak?: number }>();
          viewerResults.forEach((r, idx) => {
            if (r.status === 'fulfilled') {
              const data = (r.value.data?.data || r.value.data) as { current?: number; peak?: number };
              byId.set(cList[idx]._id, { current: data?.current, peak: data?.peak });
            }
          });
          cList = cList.map((c) => {
            const v = byId.get(c._id);
            return { ...c, currentViewers: typeof v?.current === 'number' ? v.current : c.currentViewers, peakViewers: typeof v?.peak === 'number' ? v.peak : c.peakViewers };
          });
        } catch {}
        if (!cancelled) {
          setStreams(sList);
          setChannels(cList);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [q, searchParams]);

  useEffect(() => {
    const v = searchParams.get('q') || '';
    setQ(v);
    if (v.trim().startsWith('@')) setTab('channels');
  }, [searchParams]);

  useEffect(() => {
    const v = q.trim();
    if (v.startsWith('@')) setTab('channels');
  }, [q]);

  const sFiltered = useMemo(() => {
    const termRaw = q.trim().toLowerCase();
    const term = termRaw.startsWith('@') ? termRaw.replace(/^@+/, '') : termRaw;
    if (!term) return streams;
    return streams.filter((s) => {
      const title = s.title.toLowerCase();
      const cat = s.category.toLowerCase();
      const chName = (s.channel?.name || '').toLowerCase();
      const chSlug = (s.channel?.customURL || '').toLowerCase();
      return title.includes(term) || cat.includes(term) || chName.includes(term) || chSlug.includes(term);
    });
  }, [q, streams]);
  const cFiltered = useMemo(() => {
    const termRaw = q.trim().toLowerCase();
    const term = termRaw.startsWith('@') ? termRaw.replace(/^@+/, '') : termRaw;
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
                    <div className="text-xs text-muted-foreground flex items-center gap-1"><Users className="size-3" />{ch.currentViewers ?? 0} {typeof ch.peakViewers === 'number' && ch.peakViewers > 0 ? `(peak ${ch.peakViewers})` : ''}</div>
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

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-4"><Skeleton className="h-48" /></div>}>
      <SearchContent />
    </Suspense>
  );
}

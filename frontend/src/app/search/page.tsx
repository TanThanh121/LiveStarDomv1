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
import { Stream } from '@/types';
type ChannelItem = { _id: string; name?: string; customURL?: string; avatar?: string; banner?: string; isLive?: boolean; followers?: number; category?: string; currentViewers?: number; peakViewers?: number };

function SearchContent() {
  const [q, setQ] = useState('');
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<'streams' | 'channels'>('streams');
  const [loading, setLoading] = useState(false);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [tag, setTag] = useState<string>('all');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const qRaw = q || searchParams.get('q') || '';
        const qNormalized = qRaw.replace(/^@+/, '').trim();
        const demoStreams: Stream[] = [
          { id: 's-1', title: 'Liên Quân Leo Rank', thumbnail: 'https://images.unsplash.com/photo-1542751371-653f8b61b8e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80', category: 'gaming', viewers: 820, playbackUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', tags: ['moba','rank','vn'] },
          { id: 's-2', title: 'Just Chatting Đêm Khuya', thumbnail: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80', category: 'irl', viewers: 540, playbackUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', tags: ['chat','late-night','vn'] },
          { id: 's-3', title: 'Piano Chill', thumbnail: 'https://images.unsplash.com/photo-1507874457470-272b3c8d8ee2?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80', category: 'music', viewers: 230, playbackUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', tags: ['piano','chill','instrumental'] },
          { id: 's-4', title: 'Valorant Rank Up', thumbnail: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80', category: 'gaming', viewers: 690, playbackUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', tags: ['valorant','ranked','fps'] },
          { id: 's-5', title: 'Cover Acoustic', thumbnail: 'https://images.unsplash.com/photo-1511671782779-c1f6941983b9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80', category: 'music', viewers: 275, playbackUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', tags: ['acoustic','cover','guitar'] },
        ];
        const demoChannels: ChannelItem[] = [
          { _id: 'ch-1', name: 'GamerVN', customURL: 'gamervn', avatar: 'https://i.pravatar.cc/100?u=gamervn', banner: 'https://images.unsplash.com/photo-1542751371-653f8b61b8e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', isLive: true, followers: 1200, category: 'gaming', currentViewers: 820, peakViewers: 1020 },
          { _id: 'ch-2', name: 'ChillTalk', customURL: 'chilltalk', avatar: 'https://i.pravatar.cc/100?u=chilltalk', banner: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', isLive: true, followers: 980, category: 'irl', currentViewers: 540, peakViewers: 800 },
          { _id: 'ch-3', name: 'LofiVN', customURL: 'lofivn', avatar: 'https://i.pravatar.cc/100?u=lofivn', banner: 'https://images.unsplash.com/photo-1511379938547-c1f6941983b9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', isLive: false, followers: 1500, category: 'music', currentViewers: 0, peakViewers: 700 },
          { _id: 'ch-4', name: 'AgentVN', customURL: 'agentvn', avatar: 'https://i.pravatar.cc/100?u=agentvn', banner: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', isLive: true, followers: 1100, category: 'gaming', currentViewers: 690, peakViewers: 950 },
          { _id: 'ch-5', name: 'PianoVN', customURL: 'pianovn', avatar: 'https://i.pravatar.cc/100?u=pianovn', banner: 'https://images.unsplash.com/photo-1507874457470-272b3c8d8ee2?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80', isLive: false, followers: 760, category: 'music', currentViewers: 0, peakViewers: 400 },
        ];
        const term = (qNormalized || '').toLowerCase();
        const sFiltered = term ? demoStreams.filter((s) => s.title.toLowerCase().includes(term) || s.category.toLowerCase().includes(term)) : demoStreams;
        const cFiltered = term ? demoChannels.filter((c) => (c.name || '').toLowerCase().includes(term) || (c.customURL || '').toLowerCase().includes(term)) : demoChannels;
        if (!cancelled) {
          setStreams(sFiltered);
          setChannels(cFiltered);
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
    const tagOk = (s: Stream) => tag === 'all' ? true : (s.tags || []).includes(tag);
    if (!term) return streams.filter(tagOk);
    return streams.filter((s) => {
      const title = s.title.toLowerCase();
      const cat = s.category.toLowerCase();
      const chName = (s.channel?.name || '').toLowerCase();
      const chSlug = (s.channel?.customURL || '').toLowerCase();
      const byTag = (s.tags || []).some((t) => t.toLowerCase().includes(term));
      return (title.includes(term) || cat.includes(term) || chName.includes(term) || chSlug.includes(term) || byTag) && tagOk(s);
    });
  }, [q, streams, tag]);
  const tags = useMemo(() => ['all', ...Array.from(new Set(streams.flatMap((s) => s.tags || [])))], [streams]);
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
      <div className="mb-3 flex flex-wrap gap-2">
        {tags.map((t) => (
          <button key={t} type="button" className={`h-8 px-3 rounded-md border ${tag === t ? 'bg-foreground text-background' : 'bg-background'}`} onClick={() => setTag(t)}>
            {t.toUpperCase()}
          </button>
        ))}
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

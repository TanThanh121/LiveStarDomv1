'use client';

import { useEffect, useMemo, useState } from 'react';
import StreamCard from '@/components/StreamCard';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { Stream } from '@/types';

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [streams, setStreams] = useState<Stream[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      const mockStreams: Stream[] = Array.from({ length: 9 }).map((_, i) => ({
        id: `live-${i + 1}`,
        title: `Live Stream #${i + 1}`,
        thumbnail: `https://placehold.co/640x360?text=Live+${i + 1}`,
        category: i % 2 === 0 ? 'Gaming' : 'Just Chatting',
        viewerCount: Math.floor(50 + Math.random() * 500),
      }));
      setStreams(mockStreams);
      setLoading(false);
    }, 600);
    return () => clearTimeout(t);
  }, []);

  const recommended = useMemo(() => streams.slice(0, 6), [streams]);
  const gaming = useMemo(() => streams.filter((s) => s.category === 'Gaming').slice(0, 6), [streams]);
  const chatting = useMemo(() => streams.filter((s) => s.category === 'Just Chatting').slice(0, 6), [streams]);
  const trending = useMemo(() => streams.slice().sort((a, b) => b.viewerCount - a.viewerCount).slice(0, 6), [streams]);

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-4">Khám phá</h1>
      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Đề xuất</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48" />)
            : recommended.map((stream) => (
                <Link key={stream.id} href={`/watch?room=${encodeURIComponent(stream.id)}`} className="block">
                  <StreamCard stream={stream} />
                </Link>
              ))}
        </div>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Game</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48" />)
            : gaming.map((stream) => (
                <Link key={stream.id} href={`/watch?room=${encodeURIComponent(stream.id)}`} className="block">
                  <StreamCard stream={stream} />
                </Link>
              ))}
        </div>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Trò chuyện</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48" />)
            : chatting.map((stream) => (
                <Link key={stream.id} href={`/watch?room=${encodeURIComponent(stream.id)}`} className="block">
                  <StreamCard stream={stream} />
                </Link>
              ))}
        </div>
      </section>

      <section className="mb-2">
        <h2 className="text-lg font-semibold mb-2">Đang thịnh hành</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48" />)
            : trending.map((stream) => (
                <Link key={stream.id} href={`/watch?room=${encodeURIComponent(stream.id)}`} className="block">
                  <StreamCard stream={stream} />
                </Link>
              ))}
        </div>
      </section>
    </div>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import StreamCard from '@/components/StreamCard';
import { Stream } from '@/types';

export default function CategoryPage() {
  const { slug } = useParams() as { slug: string };
  const [loading, setLoading] = useState(true);
  const [streams, setStreams] = useState<Stream[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      const pools: Record<string, string[]> = {
        gaming: [
          'https://images.unsplash.com/photo-1542751371-653f8b61b8e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=640&h=360&q=80',
          'https://images.unsplash.com/photo-1511512578047-dfb367046420?ixlib=rb-4.0.3&auto=format&fit=crop&w=640&h=360&q=80',
          'https://images.unsplash.com/photo-1551033406-611cf9a28f76?ixlib=rb-4.0.3&auto=format&fit=crop&w=640&h=360&q=80',
        ],
        irl: [
          'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=640&h=360&q=80',
          'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?ixlib=rb-4.0.3&auto=format&fit=crop&w=640&h=360&q=80',
        ],
        music: [
          'https://images.unsplash.com/photo-1511671782779-c1f6941983b9?ixlib=rb-4.0.3&auto=format&fit=crop&w=640&h=360&q=80',
          'https://images.unsplash.com/photo-1507874457470-272b3c8d8ee2?ixlib=rb-4.0.3&auto=format&fit=crop&w=640&h=360&q=80',
        ],
      };
      const pool = pools[(slug || '').toLowerCase()] || pools.gaming;
      const mock: Stream[] = Array.from({ length: 9 }).map((_, i) => ({
        id: `cat-${slug}-${i+1}`,
        title: `${slug} Stream #${i+1}`,
        thumbnail: pool[i % pool.length],
        category: slug,
        viewers: Math.floor(50+Math.random()*500),
      }));
      setStreams(mock);
      setLoading(false);
    }, 400);
    return () => clearTimeout(t);
  }, [slug]);

  const header = useMemo(() => slug?.toUpperCase?.() || 'CATEGORY', [slug]);

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Danh mục: {header}</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-48" />)
        ) : (
          streams.map((stream) => (
            <Link key={stream.id} href={`/watch?room=${encodeURIComponent(stream.id)}`} className="block">
              <StreamCard stream={stream} />
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

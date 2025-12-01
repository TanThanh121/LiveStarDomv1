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
      const mock: Stream[] = Array.from({ length: 9 }).map((_, i) => ({
        id: `cat-${slug}-${i+1}`,
        title: `${slug} Stream #${i+1}`,
        thumbnail: `https://placehold.co/640x360?text=${encodeURIComponent(slug)}+${i+1}`,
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


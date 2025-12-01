'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

type VideoItem = { id: string; title: string; thumbnail: string; duration: string; views: number; category: string };

export default function VideosPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<VideoItem[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      const mock: VideoItem[] = Array.from({ length: 9 }).map((_, i) => ({
        id: `vod-${i+1}`,
        title: `Video #${i+1}`,
        thumbnail: `https://placehold.co/640x360?text=Video+${i+1}`,
        duration: `${10+i}:${(i*7)%60}`,
        views: Math.floor(1000+Math.random()*50000),
        category: i%2? 'irl':'gaming',
      }));
      setItems(mock);
      setLoading(false);
    }, 500);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Video</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-48" />)
        ) : (
          items.map((v) => (
            <Card key={v.id} className="transition-all hover:shadow-md hover:border-ring">
              <CardContent className="p-0">
                <div className="relative w-full h-32">
                  <Image src={v.thumbnail} alt={v.title} fill sizes="100%" className="object-cover" />
                  <span className="absolute bottom-2 right-2 text-xs px-2 py-0.5 rounded bg-black/70 text-white">{v.duration}</span>
                </div>
                <div className="p-3">
                  <div className="text-sm font-medium truncate">{v.title}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline">{v.category}</Badge>
                    <span className="text-xs text-muted-foreground">{v.views} views</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}


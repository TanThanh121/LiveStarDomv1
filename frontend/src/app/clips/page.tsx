'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

type ClipItem = { id: string; title: string; thumbnail: string; duration: string; plays: number; category: string };

export default function ClipsPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ClipItem[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      const gaming = [
        'https://images.unsplash.com/photo-1542751371-653f8b61b8e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80',
        'https://images.unsplash.com/photo-1511512578047-dfb367046420?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80',
        'https://images.unsplash.com/photo-1551033406-611cf9a28f76?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80',
      ];
      const irl = [
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80',
        'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80',
      ];
      const mock: ClipItem[] = Array.from({ length: 9 }).map((_, i) => {
        const category = i%2? 'irl':'gaming';
        const pool = category==='gaming'? gaming : irl;
        const thumbnail = pool[i % pool.length];
        return {
          id: `clip-${i+1}`,
          title: `Clip #${i+1}`,
          thumbnail,
          duration: `0:${10 + i}`,
          plays: Math.floor(1000+Math.random()*50000),
          category,
        };
      });
      setItems(mock);
      setLoading(false);
    }, 500);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Clips</h1>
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
                    <span className="text-xs text-muted-foreground">{v.plays} plays</span>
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

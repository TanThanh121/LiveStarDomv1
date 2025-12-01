'use client';

import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export default function EmbedPage() {
  const { room } = useParams() as { room: string };
  const src = useMemo(() => `/watch?room=${encodeURIComponent(room)}`, [room]);
  const snippet = useMemo(() => `<iframe src="${src}" width="800" height="450" frameborder="0" allow="autoplay; encrypted-media; picture-in-picture"></iframe>`, [src]);

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Embed</h1>
      <Card>
        <CardContent className="p-4 space-y-3">
          <div>
            <div className="text-sm mb-1">Snippet iframe</div>
            <Input value={snippet} readOnly />
          </div>
          <div className="rounded border p-2" style={{ aspectRatio: '16/9' }}>
            <iframe src={src} title="Preview" className="w-full h-full border-0" allow="autoplay; encrypted-media; picture-in-picture" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}


'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

type ScheduleItem = { day: string; time: string; title: string; channel: string; soon?: boolean };

export default function SchedulePage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ScheduleItem[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      const mockDays = ['T2','T3','T4','T5','T6','T7','CN'];
      const mock: ScheduleItem[] = mockDays.flatMap((d, i) => (
        Array.from({ length: 2 - (i % 2) }).map((_, k) => ({ day: d, time: `20:${k===0?'00':'30'}`, title: `Live #${i+1}${k+1}`, channel: `Kênh ${String.fromCharCode(65+i)}`, soon: i%3===0 }))
      ));
      setItems(mock);
      setLoading(false);
    }, 400);
    return () => clearTimeout(t);
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>();
    for (const it of items) {
      map.set(it.day, [...(map.get(it.day) || []), it]);
    }
    return map;
  }, [items]);

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Lịch phát toàn cục</h1>
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
          {[...grouped.keys()].map((d) => (
            <Card key={d}>
              <CardContent className="p-3 space-y-1">
                <div className="font-medium mb-1">{d}</div>
                {(grouped.get(d) || []).map((it, idx) => (
                  <div key={idx} className="px-2 py-1 rounded bg-muted flex items-center justify-between">
                    <span>{it.time} · {it.channel}</span>
                    {it.soon ? <Badge variant="outline">LIVE soon</Badge> : null}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}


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
      const demo: ScheduleItem[] = [
        { day: 'T2', time: '20:00', title: 'Valorant Rank Up', channel: 'AgentVN' },
        { day: 'T2', time: '21:30', title: 'Just Chatting', channel: 'ChillTalk', soon: true },
        { day: 'T3', time: '19:00', title: 'Liên Quân Leo Rank', channel: 'GamerVN' },
        { day: 'T3', time: '22:00', title: 'Piano Chill', channel: 'PianoVN' },
        { day: 'T4', time: '20:00', title: 'Tech Talk Weekly', channel: 'TechTalk' },
        { day: 'T5', time: '18:30', title: 'Minecraft Sinh Tồn', channel: 'BuilderVN' },
        { day: 'T6', time: '21:00', title: 'Acoustic Night', channel: 'AcousticVN' },
        { day: 'T7', time: '20:00', title: 'Esports Highlights', channel: 'AgentVN' },
        { day: 'CN', time: '19:30', title: 'Lofi Chill', channel: 'LofiVN' },
      ];
      setItems(demo);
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

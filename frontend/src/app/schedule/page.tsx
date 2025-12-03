'use client';

import { useEffect, useMemo, useState } from 'react';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

type ScheduleItem = { day: string; time: string; title: string; channel: string; soon?: boolean };

export default function SchedulePage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ScheduleItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const res = await api.get('/schedules/upcoming', { params: { limit: 50 } });
        const data = res.data?.data || res.data;
        const arr = (data?.schedules || data || []) as Array<{ title?: string; scheduledStartTime?: string; channel?: { name?: string } }>
        const mapDay = (dateStr: string) => {
          const d = new Date(dateStr);
          const wd = d.getDay();
          return ['CN','T2','T3','T4','T5','T6','T7'][wd];
        };
        const toTime = (dateStr: string) => {
          const d = new Date(dateStr);
          const hh = String(d.getHours()).padStart(2,'0');
          const mm = String(d.getMinutes()).padStart(2,'0');
          return `${hh}:${mm}`;
        };
        const now = Date.now();
        const list: ScheduleItem[] = arr.map((s) => ({
          day: s.scheduledStartTime ? mapDay(s.scheduledStartTime) : 'T2',
          time: s.scheduledStartTime ? toTime(s.scheduledStartTime) : '20:00',
          title: s.title || 'Live',
          channel: s.channel?.name || 'Kênh',
          soon: s.scheduledStartTime ? (new Date(s.scheduledStartTime).getTime() - now) < 2*60*60*1000 : false,
        }));
        if (!cancelled) setItems(list);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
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

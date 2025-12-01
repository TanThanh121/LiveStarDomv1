'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

type Noti = { id: string; type: 'live' | 'follow' | 'pin' | 'poll'; title: string; description: string; read?: boolean; date: string };

export default function NotificationsPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Noti[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      setItems([
        { id: 'n1', type: 'live', title: 'Kênh A đang LIVE', description: 'Kênh A vừa bắt đầu phát', date: 'Hôm nay', read: false },
        { id: 'n2', type: 'follow', title: 'Bạn có người theo dõi mới', description: 'Kênh B vừa theo dõi bạn', date: 'Hôm qua', read: true },
        { id: 'n3', type: 'pin', title: 'Tin nhắn ghim', description: 'Tin nhắn của mod đã được ghim', date: 'Hôm qua', read: true },
      ]);
      setLoading(false);
    }, 400);
    return () => clearTimeout(t);
  }, []);

  const markAll = () => setItems((arr) => arr.map((n) => ({ ...n, read: true })));

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h1 className="text-xl font-semibold">Thông báo</h1>
        <Button type="button" variant="outline" onClick={markAll}>Đánh dấu đã đọc</Button>
      </div>
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((n) => (
            <Card key={n.id} className={`transition-all hover:shadow-sm hover:border-ring ${n.read ? 'opacity-70' : ''}`}>
              <CardContent className="p-3">
                <div className="text-sm font-medium">{n.title}</div>
                <div className="text-xs text-muted-foreground">{n.description}</div>
                <div className="text-[11px] text-muted-foreground mt-1">{n.date}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}


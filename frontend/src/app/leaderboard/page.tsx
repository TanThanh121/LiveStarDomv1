'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';

type BoardItem = {
  id: string;
  name: string;
  customURL: string;
  avatar?: string;
  followers: number;
  currentViewers: number;
  category: string;
  weeklyGain: number;
  monthlyGain: number;
};

export default function LeaderboardPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<BoardItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [timeframe, setTimeframe] = useState<'total' | 'week' | 'month'>('total');

  useEffect(() => {
    const t = setTimeout(() => {
      const mock: BoardItem[] = [
        { id: 'ch-1', name: 'GamerVN', customURL: 'gamervn', avatar: 'https://i.pravatar.cc/80?u=gamervn', followers: 1200, currentViewers: 820, category: 'gaming', weeklyGain: 120, monthlyGain: 320 },
        { id: 'ch-2', name: 'ChillTalk', customURL: 'chilltalk', avatar: 'https://i.pravatar.cc/80?u=chilltalk', followers: 980, currentViewers: 540, category: 'irl', weeklyGain: 80, monthlyGain: 210 },
        { id: 'ch-3', name: 'LofiVN', customURL: 'lofivn', avatar: 'https://i.pravatar.cc/80?u=lofivn', followers: 1500, currentViewers: 0, category: 'music', weeklyGain: 60, monthlyGain: 180 },
        { id: 'ch-4', name: 'AgentVN', customURL: 'agentvn', avatar: 'https://i.pravatar.cc/80?u=agentvn', followers: 1100, currentViewers: 690, category: 'gaming', weeklyGain: 95, monthlyGain: 240 },
        { id: 'ch-5', name: 'PianoVN', customURL: 'pianovn', avatar: 'https://i.pravatar.cc/80?u=pianovn', followers: 760, currentViewers: 0, category: 'music', weeklyGain: 40, monthlyGain: 120 },
        { id: 'ch-6', name: 'TechTalk', customURL: 'techtalk', avatar: 'https://i.pravatar.cc/80?u=techtalk', followers: 640, currentViewers: 310, category: 'irl', weeklyGain: 55, monthlyGain: 160 },
        { id: 'ch-7', name: 'AcousticVN', customURL: 'acousticvn', avatar: 'https://i.pravatar.cc/80?u=acousticvn', followers: 720, currentViewers: 275, category: 'music', weeklyGain: 30, monthlyGain: 90 },
        { id: 'ch-8', name: 'BuilderVN', customURL: 'buildervn', avatar: 'https://i.pravatar.cc/80?u=buildervn', followers: 840, currentViewers: 510, category: 'gaming', weeklyGain: 70, monthlyGain: 200 },
        { id: 'ch-9', name: 'StreamLife', customURL: 'streamlife', avatar: 'https://i.pravatar.cc/80?u=streamlife', followers: 650, currentViewers: 360, category: 'irl', weeklyGain: 45, monthlyGain: 130 },
      ];
      setItems(mock);
      setLoading(false);
    }, 400);
    return () => clearTimeout(t);
  }, []);

  const cats = useMemo(() => ['all', ...Array.from(new Set(items.map(i => i.category)))], [items]);
  const base = useMemo(() => selectedCategory === 'all' ? items : items.filter(i => i.category === selectedCategory), [items, selectedCategory]);
  const topFollowers = useMemo(() => {
    const arr = base.slice();
    if (timeframe === 'week') arr.sort((a, b) => b.weeklyGain - a.weeklyGain);
    else if (timeframe === 'month') arr.sort((a, b) => b.monthlyGain - a.monthlyGain);
    else arr.sort((a, b) => b.followers - a.followers);
    return arr.slice(0, 10);
  }, [base, timeframe]);
  const topViewers = useMemo(() => base.slice().sort((a, b) => b.currentViewers - a.currentViewers).slice(0, 10), [base]);

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Bảng xếp hạng</h1>
      {!loading && (
        <div className="mb-3 grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2">
          <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="h-9 rounded-md border bg-background px-3 text-sm">
            {cats.map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}
          </select>
          <select value={timeframe} onChange={(e) => setTimeframe(e.target.value as 'total' | 'week' | 'month')} className="h-9 rounded-md border bg-background px-3 text-sm">
            <option value="total">Tổng</option>
            <option value="week">Tuần</option>
            <option value="month">Tháng</option>
          </select>
          <Badge variant="secondary">{selectedCategory === 'all' ? 'Tất cả danh mục' : selectedCategory}</Badge>
        </div>
      )}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-semibold">Top theo dõi</h2>
              <Badge variant="outline">{topFollowers.length}</Badge>
            </div>
            <div className="space-y-2">
              {topFollowers.map((c, idx) => (
                <Card key={c.id} className="transition-all hover:shadow-sm hover:border-ring">
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="w-6 text-center font-semibold">{idx + 1}</div>
                    <Avatar className="size-8">
                      {c.avatar ? <AvatarImage src={c.avatar} alt={c.name} /> : null}
                      <AvatarFallback>{(c.name || 'U').slice(0,1).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 truncate">
                      <div className="text-sm font-medium truncate">{c.name}</div>
                      <div className="text-xs text-muted-foreground truncate">@{c.customURL}</div>
                    </div>
                    <Badge className="ml-auto">{c.followers} theo dõi</Badge>
                    <Badge variant="outline">{c.category}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-semibold">Top đang xem</h2>
              <Badge variant="outline">{topViewers.length}</Badge>
            </div>
            <div className="space-y-2">
              {topViewers.map((c, idx) => (
                <Card key={c.id} className="transition-all hover:shadow-sm hover:border-ring">
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="w-6 text-center font-semibold">{idx + 1}</div>
                    <Avatar className="size-8">
                      {c.avatar ? <AvatarImage src={c.avatar} alt={c.name} /> : null}
                      <AvatarFallback>{(c.name || 'U').slice(0,1).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 truncate">
                      <div className="text-sm font-medium truncate">{c.name}</div>
                      <div className="text-xs text-muted-foreground truncate">@{c.customURL}</div>
                    </div>
                    <Badge className="ml-auto">{c.currentViewers} đang xem</Badge>
                    <Badge variant="outline">{c.category}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

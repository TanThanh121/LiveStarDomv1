"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";

type BoardItem = {
  id: string;
  name: string;
  customURL: string;
  avatar?: string;
  followers: number;
  currentViewers: number;
  totalViews?: number;
  category: string;
  weeklyGain: number;
  monthlyGain: number;
};

export default function LeaderboardPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<BoardItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [timeframe, setTimeframe] = useState<"total" | "week" | "month">(
    "total"
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const [byFollowers, byViews] = await Promise.all([
          api.get("/leaderboard", {
            params: {
              category: selectedCategory,
              sort: "followers",
              limit: 50,
            },
          }),
          api.get("/leaderboard", {
            params: { category: selectedCategory, sort: "views", limit: 50 },
          }),
        ]);
        const a = (byFollowers.data?.data ??
          byFollowers.data ??
          []) as BoardItem[];
        const b = (byViews.data?.data ?? byViews.data ?? []) as BoardItem[];
        // Gộp danh sách, ưu tiên trường lớn hơn từ viewers nếu có
        const map = new Map<string, BoardItem>();
        for (const it of a) map.set(it.id, it);
        for (const it of b) {
          const prev = map.get(it.id);
          map.set(it.id, { ...(prev || it), totalViews: it.totalViews });
        }
        const list = Array.from(map.values());
        if (!cancelled) setItems(list);
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedCategory]);

  const cats = useMemo(
    () => ["all", ...Array.from(new Set(items.map((i) => i.category)))],
    [items]
  );
  const base = useMemo(
    () =>
      selectedCategory === "all"
        ? items
        : items.filter((i) => i.category === selectedCategory),
    [items, selectedCategory]
  );
  const topFollowers = useMemo(() => {
    const arr = base.slice();
    arr.sort((a, b) => b.followers - a.followers);
    return arr.slice(0, 10);
  }, [base]);
  const topViewers = useMemo(
    () =>
      base
        .slice()
        .sort((a, b) => b.currentViewers - a.currentViewers)
        .slice(0, 10),
    [base]
  );
  const topViews = useMemo(
    () =>
      base
        .slice()
        .sort((a, b) => (b.totalViews || 0) - (a.totalViews || 0))
        .slice(0, 10),
    [base]
  );

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Bảng xếp hạng</h1>
      {!loading && (
        <div className="mb-3 grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="h-9 rounded-md border bg-background px-3 text-sm"
          >
            {cats.map((c) => (
              <option key={c} value={c}>
                {c.toUpperCase()}
              </option>
            ))}
          </select>
          <select
            value={timeframe}
            onChange={(e) =>
              setTimeframe(e.target.value as "total" | "week" | "month")
            }
            className="h-9 rounded-md border bg-background px-3 text-sm"
            disabled
          >
            <option value="total">Tổng</option>
            <option value="week">Tuần</option>
            <option value="month">Tháng</option>
          </select>
          <Badge variant="secondary">
            {selectedCategory === "all" ? "Tất cả danh mục" : selectedCategory}
          </Badge>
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
                <Card
                  key={c.id}
                  className={`transition-all hover:shadow-sm hover:border-ring ${
                    idx === 0
                      ? "border-yellow-400 bg-yellow-50 dark:bg-yellow-950/20"
                      : idx === 1
                      ? "border-gray-300 bg-gray-50 dark:bg-gray-900/10"
                      : idx === 2
                      ? "border-orange-400 bg-orange-50 dark:bg-orange-950/20"
                      : ""
                  }`}
                >
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="w-6 text-center font-semibold">
                      {idx + 1}
                    </div>
                    <Avatar className="size-8">
                      {c.avatar ? (
                        <AvatarImage src={c.avatar} alt={c.name} />
                      ) : null}
                      <AvatarFallback>
                        {(c.name || "U").slice(0, 1).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 truncate">
                      <div className="text-sm font-medium truncate">
                        {c.name}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        @{c.customURL}
                      </div>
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
              <h2 className="text-lg font-semibold">Top view</h2>
              <Badge variant="outline">{topViews.length}</Badge>
            </div>
            <div className="space-y-2">
              {topViews.map((c, idx) => (
                <Card
                  key={c.id}
                  className={`transition-all hover:shadow-sm hover:border-ring ${
                    idx === 0
                      ? "border-yellow-400 bg-yellow-50 dark:bg-yellow-950/20"
                      : idx === 1
                      ? "border-gray-300 bg-gray-50 dark:bg-gray-900/10"
                      : idx === 2
                      ? "border-orange-400 bg-orange-50 dark:bg-orange-950/20"
                      : ""
                  }`}
                >
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="w-6 text-center font-semibold">
                      {idx + 1}
                    </div>
                    <Avatar className="size-8">
                      {c.avatar ? (
                        <AvatarImage src={c.avatar} alt={c.name} />
                      ) : null}
                      <AvatarFallback>
                        {(c.name || "U").slice(0, 1).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 truncate">
                      <div className="text-sm font-medium truncate">
                        {c.name}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        @{c.customURL}
                      </div>
                    </div>
                    <Badge className="ml-auto">
                      {(c.totalViews || 0).toLocaleString("vi-VN")} view
                    </Badge>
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

"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";
import { useSocket } from "@/hooks/useSocket";

type BackendNotification = {
  _id?: string;
  type?: string;
  title?: string;
  content?: string;
  read?: boolean;
  createdAt?: string | number;
  relatedResource?: { resourceType?: string; resourceId?: string };
};

export default function NotificationsPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<BackendNotification[]>([]);
  const { socket } = useSocket();

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/notifications", { params: { limit: 50 } });
        const list: BackendNotification[] = res.data?.data ?? res.data ?? [];
        setItems(Array.isArray(list) ? list : []);
      } catch {}
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    const onNotification = (n: BackendNotification) => {
      setItems((prev) => [{ ...n, _id: n._id || String(Date.now()) }, ...prev]);
    };
    socket.on("notification", onNotification);
    return () => {
      socket.off("notification", onNotification);
    };
  }, [socket]);

  const markAll = async () => {
    try {
      await api.put("/notifications/read-all");
      setItems((arr) => arr.map((n) => ({ ...n, read: true })));
    } catch {}
  };

  const fmtTime = (v?: string | number) => {
    try {
      const d = new Date(typeof v === "string" || typeof v === "number" ? v : Date.now());
      return d.toLocaleString();
    } catch {
      return "";
    }
  };

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h1 className="text-xl font-semibold">Thông báo</h1>
        <Button type="button" variant="outline" onClick={markAll}>
          Đánh dấu đã đọc
        </Button>
      </div>
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((n) => (
            <Card key={String(n._id)} className={`transition-all hover:shadow-sm hover:border-ring ${n.read ? "opacity-70" : ""}`}>
              <CardContent className="p-3">
                <div className="text-xs text-muted-foreground">{n.type}</div>
                <div className="text-sm font-medium">{n.title}</div>
                <div className="text-xs text-muted-foreground">{n.content}</div>
                <div className="text-[11px] text-muted-foreground mt-1">{fmtTime(n.createdAt)}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}


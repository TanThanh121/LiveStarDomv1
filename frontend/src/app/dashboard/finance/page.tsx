"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import api from "@/lib/api";
import { useUserStore } from "@/stores/userStore";

type ChannelLite = { _id: string; name?: string; customURL?: string };
type SubItem = {
  _id: string;
  user?: { username?: string; displayName?: string; avatar?: string };
  channel?: { _id?: string; name?: string; customURL?: string };
  planName?: string;
  amount?: number;
  start?: string;
  expires?: string;
};
type DonationItem = {
  _id: string;
  from?: { username?: string; displayName?: string; avatar?: string };
  toChannel?: { _id?: string; name?: string; customURL?: string };
  amount?: number;
  note?: string;
  anonymous?: boolean;
  createdAt?: string;
};

export default function FinancePage() {
  const me = useUserStore((s) => s.user);
  const [myChannel, setMyChannel] = useState<ChannelLite | null>(null);
  const [loading, setLoading] = useState(true);
  const [subsIJoined, setSubsIJoined] = useState<SubItem[]>([]);
  const [subsMyChannel, setSubsMyChannel] = useState<SubItem[]>([]);
  const [donationsIncoming, setDonationsIncoming] = useState<DonationItem[]>([]);
  const [donationsOutgoing, setDonationsOutgoing] = useState<DonationItem[]>([]);
  const isStreamer = useMemo(() => Boolean(me?.isStreamer), [me?.isStreamer]);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        try {
          const ch = await api.get("/channels/me");
          const c = ch.data?.data ?? ch.data;
          setMyChannel(c || null);
        } catch {
          setMyChannel(null);
        }
        try {
          const subsRes = await api.get("/wallet/subscriptions");
          const list = subsRes.data?.data ?? subsRes.data;
          setSubsIJoined(Array.isArray(list) ? list : []);
        } catch {
          setSubsIJoined([]);
        }
        try {
          const subsMe = await api.get("/wallet/subscribers");
          const list = subsMe.data?.data ?? subsMe.data;
          setSubsMyChannel(Array.isArray(list) ? list : []);
        } catch {
          setSubsMyChannel([]);
        }
        try {
          const inc = await api.get("/wallet/donations/incoming");
          const list = inc.data?.data ?? inc.data;
          setDonationsIncoming(Array.isArray(list) ? list : []);
        } catch {
          setDonationsIncoming([]);
        }
        try {
          const out = await api.get("/wallet/donations/outgoing");
          const list = out.data?.data ?? out.data;
          setDonationsOutgoing(Array.isArray(list) ? list : []);
        } catch {
          setDonationsOutgoing([]);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="p-4">
        <div className="text-sm">Đang tải...</div>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-5xl mx-auto">
      <div className="mb-4">
        <div className="text-xl font-semibold">Quản lý Donate & Subscriptions</div>
        {!myChannel ? (
          <div className="mt-2 p-3 rounded-md border bg-popover">
            <div className="text-sm">
              Bạn chưa có kênh. Hãy tạo kênh để có thể nhận subs và donate.
            </div>
            <div className="mt-2 flex gap-2">
              <Link href="/dashboard/go-live" className="px-3 py-2 rounded-md border text-sm">
                Tạo kênh / Go Live
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-2 flex items-center gap-2 text-sm">
            <Badge variant="default">Kênh của bạn</Badge>
            <Link href={`/channels/@${encodeURIComponent(String(myChannel.customURL || ""))}`}
              className="px-2 py-1 rounded-md border">
              @{String(myChannel.customURL || "")}
            </Link>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-3">
            <div className="text-sm font-medium mb-2">Mình đã subscribe ai</div>
            <div className="space-y-2">
              {subsIJoined.length === 0 ? (
                <div className="text-sm text-muted-foreground">Chưa có</div>
              ) : (
                subsIJoined.map((s) => (
                  <div key={s._id} className="flex items-center gap-2">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback>{String(s.channel?.name || "?").slice(0, 2)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="text-sm font-semibold">
                        <Link href={`/channels/@${encodeURIComponent(String(s.channel?.customURL || ""))}`}>@{String(s.channel?.customURL || "")}</Link>
                      </div>
                      <div className="text-xs text-muted-foreground">{s.planName} · {new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(s.amount || 0))}</div>
                    </div>
                    <div className="text-xs">
                      Hết hạn: {s.expires ? new Date(s.expires).toLocaleDateString("vi-VN") : "-"}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3">
            <div className="text-sm font-medium mb-2">Ai đã subscribe mình</div>
            <div className="space-y-2">
              {subsMyChannel.length === 0 ? (
                <div className="text-sm text-muted-foreground">Chưa có</div>
              ) : (
                subsMyChannel.map((s) => (
                  <div key={s._id} className="flex items-center gap-2">
                    <Avatar className="h-7 w-7">
                      <AvatarImage src={String(s.user?.avatar || "")} />
                      <AvatarFallback>{String(s.user?.displayName || s.user?.username || "?").slice(0, 2)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="text-sm font-semibold">{String(s.user?.displayName || s.user?.username || "Ẩn danh")}</div>
                      <div className="text-xs text-muted-foreground">{s.planName} · {new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(s.amount || 0))}</div>
                    </div>
                    <div className="text-xs">Từ: {s.start ? new Date(s.start).toLocaleDateString("vi-VN") : "-"}</div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3">
            <div className="text-sm font-medium mb-2">Ai đã donate cho mình</div>
            <div className="space-y-2">
              {donationsIncoming.length === 0 ? (
                <div className="text-sm text-muted-foreground">Chưa có</div>
              ) : (
                donationsIncoming.map((d) => (
                  <div key={d._id} className="flex items-center gap-2">
                    <Avatar className="h-7 w-7">
                      <AvatarImage src={String(d.from?.avatar || "")} />
                      <AvatarFallback>{String(d.from?.displayName || d.from?.username || "?").slice(0, 2)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="text-sm font-semibold">{String(d.from?.displayName || d.from?.username || (d.anonymous ? "Ẩn danh" : ""))}</div>
                      <div className="text-xs text-muted-foreground">{new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(d.amount || 0))}</div>
                      <div className="text-xs">{String(d.note || "")}</div>
                    </div>
                    <div className="text-xs">{d.createdAt ? new Date(d.createdAt).toLocaleString("vi-VN") : ""}</div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3">
            <div className="text-sm font-medium mb-2">Mình đã donate cho ai</div>
            <div className="space-y-2">
              {donationsOutgoing.length === 0 ? (
                <div className="text-sm text-muted-foreground">Chưa có</div>
              ) : (
                donationsOutgoing.map((d) => (
                  <div key={d._id} className="flex items-center gap-2">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback>{String(d.toChannel?.name || "?").slice(0, 2)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="text-sm font-semibold">
                        <Link href={`/channels/@${encodeURIComponent(String(d.toChannel?.customURL || ""))}`}>@{String(d.toChannel?.customURL || "")}</Link>
                      </div>
                      <div className="text-xs text-muted-foreground">{new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(d.amount || 0))}</div>
                      <div className="text-xs">{String(d.note || "")}</div>
                    </div>
                    <div className="text-xs">{d.createdAt ? new Date(d.createdAt).toLocaleString("vi-VN") : ""}</div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


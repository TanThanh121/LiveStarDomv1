"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Users, Eye } from "lucide-react";
import { toast } from "sonner";

type Channel = {
  _id: string;
  name: string;
  description?: string;
  banner?: string;
  category?: string;
  tags?: string[];
  followers: number;
  totalViews: number;
  customURL?: string;
  isVerified?: boolean;
  owner?: { username: string; displayName?: string; avatar?: string };
};

export default function ChannelPublicPage() {
  const { customURL: slug } = useParams() as { customURL: string };
  const [channel, setChannel] = useState<Channel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [curViewers, setCurViewers] = useState<number>(0);
  const [peakViewers, setPeakViewers] = useState<number>(0);
  type Tx = { id: string; type: "topup" | "donate" | "subscription"; amount: number; note?: string; date: number };
  type ActiveSub = { planId: string; planName: string; amount: number; start: number; expires: number; autoRenew: boolean };
  type SubsMap = Record<string, ActiveSub>;
  const plans = [
    { id: "basic", name: "Basic", amount: 30000, durationDays: 30 },
    { id: "standard", name: "Standard", amount: 70000, durationDays: 30 },
    { id: "premium", name: "Premium", amount: 150000, durationDays: 30 },
  ];
  const [balance, setBalance] = useState<number>(() => {
    try {
      return Number(typeof window !== "undefined" ? localStorage.getItem("app_wallet_balance") || "0" : "0");
    } catch {
      return 0;
    }
  });
  const [selected, setSelected] = useState<string>("standard");
  const [subs, setSubs] = useState<SubsMap>(() => {
    try {
      const s = typeof window !== "undefined" ? localStorage.getItem("app_channel_subs") : null;
      return s ? (JSON.parse(s) as SubsMap) : {};
    } catch {
      return {};
    }
  });
  const channelKey = (channel?.customURL || slug || "").trim();
  const active: ActiveSub | null = channelKey ? subs[channelKey] || null : null;
  const [voucher, setVoucher] = useState("");
  const [subOpen, setSubOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    const presets: Record<string, Channel> = {
      gamervn: {
        _id: "ch-1",
        name: "GamerVN",
        description: "Stream game mỗi tối",
        banner: "https://images.unsplash.com/photo-1542751371-653f8b61b8e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80",
        category: "gaming",
        tags: ["vi", "rank"],
        followers: 1200,
        totalViews: 52000,
        customURL: "gamervn",
        isVerified: true,
        owner: { username: "gamervn", displayName: "Gamer VN", avatar: "https://i.pravatar.cc/100?u=gamervn" },
      },
      chilltalk: {
        _id: "ch-2",
        name: "ChillTalk",
        description: "Tán gẫu mỗi đêm",
        banner: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80",
        category: "irl",
        tags: ["chat", "chill"],
        followers: 980,
        totalViews: 31000,
        customURL: "chilltalk",
        isVerified: false,
        owner: { username: "chilltalk", displayName: "Chill Talk", avatar: "https://i.pravatar.cc/100?u=chilltalk" },
      },
      lofivn: {
        _id: "ch-3",
        name: "LofiVN",
        description: "Nhạc lofi thư giãn",
        banner: "https://images.unsplash.com/photo-1511671782779-c97e7120e0b7?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80",
        category: "music",
        tags: ["lofi", "chill"],
        followers: 1500,
        totalViews: 45000,
        customURL: "lofivn",
        isVerified: false,
        owner: { username: "lofivn", displayName: "Lofi VN", avatar: "https://i.pravatar.cc/100?u=lofivn" },
      },
    };
    const key = String(slug || "").toLowerCase();
    const found = presets[key] || {
      _id: "ch-x",
      name: String(slug || "Kênh"),
      description: "Kênh demo",
      banner: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80",
      category: "other",
      tags: ["demo"],
      followers: Math.floor(200 + Math.random() * 800),
      totalViews: Math.floor(5000 + Math.random() * 50000),
      customURL: key,
      isVerified: false,
      owner: { username: key, displayName: key, avatar: `https://i.pravatar.cc/100?u=${encodeURIComponent(key)}` },
    } as Channel;
    setChannel(found);
    setCurViewers(Math.floor(50 + Math.random() * 400));
    setPeakViewers(Math.floor(200 + Math.random() * 800));
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    if (!channel) return;
    setCurViewers(Math.floor(50 + Math.random() * 400));
    setPeakViewers(Math.floor(200 + Math.random() * 800));
  }, [channel]);

  useEffect(() => {
    setIsFollowing(false);
  }, [channel]);

  const toggleFollow = async () => {
    if (!channel || saving) return;
    setSaving(true);
    try {
      if (isFollowing) {
        setIsFollowing(false);
        setChannel((prev) => (prev ? { ...prev, followers: Math.max((prev.followers||0) - 1, 0) } : prev));
      } else {
        setIsFollowing(true);
        setChannel((prev) => (prev ? { ...prev, followers: (prev.followers||0) + 1 } : prev));
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-6">
        <div className="animate-pulse space-y-4 max-w-5xl mx-auto">
          <div className="h-40 rounded-md bg-muted" />
          <div className="flex items-center gap-4">
            <div className="size-16 rounded-full bg-muted" />
            <div className="h-6 w-40 bg-muted rounded" />
          </div>
          <div className="h-24 bg-muted rounded" />
        </div>
      </div>
    );
  }

  if (error || !channel) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Card className="w-full max-w-xl">
          <CardContent className="p-6 space-y-3 text-center">
            <div className="text-xl">{error || "Không tìm thấy kênh"}</div>
            <Link
              href="/channels/create"
              className="text-primary hover:underline"
            >
              Tạo kênh mới
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-0">
      <div className="relative z-0 w-full h-48 sm:h-56 md:h-64 overflow-hidden">
        <Image
          src={(() => {
            const b = channel.banner;
            if (!b) return "/default-banner.png";
            if (
              b.startsWith("http://") ||
              b.startsWith("https://") ||
              b.startsWith("data:")
            )
              return b;
            return `/${b}`;
          })()}
          alt="Banner"
          fill
          className="object-cover"
        />
      </div>
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 md:px-8 mt-4">
        <div className="flex items-end gap-4">
          <Avatar className="size-36 -mt-12 border-2 border-background shadow-sm ring-2 ring-background">
            {(() => {
              const a = channel.owner?.avatar;
              const defaultSrc = `https://i.pravatar.cc/100?u=${encodeURIComponent(channel.owner?.username || channel.customURL || slug)}`;
              const src = (() => {
                if (!a) return defaultSrc;
                if (
                  a.startsWith("http://") ||
                  a.startsWith("https://") ||
                  a.startsWith("data:")
                )
                  return a;
                return `/${a}`;
              })();
              return <AvatarImage alt="" src={src} />;
            })()}
            <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-500 text-white">
              {channel.owner?.username?.[0]?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <div className="text-2xl font-semibold">{channel.name}</div>
              {channel.isVerified ? (
                <Badge className="bg-blue-600">Verified</Badge>
              ) : null}
            </div>
            <div className="inline-flex items-center text-sm font-medium rounded-md px-2 py-0.5 bg-black/40 backdrop-blur-sm text-white shadow-sm">@{channel.customURL}</div>
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="default" className="px-2 py-1 flex items-center gap-1">
                <Users className="size-3" />{channel.followers}
              </Badge>
              <Badge variant="secondary" className="px-2 py-1 flex items-center gap-1">
                <Eye className="size-3" />{channel.totalViews}
              </Badge>
              <Badge variant="outline" className="px-2 py-1">{curViewers} viewers (peak {peakViewers})</Badge>
            </div>
        <div className="mt-3 flex gap-2">
          <Link
            href={`/watch?room=${encodeURIComponent(channel._id || slug)}`}
            className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
          >
            Xem live
          </Link>
          <Link
            href="/dashboard/go-live"
            className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
          >
            Go Live
          </Link>
          <button
            type="button"
            className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
            onClick={() => setSubOpen(true)}
          >
            Subscribe
          </button>
          <button type="button" onClick={toggleFollow} disabled={saving} className="text-xs px-3 py-1 rounded-md border hover:bg-muted">
            {isFollowing ? "Bỏ theo dõi" : "Theo dõi"}
          </button>
              <Link
                href={`/channels/${encodeURIComponent(slug)}/followers`}
                className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
              >
                Followers
              </Link>
              <Link
                href={`/channels/${encodeURIComponent(slug)}/following`}
                className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
              >
                Following
              </Link>
            </div>
          </div>
        </div>
        <div className="mt-6">
          <div className="flex items-center gap-2 border-b px-1">
            <button type="button" className="h-9 px-3 rounded-t-md border-b-2 border-b-foreground">Giới thiệu</button>
            <button type="button" className="h-9 px-3 rounded-t-md text-muted-foreground hover:text-foreground">Video</button>
            <button type="button" className="h-9 px-3 rounded-t-md text-muted-foreground hover:text-foreground">Clips</button>
            <button type="button" className="h-9 px-3 rounded-t-md text-muted-foreground hover:text-foreground">Lịch phát</button>
          </div>
          <Card className="mt-2">
            <CardContent className="p-6 space-y-3">
              <div className="text-lg font-medium">Giới thiệu</div>
              <div className="text-sm text-muted-foreground">
                {channel.description || "Chưa có mô tả"}
              </div>
              <div className="flex flex-wrap gap-2">
                {channel.tags?.map((t) => (
                  <Badge key={t} variant="secondary">#{t}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card className="mt-4">
            <CardContent className="p-6 space-y-3">
              <div className="text-lg font-medium">Lịch phát (UI-only)</div>
              <div className="grid grid-cols-1 sm:grid-cols-7 gap-2 text-sm">
                {["T2","T3","T4","T5","T6","T7","CN"].map((d, i) => (
                  <div key={d} className="p-2 rounded border">
                    <div className="font-medium mb-2">{d}</div>
                    <div className="space-y-1">
                      {Array.from({ length: 2 - (i % 2) }).map((_, k) => (
                        <div key={k} className="px-2 py-1 rounded bg-muted flex items-center justify-between">
                          <span>20:{k === 0 ? "00" : "30"}</span>
                          <Badge variant="outline">LIVE soon</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        {subOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50" onClick={() => { setSubOpen(false); setConfirm(false); }} />
            <Card className="relative z-10 w-full max-w-lg">
              <CardContent className="p-6 space-y-3">
                <div className="text-lg font-medium">Đăng ký theo dõi kênh</div>
                <div className="text-sm">Kênh: <Badge variant="secondary">{`@${channel?.customURL || slug}`}</Badge></div>
                <div className="text-sm">Số dư: <span className="font-medium">{new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(balance)}</span></div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {plans.map((p) => (
                    <Button key={p.id} type="button" variant={selected === p.id ? "default" : "outline"} className="h-9" onClick={() => setSelected(p.id)}>
                      {p.name} · {new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(p.amount)} · {p.durationDays} ngày
                    </Button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Input value={voucher} onChange={(e) => setVoucher(e.target.value)} placeholder="Mã giảm giá (ví dụ: GIAM10)" />
                  <Badge variant="secondary">Tùy chọn</Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => {
                      const plan = plans.find((p) => p.id === selected);
                      if (!plan) return;
                      let amt = plan.amount;
                      if (voucher.trim().toUpperCase() === "GIAM10") amt = Math.round(amt * 0.9);
                      if (amt <= 0) { toast.error("Số tiền không hợp lệ"); return; }
                      if (balance < amt) { toast.error("Số dư không đủ"); return; }
                      setConfirm(true);
                    }}
                  >
                    Xác nhận đăng ký
                  </Button>
                  <Button type="button" variant="outline" onClick={() => { setSubOpen(false); setConfirm(false); }}>Đóng</Button>
                </div>
                {confirm ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Bạn có chắc chắn?</span>
                    <Button
                      type="button"
                      onClick={() => {
                        const plan = plans.find((p) => p.id === selected);
                        if (!plan || !channelKey) return;
                        let amt = plan.amount;
                        if (voucher.trim().toUpperCase() === "GIAM10") amt = Math.round(amt * 0.9);
                        const b = balance - amt;
                        const now = new Date().getTime();
                        const expires = now + plan.durationDays * 24 * 60 * 60 * 1000;
                        const sub: ActiveSub = { planId: plan.id, planName: plan.name, amount: amt, start: now, expires, autoRenew: false };
                        try {
                          const h = JSON.parse(localStorage.getItem("app_wallet_tx") || "[]") as Tx[];
                          const tx: Tx = { id: crypto.randomUUID(), type: "subscription", amount: amt, note: `Plan: ${plan.name} · Channel: ${channelKey}`, date: now };
                          const nx = [tx, ...h].slice(0, 50);
                          localStorage.setItem("app_wallet_tx", JSON.stringify(nx));
                          localStorage.setItem("app_wallet_balance", String(b));
                          const ns: SubsMap = { ...subs, [channelKey]: sub };
                          localStorage.setItem("app_channel_subs", JSON.stringify(ns));
                        } catch {}
                        setBalance(b);
                        setSubs((prev) => ({ ...prev, [channelKey]: sub }));
                        setConfirm(false);
                        setSubOpen(false);
                        toast.success("Đã đăng ký gói " + plan.name + " cho @" + channelKey + " với " + new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amt));
                      }}
                    >
                      Đồng ý
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setConfirm(false)}>Hủy</Button>
                  </div>
                ) : null}
                {active ? (
                  <div className="mt-2 text-xs text-muted-foreground">Gói hiện tại: {active.planName} · Hết hạn {new Date(active.expires).toLocaleString("vi-VN")}</div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </div>
  );
}

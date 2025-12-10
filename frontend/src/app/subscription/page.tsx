"use client";

import { Suspense, useMemo, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { toast } from "sonner";
import api from "@/lib/api";

type Tx = {
  id: string;
  type: "topup" | "donate" | "subscription";
  amount: number;
  note?: string;
  date: number;
};
type ActiveSub = {
  planId: string;
  planName: string;
  amount: number;
  start: number;
  expires: number;
  autoRenew: boolean;
};
type SubsMap = Record<string, ActiveSub>;

const fmt = (n: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    n
  );

function SubscriptionContent() {
  const search = useSearchParams();
  const channel = (search.get("channel") || "").trim();
  const plans = useMemo(
    () => [
      { id: "basic", name: "Basic", amount: 30000, durationDays: 30 },
      { id: "standard", name: "Standard", amount: 70000, durationDays: 30 },
      { id: "premium", name: "Premium", amount: 150000, durationDays: 30 },
    ],
    []
  );
  const [balance, setBalance] = useState<number>(0);
  const [selected, setSelected] = useState<string>("standard");
  const [subs, setSubs] = useState<SubsMap>(() => {
    try {
      const s =
        typeof window !== "undefined"
          ? localStorage.getItem("app_channel_subs")
          : null;
      return s ? (JSON.parse(s) as SubsMap) : {};
    } catch {
      return {};
    }
  });
  const [voucher, setVoucher] = useState("");
  const active: ActiveSub | null = channel ? subs[channel] || null : null;
  const [confirm, setConfirm] = useState(false);
  const [channelId, setChannelId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const w = await api.get("/wallet/me");
        const data = w.data?.data ?? w.data;
        const b = Number(data?.balance ?? 0);
        setBalance(isNaN(b) ? 0 : b);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (!channel) return;
        const chRes = await api.get(`/channels/@${channel}`);
        const ch = chRes.data?.data ?? chRes.data;
        const chId = ch?._id || ch?.id || null;
        setChannelId(chId);
      } catch {}
    })();
  }, [channel]);

  const subscribe = () => {
    if (!channel) {
      toast.error("Chưa chọn kênh");
      return;
    }
    const plan = plans.find((p) => p.id === selected);
    if (!plan) return;
    let amt = plan.amount;
    if (voucher.trim().toUpperCase() === "GIAM10") amt = Math.round(amt * 0.9);
    if (amt <= 0) {
      toast.error("Số tiền không hợp lệ");
      return;
    }
    if (balance < amt) {
      toast.error("Số dư không đủ");
      return;
    }
    setConfirm(true);
  };

  const commitSubscribe = async () => {
    try {
      if (!channel) return;
      const plan = plans.find((p) => p.id === selected);
      if (!plan) return;
      if (!channelId) {
        toast.error("Không xác định được kênh");
        return;
      }
      let amt = plan.amount;
      if (voucher.trim().toUpperCase() === "GIAM10")
        amt = Math.round(amt * 0.9);
      const payload = {
        channelId,
        planId: plan.id,
        planName: plan.name,
        amount: amt,
        durationDays: plan.durationDays,
      };
      const res = await api.post("/wallet/subscribe", payload);
      const data = res.data?.data ?? res.data;
      const b = Number(data?.balance ?? balance);
      setBalance(isNaN(b) ? balance : b);
      const sub = data?.subscription as {
        planId?: string;
        planName?: string;
        amount?: number;
        start?: string | number;
        expires?: string | number;
        autoRenew?: boolean;
      };
      if (sub) {
        const s: ActiveSub = {
          planId: String(sub.planId || plan.id),
          planName: String(sub.planName || plan.name),
          amount: Number(sub.amount || amt),
          start:
            typeof sub.start === "number"
              ? sub.start
              : new Date(sub.start || Date.now()).getTime(),
          expires:
            typeof sub.expires === "number"
              ? sub.expires
              : new Date(sub.expires || Date.now()).getTime(),
          autoRenew: Boolean(sub.autoRenew),
        };
        setSubs((prev) => ({ ...prev, [channel]: s }));
      }
      setConfirm(false);
      toast.success(
        "Đã đăng ký gói " + plan.name + " cho @" + channel + " với " + fmt(amt)
      );
    } catch (err) {
      const resp = (err as { response?: { data?: { message?: string } } })
        .response?.data;
      toast.error(resp?.message || "Đăng ký thất bại");
    }
  };

  const cancel = () => {
    if (!channel) return;
    try {
      const { [channel]: removed, ...rest } = subs;
      void removed;
      localStorage.setItem("app_channel_subs", JSON.stringify(rest));
      setSubs(rest);
    } catch {}
    toast.success("Đã hủy đăng ký kênh @" + channel);
  };

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Subscription theo kênh</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Chọn gói</CardTitle>
            <CardDescription>
              Trừ tiền từ ví, không qua ngân hàng
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-2 text-sm">
              Kênh: <Badge variant="secondary">@{channel || "chưa chọn"}</Badge>
            </div>
            <div className="mb-2 text-sm">
              Số dư: <span className="font-medium">{fmt(balance)}</span>{" "}
              <Link href="/wallet" className="ml-2 underline">
                Nạp thêm
              </Link>
            </div>
            <div className="mb-3 flex flex-wrap gap-2">
              {plans.map((p) => (
                <Button
                  key={p.id}
                  type="button"
                  variant={selected === p.id ? "default" : "outline"}
                  className="h-9"
                  onClick={() => setSelected(p.id)}
                >
                  {p.name} · {fmt(p.amount)} · {p.durationDays} ngày
                </Button>
              ))}
            </div>
            <div className="mb-3 flex items-center gap-2">
              <Input
                value={voucher}
                onChange={(e) => setVoucher(e.target.value)}
                placeholder="Mã giảm giá (ví dụ: GIAM10)"
              />
              <Badge variant="secondary">Tùy chọn</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" onClick={subscribe}>
                Xác nhận đăng ký
              </Button>
              {confirm ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Bạn có chắc chắn?
                  </span>
                  <Button type="button" onClick={commitSubscribe}>
                    Đồng ý
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setConfirm(false)}
                  >
                    Hủy
                  </Button>
                </div>
              ) : null}
              <Link
                href={
                  channel
                    ? `/watch?room=${encodeURIComponent(channel)}`
                    : "/watch"
                }
                className="text-sm px-3 py-2 rounded border hover:bg-muted"
              >
                Xem live
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trạng thái</CardTitle>
            <CardDescription>Gói hiện tại</CardDescription>
          </CardHeader>
          <CardContent>
            {!active ? (
              <div className="text-sm text-muted-foreground">
                Chưa có đăng ký
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded border px-3 py-2">
                  <div>
                    <div className="font-medium text-sm">{active.planName}</div>
                    <div className="text-xs text-muted-foreground">
                      Hết hạn:{" "}
                      {new Date(active.expires).toLocaleString("vi-VN")}
                    </div>
                  </div>
                  <Badge variant="default">{fmt(active.amount)}</Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" onClick={cancel}>
                    Hủy đăng ký
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function SubscriptionPage() {
  return (
    <Suspense
      fallback={
        <div className="p-4">
          <div className="h-48" />
        </div>
      }
    >
      <SubscriptionContent />
    </Suspense>
  );
}

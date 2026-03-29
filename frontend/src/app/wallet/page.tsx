'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import api from '@/lib/api';

type Tx = { id: string; type: 'topup' | 'donate' | 'subscription'; amount: number; note?: string; date: number };

const fmt = (n: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);

export default function WalletPage() {
  const [balance, setBalance] = useState<number>(0);
  const [history, setHistory] = useState<Tx[]>([]);
  const [custom, setCustom] = useState('');
  const presets = useMemo(() => [50000, 100000, 200000, 500000, 1000000], []);

  

  const topup = (_amount: number, _note?: string) => {
    toast.error('Chưa hỗ trợ nạp ví');
  };

  useEffect(() => {
    (async () => {
      try {
        const w = await api.get('/wallet/me');
        const data = w.data?.data ?? w.data;
        const b = Number(data?.balance ?? 0);
        setBalance(isNaN(b) ? 0 : b);
      } catch {}
    })();
  }, []);

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Ví</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Số dư</CardTitle>
            <CardDescription>Quản lý tiền trong ứng dụng</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold mb-3">{fmt(balance)}</div>
            <div className="mb-3 flex flex-wrap gap-2">
              {presets.map((v) => (
                <Button key={v} type="button" variant="outline" className="h-9" onClick={() => topup(v)} disabled>
                  Nạp {fmt(v)}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Nhập số tiền" disabled />
              <Button type="button" onClick={() => toast.error('Chưa hỗ trợ nạp ví')} disabled>Nạp</Button>
            </div>
            <div className="mt-3 text-sm text-muted-foreground">Sử dụng số dư cho Donate và Subscription; nạp ví sẽ bổ sung sau.</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lịch sử</CardTitle>
            <CardDescription>Gần đây</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {history.length === 0 ? (
                <div className="text-sm text-muted-foreground">Chưa có giao dịch</div>
              ) : (
                history.map((t) => (
                  <div key={t.id} className="flex items-center justify-between rounded border px-3 py-2">
                    <div className="text-sm">{t.type === 'topup' ? 'Nạp' : t.type === 'donate' ? 'Donate' : 'Subscription'}</div>
                    <div className="flex items-center gap-2">
                      <Badge variant={t.type === 'topup' ? 'default' : 'secondary'}>{fmt(t.amount)}</Badge>
                      <div className="text-xs text-muted-foreground">{new Date(t.date).toLocaleString('vi-VN')}</div>
                    </div>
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

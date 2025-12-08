'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

type Tx = { id: string; type: 'topup' | 'donate' | 'subscription'; amount: number; note?: string; date: number };

const fmt = (n: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);

export default function WalletPage() {
  const [balance, setBalance] = useState<number>(() => {
    try {
      return Number(typeof window !== 'undefined' ? localStorage.getItem('app_wallet_balance') || '0' : '0');
    } catch {
      return 0;
    }
  });
  const [history, setHistory] = useState<Tx[]>(() => {
    try {
      return JSON.parse(typeof window !== 'undefined' ? localStorage.getItem('app_wallet_tx') || '[]' : '[]') as Tx[];
    } catch {
      return [];
    }
  });
  const [custom, setCustom] = useState('');
  const presets = useMemo(() => [50000, 100000, 200000, 500000, 1000000], []);

  

  const topup = (amount: number, note?: string) => {
    const b = balance + amount;
    const tx: Tx = { id: crypto.randomUUID(), type: 'topup', amount, note, date: new Date().getTime() };
    const h = [tx, ...history].slice(0, 50);
    setBalance(b);
    setHistory(h);
    try {
      localStorage.setItem('app_wallet_balance', String(b));
      localStorage.setItem('app_wallet_tx', JSON.stringify(h));
    } catch {}
    toast.success('Đã nạp ' + fmt(amount));
  };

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
                <Button key={v} type="button" variant="outline" className="h-9" onClick={() => topup(v)}>
                  Nạp {fmt(v)}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Nhập số tiền" />
              <Button type="button" onClick={() => { const n = Number(custom || '0'); if (n > 0) topup(n); else toast.error('Số tiền không hợp lệ'); }}>Nạp</Button>
            </div>
            <div className="mt-3 text-sm text-muted-foreground">Sử dụng số dư cho Donate và Subscription, không qua ngân hàng.</div>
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

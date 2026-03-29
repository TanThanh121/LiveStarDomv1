'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { toast } from 'sonner';

type Tx = { id: string; type: 'topup' | 'donate' | 'subscription'; amount: number; note?: string; date: number };

const fmt = (n: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);

function DonateContent() {
  const search = useSearchParams();
  const to = search.get('to') || 'demo-channel';
  const [balance, setBalance] = useState<number>(() => {
    try {
      return Number(typeof window !== 'undefined' ? localStorage.getItem('app_wallet_balance') || '0' : '0');
    } catch {
      return 0;
    }
  });
  const [amount, setAmount] = useState<number>(20000);
  const [note, setNote] = useState('');
  const [anon, setAnon] = useState(false);
  const presets = useMemo(() => [10000, 20000, 50000, 100000, 200000], []);
  const [confirm, setConfirm] = useState(false);

  const prepare = () => {
    if (amount <= 0) { toast.error('Số tiền không hợp lệ'); return; }
    if (balance < amount) { toast.error('Số dư không đủ'); return; }
    setConfirm(true);
  };

  const commitDonate = () => {
    const b = balance - amount;
    const tx: Tx = { id: crypto.randomUUID(), type: 'donate', amount, note: `To: ${to}${anon ? ' (ẩn danh)' : ''}${note ? ' - ' + note : ''}`, date: new Date().getTime() };
    try {
      const h = JSON.parse(localStorage.getItem('app_wallet_tx') || '[]') as Tx[];
      const nx = [tx, ...h].slice(0, 50);
      localStorage.setItem('app_wallet_tx', JSON.stringify(nx));
      localStorage.setItem('app_wallet_balance', String(b));
    } catch {}
    setBalance(b);
    setConfirm(false);
    toast.success('Đã donate ' + fmt(amount));
  };

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Donate</h1>
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Gửi ủng hộ</CardTitle>
          <CardDescription>Trừ tiền từ ví của bạn</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-2 text-sm">Kênh: <Badge variant="secondary">@{to}</Badge></div>
          <div className="mb-3 text-sm">Số dư: <span className="font-medium">{fmt(balance)}</span> <Link href="/wallet" className="ml-2 underline">Nạp thêm</Link></div>
          <div className="mb-3 flex flex-wrap gap-2">
            {presets.map((v) => (
              <Button key={v} type="button" variant={amount === v ? 'default' : 'outline'} className="h-9" onClick={() => setAmount(v)}>
                {fmt(v)}
              </Button>
            ))}
          </div>
          <div className="mb-3 flex items-center gap-2">
            <Input value={String(amount)} onChange={(e) => setAmount(Number(e.target.value || '0'))} placeholder="Số tiền" />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={anon} onChange={() => setAnon((v) => !v)} /> Ẩn danh
            </label>
          </div>
          <div className="mb-3">
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Lời nhắn" />
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" onClick={prepare}>Xác nhận donate</Button>
            {confirm ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Bạn có chắc chắn?</span>
                <Button type="button" onClick={commitDonate}>Đồng ý</Button>
                <Button type="button" variant="outline" onClick={() => setConfirm(false)}>Hủy</Button>
              </div>
            ) : null}
            <Link href={`/watch?room=${encodeURIComponent(to)}`} className="text-sm px-3 py-2 rounded border hover:bg-muted">Quay lại xem stream</Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function DonatePage() {
  return (
    <Suspense fallback={<div className="p-4"><div className="h-48" /></div>}>
      <DonateContent />
    </Suspense>
  );
}

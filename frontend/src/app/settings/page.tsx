'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function SettingsPage() {
  const [tab, setTab] = useState<'profile'|'security'|'privacy'|'stream'>('profile');

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Cài đặt</h1>
      <div className="flex items-center gap-2 border-b">
        {(['profile','security','privacy','stream'] as const).map((t) => (
          <button key={t} type="button" className={`h-9 px-3 rounded-t-md ${tab===t? 'border-b-2 border-b-foreground' : 'text-muted-foreground hover:text-foreground'}`} onClick={() => setTab(t)}>
            {t === 'profile' ? 'Hồ sơ' : t === 'security' ? 'Bảo mật' : t === 'privacy' ? 'Quyền riêng tư' : 'Streaming'}
          </button>
        ))}
      </div>
      <Card className="mt-2">
        <CardContent className="p-6 space-y-4">
          {tab === 'profile' && (
            <div className="space-y-3">
              <div>
                <div className="text-sm mb-1">Tên hiển thị</div>
                <Input placeholder="Tên hiển thị" />
              </div>
              <div>
                <div className="text-sm mb-1">Mô tả</div>
                <Input placeholder="Giới thiệu ngắn" />
              </div>
              <Button type="button">Lưu</Button>
            </div>
          )}
          {tab === 'security' && (
            <div className="space-y-3">
              <div>
                <div className="text-sm mb-1">Mật khẩu hiện tại</div>
                <Input type="password" placeholder="********" />
              </div>
              <div>
                <div className="text-sm mb-1">Mật khẩu mới</div>
                <Input type="password" placeholder="********" />
              </div>
              <Button type="button">Đổi mật khẩu</Button>
            </div>
          )}
          {tab === 'privacy' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <input type="checkbox" id="hide-followers" />
                <label htmlFor="hide-followers" className="text-sm">Ẩn số người theo dõi</label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="hide-viewers" />
                <label htmlFor="hide-viewers" className="text-sm">Ẩn người xem trực tiếp</label>
              </div>
              <Button type="button">Lưu</Button>
            </div>
          )}
          {tab === 'stream' && (
            <div className="space-y-3">
              <div>
                <div className="text-sm mb-1">Tiêu đề mặc định</div>
                <Input placeholder="Tiêu đề stream" />
              </div>
              <div>
                <div className="text-sm mb-1">Danh mục mặc định</div>
                <Input placeholder="gaming, irl, ..." />
              </div>
              <Button type="button">Lưu</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}


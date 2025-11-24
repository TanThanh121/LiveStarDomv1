'use client';

import { useUiStore } from '@/stores/uiStore';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function Header() {
  const { theme, setTheme } = useUiStore();

  return (
    <header className="p-4 border-b flex justify-between items-center">
      <Link href="/">Livestardom</Link>
      <Button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
        {theme === 'light' ? 'Dark' : 'Light'}
      </Button>
    </header>
  );
}
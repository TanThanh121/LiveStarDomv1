'use client';

import { useEffect } from 'react';
import { useUiStore } from '@/stores/uiStore';

// Component này set theme class lên html element qua useEffect, vì layout là Server Component
export default function ThemeSetter() {
  const theme = useUiStore((state) => state.theme);

  useEffect(() => {
    document.documentElement.className = theme;
  }, [theme]);

  return null; // Không render gì, chỉ chạy effect
}
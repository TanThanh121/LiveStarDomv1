'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';

const PRESETS = [
  { slug: 'gaming', name: 'Gaming', banner: 'https://placehold.co/1200x400?text=Gaming' },
  { slug: 'irl', name: 'Trò chuyện', banner: 'https://placehold.co/1200x400?text=Just+Chatting' },
  { slug: 'music', name: 'Music', banner: 'https://placehold.co/1200x400?text=Music' },
  { slug: 'creative', name: 'Creative', banner: 'https://placehold.co/1200x400?text=Creative' },
  { slug: 'esports', name: 'Esports', banner: 'https://placehold.co/1200x400?text=Esports' },
  { slug: 'other', name: 'Khác', banner: 'https://placehold.co/1200x400?text=Others' },
];

export default function CategoriesIndexPage() {
  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Danh mục</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {PRESETS.map((c) => (
          <Link key={c.slug} href={`/categories/${c.slug}`} className="block">
            <Card className="transition-all hover:shadow-md hover:border-ring">
              <CardContent className="p-0">
                <div className="relative w-full h-28 overflow-hidden rounded-t-md">
                  <Image src={c.banner} alt={c.name} fill sizes="100%" className="object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                  <div className="absolute bottom-2 left-2 text-white font-medium">{c.name}</div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}


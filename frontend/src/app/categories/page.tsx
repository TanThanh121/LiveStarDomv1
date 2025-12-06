'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';

const PRESETS = [
  { slug: 'gaming', name: 'Gaming', banner: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=700&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&auto=format&fit=crop&w=1200&h=400&q=80' },
  { slug: 'irl', name: 'Trò chuyện', banner: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80' },
  { slug: 'music', name: 'Music', banner: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=700&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&auto=format&fit=crop&w=1200&h=400&q=80' },
  { slug: 'creative', name: 'Creative', banner: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80' },
  { slug: 'esports', name: 'Esports', banner: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80' },
  { slug: 'other', name: 'Khác', banner: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=400&q=80' },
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

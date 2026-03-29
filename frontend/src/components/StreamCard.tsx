import { Stream } from '@/types';
import Image from 'next/image';
import { Eye } from 'lucide-react';

interface StreamCardProps {
  stream: Stream;
  featured?: boolean;
}

export default function StreamCard({ stream, featured = false }: StreamCardProps) {
  const initial = (stream.channel?.name || stream.channel?.customURL || 'U')
    .slice(0, 1)
    .toUpperCase();

  return (
    <div className="group cursor-pointer">
      {/* Thumbnail */}
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-zinc-900 mb-3 ${
          featured ? 'aspect-[21/9]' : 'aspect-video'
        }`}
      >
        <Image
          src={stream.thumbnail}
          alt={stream.title}
          fill
          sizes={
            featured
              ? '100vw'
              : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw'
          }
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          unoptimized
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

        {/* LIVE badge */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 bg-red-600 text-white text-xs font-bold px-2.5 py-0.5 rounded">
          <span className="size-1.5 rounded-full bg-white animate-pulse" />
          LIVE
        </div>

        {/* Viewer count */}
        <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 bg-black/75 backdrop-blur-sm text-white text-xs px-2.5 py-0.5 rounded-full">
          <Eye className="size-3" />
          {stream.viewers.toLocaleString('vi-VN')} đang xem
        </div>

        {/* Category chip */}
        <div className="absolute top-2.5 right-2.5 bg-black/70 backdrop-blur-sm text-white text-[11px] font-medium px-2 py-0.5 rounded-full capitalize">
          {stream.category}
        </div>
      </div>

      {/* Info row */}
      <div className="flex gap-2.5 items-start">
        {/* Channel avatar */}
        <div
          className="flex-shrink-0 size-9 rounded-full flex items-center justify-center text-sm font-bold text-white ring-2 ring-violet-500/40"
          style={{ background: 'linear-gradient(135deg, #7c3aed, #2563eb)' }}
        >
          {initial}
        </div>

        <div className="flex-1 min-w-0">
          <p
            className={`font-semibold leading-snug line-clamp-2 group-hover:text-violet-500 dark:group-hover:text-violet-400 transition-colors ${
              featured ? 'text-base' : 'text-sm'
            }`}
          >
            {stream.title}
          </p>
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {stream.channel?.name || stream.channel?.customURL || 'Streamer'}
          </p>
          {stream.tags && stream.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {stream.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] bg-muted px-1.5 py-0.5 rounded-full text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import StreamCard from '@/components/StreamCard';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Stream } from '@/types';

export default function Home() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['streams'],
    queryFn: () => api.get('/streams').then((res) => res.data),
  });

  if (error) toast.error('Lỗi tải streams');

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
      {isLoading ? (
        Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48" />)
      ) : (
        data?.map((stream: Stream) => <StreamCard key={stream.id} stream={stream} />)
      )}
    </div>
  );
}
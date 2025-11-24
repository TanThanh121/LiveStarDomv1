'use client';

import { useParams } from 'next/navigation';
import PlayerPlaceholder from '@/components/PlayerPlaceholder';
import ChatBox from '@/components/ChatBox';

export default function StreamPage() {
  const { id } = useParams();

  return (
    <div className="flex flex-col md:flex-row h-screen">
      <div className="flex-1"><PlayerPlaceholder streamId={id as string} /></div>
      <ChatBox streamId={id as string} />
    </div>
  );
}
'use client';

import { useParams } from 'next/navigation';
import PlayerPlaceholder from '@/components/PlayerPlaceholder';
import ChatBox from '@/components/ChatBox';
import { useUserStore } from '@/stores/userStore';

export default function StreamPage() {
  const { id } = useParams();
  const user = useUserStore((s) => s.user);
  const isStreamer = user?.role === 'streamer';

  return (
    <div className="flex flex-col md:flex-row h-screen">
      <div className="flex-1"><PlayerPlaceholder streamId={id as string} /></div>
      {isStreamer ? (
        <div className="w-full md:w-80 border-l flex flex-col">
          <ChatBox streamId={id as string} onlySubscribers heightVariant="split" bordered={false} />
          <ChatBox streamId={id as string} heightVariant="split" bordered={false} />
        </div>
      ) : (
        <ChatBox streamId={id as string} />
      )}
    </div>
  );
}

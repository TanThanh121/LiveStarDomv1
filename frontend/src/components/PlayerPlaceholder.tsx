'use client';

import { useEffect, useRef } from 'react';
import Hls from 'hls.js';

interface PlayerPlaceholderProps {
  streamId: string;
}

export default function PlayerPlaceholder({ streamId }: PlayerPlaceholderProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (Hls.isSupported() && videoRef.current) {
      const hls = new Hls();
      hls.loadSource(`http://localhost:5000/stream/${streamId}.m3u8`); // Placeholder URL
      hls.attachMedia(videoRef.current);
    }
  }, [streamId]);

  return <video ref={videoRef} controls className="w-full h-full" />;
}
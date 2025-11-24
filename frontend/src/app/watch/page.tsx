"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Hls from "hls.js";
import ChatBox from "@/components/ChatBox";

export default function WatchPage() {
  const search = useSearchParams();
  const initialUrl = search.get("url") || "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
  const initialRoom = search.get("room") || "demo-room";
  const [url, setUrl] = useState(initialUrl);
  const [room, setRoom] = useState(initialRoom);
  const [loading, setLoading] = useState(false);
  const [theater, setTheater] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [viewers, setViewers] = useState(() => Math.floor(50 + Math.random() * 150));
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const shareLink = useMemo(() => {
    const u = new URL(window.location.href);
    u.pathname = "/watch";
    u.search = `url=${encodeURIComponent(url)}&room=${encodeURIComponent(room)}`;
    return u.toString();
  }, [url, room]);

  const play = useCallback(async () => {
    try {
      setLoading(true);
      const src = url.trim();
      if (!videoRef.current) return;
      hlsRef.current?.destroy();
      hlsRef.current = null;
      if (Hls.isSupported() && src.endsWith(".m3u8")) {
        const hls = new Hls({ maxBufferLength: 10 });
        hlsRef.current = hls;
        hls.loadSource(src);
        hls.attachMedia(videoRef.current);
      } else {
        videoRef.current.src = src;
      }
      await videoRef.current.play().catch(() => {});
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    const t = setTimeout(() => {
      play();
    }, 50);
    return () => {
      clearTimeout(t);
      hlsRef.current?.destroy();
    };
  }, [play]);

  useEffect(() => {
    const id = setInterval(() => {
      setViewers((v) => Math.max(0, v + Math.floor(-3 + Math.random() * 7)));
    }, 3000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!videoRef.current) return;
      if (e.key === " ") {
        e.preventDefault();
        if (videoRef.current.paused) videoRef.current.play();
        else videoRef.current.pause();
      } else if (e.key.toLowerCase() === "m") {
        videoRef.current.muted = !videoRef.current.muted;
        setIsMuted(videoRef.current.muted);
      } else if (e.key.toLowerCase() === "f") {
        const el = videoRef.current.parentElement as HTMLElement | null;
        if (document.fullscreenElement) document.exitFullscreen();
        else el?.requestFullscreen?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-screen p-4">
      <div className={`max-w-6xl mx-auto grid gap-4 ${theater ? "grid-cols-1" : "grid-cols-1 md:grid-cols-[minmax(0,1fr)_340px]"}`}>
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2">
              <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Dán URL .m3u8 hoặc mp4" />
              <Button type="button" onClick={play}>{loading ? "Đang tải..." : "Phát"}</Button>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="px-2 py-1 rounded bg-muted">{viewers} viewers</span>
              <Button type="button" variant="outline" className="h-8" onClick={() => setTheater((v) => !v)}>
                {theater ? "Thoát Theater" : "Theater mode"}
              </Button>
              <Button type="button" variant="outline" className="h-8" onClick={() => {
                if (!videoRef.current) return;
                videoRef.current.muted = !videoRef.current.muted;
                setIsMuted(videoRef.current.muted);
              }}>
                {isMuted ? "Bỏ mute (M)" : "Mute (M)"}
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Room chat" />
              <Button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(shareLink).catch(() => {});
                }}
              >
                Sao chép link chia sẻ
              </Button>
            </div>
            <div className="w-full bg-black rounded-md overflow-hidden" style={{ aspectRatio: "16/9" }}>
              <video ref={videoRef} controls playsInline className="w-full h-full" preload="auto" />
            </div>
          </CardContent>
        </Card>
        {theater ? null : (
          <Card>
            <CardContent className="p-0">
              <ChatBox streamId={room} />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

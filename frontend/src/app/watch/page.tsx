"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Hls from "hls.js";
import ChatBox from "@/components/ChatBox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Heart, Share2, Users } from "lucide-react";
import { toast } from "sonner";

export default function WatchPage() {
  const search = useSearchParams();
  const initialUrl = search.get("url") || "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
  const initialRoom = search.get("room") || "demo-room";
  const [url, setUrl] = useState(initialUrl);
  const [room] = useState(initialRoom);
  const [loading, setLoading] = useState(false);
  const [theater, setTheater] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [viewers, setViewers] = useState(() => Math.floor(50 + Math.random() * 150));
  const [showChat, setShowChat] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const shareLink = useMemo(() => {
    return `/watch?url=${encodeURIComponent(url)}&room=${encodeURIComponent(room)}`;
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
    <div className="min-h-screen p-2 md:p-4">
      <div className={`mx-auto ${theater ? "max-w-6xl" : "max-w-[1280px]"} grid gap-3 ${theater ? "grid-cols-1" : "grid-cols-1 md:grid-cols-[minmax(0,1fr)_340px]"}`}>

        <main>
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2">
                <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Dán URL .m3u8 hoặc mp4" />
                <Button type="button" onClick={play}>{loading ? "Đang tải..." : "Phát"}</Button>
              </div>
              <div className="w-full bg-black rounded-md overflow-hidden" style={{ aspectRatio: "16/9" }}>
                <video ref={videoRef} controls playsInline className="w-full h-full" preload="auto" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">LIVE</Badge>
                <span className="px-2 py-1 rounded bg-muted text-sm flex items-center gap-1"><Users className="size-4" />{viewers}</span>
                <Button type="button" variant="outline" className="h-8" onClick={() => setTheater((v) => !v)}>
                  {theater ? "Thoát Theater" : "Theater"}
                </Button>
                <Button type="button" variant="outline" className="h-8" onClick={() => {
                  if (!videoRef.current) return;
                  videoRef.current.muted = !videoRef.current.muted;
                  setIsMuted(videoRef.current.muted);
                }}>
                  {isMuted ? "Bỏ mute" : "Mute"}
                </Button>
                <Button type="button" variant="outline" className="h-8" onClick={() => navigator.clipboard.writeText(shareLink).then(() => toast.success("Đã sao chép link")).catch(() => {})}><Share2 className="size-4 mr-1" />Chia sẻ</Button>
                <Button type="button" variant="outline" className="h-8" onClick={() => toast.info("Theo dõi sẽ khả dụng khi backend sẵn sàng")}><Heart className="size-4 mr-1" />Theo dõi</Button>
              </div>
              <div className="flex items-center gap-3">
                <Avatar className="size-10">
                
                  <AvatarFallback>{room.slice(0,1).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="font-semibold">{room}</div>
                  <div className="text-sm text-muted-foreground">Mục tiêu: Xem stream của {room}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>

        {theater ? null : (
          <aside>
            <Card>
              <CardContent className="p-0">
                <div className="flex items-center justify-between px-3 py-2 border-b">
                  <div className="text-sm font-medium">Trò chuyện</div>
                  <Button variant="ghost" size="sm" onClick={() => setShowChat((v) => !v)}>{showChat ? "Ẩn" : "Hiện"}</Button>
                </div>
                {showChat ? <ChatBox streamId={room} /> : <div className="p-3 text-sm text-muted-foreground">Đã ẩn chat</div>}
              </CardContent>
            </Card>
          </aside>
        )}
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import StreamCard from "@/components/StreamCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Stream } from "@/types";

const BASE_TIME = 1736380800000;

export default function Home() {
  const demo: Stream[] = [
      {
        id: "live-1",
        title: "Liên Quân Leo Rank",
        thumbnail: "https://lienquan.garena.vn/wp-content/uploads/2024/07/SeaTalk_IMG_20240709_155503.jpeg",
        category: "gaming",
        viewers: 820,
        playbackUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        channel: { name: "GamerVN", customURL: "gamervn" },
      },
      {
        id: "live-2",
        title: "Just Chatting Đêm Khuya",
        thumbnail: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80",
        category: "irl",
        viewers: 540,
        playbackUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        channel: { name: "ChillTalk", customURL: "chilltalk" },
      },
      {
        id: "live-3",
        title: "Nhạc Lofi Tập Trung",
        thumbnail: "https://images.unsplash.com/photo-1630713815150-2c847025c1d9?w=700&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&auto=format&fit=crop&w=1200&h=675&q=80",
        category: "music",
        viewers: 420,
        playbackUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        channel: { name: "LofiVN", customURL: "lofivn" },
      },
      {
        id: "live-4",
        title: "Valorant Rank Up",
        thumbnail: "https://images.unsplash.com/photo-1511512578047-dfb367046420?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80",
        category: "gaming",
        viewers: 690,
        playbackUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        channel: { name: "AgentVN", customURL: "agentvn" },
      },
      {
        id: "live-5",
        title: "Tám chuyện công nghệ",
        thumbnail: "https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80",
        category: "irl",
        viewers: 310,
        playbackUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        channel: { name: "TechTalk", customURL: "techtalk" },
      },
      {
        id: "live-6",
        title: "Cover Acoustic",
        thumbnail: "https://images.unsplash.com/photo-1507874457470-272b3c8d8ee2?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80",
        category: "music",
        viewers: 275,
        playbackUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        channel: { name: "AcousticVN", customURL: "acousticvn" },
      },
      {
        id: "live-7",
        title: "Minecraft Sinh Tồn",
        thumbnail: "https://images.unsplash.com/photo-1723427330315-708b43b88498?w=700&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&auto=format&fit=crop&w=1200&h=675&q=80",
        category: "gaming",
        viewers: 510,
        playbackUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        channel: { name: "BuilderVN", customURL: "buildervn" },
      },
      {
        id: "live-8",
        title: "Tâm sự nghề streamer",
        thumbnail: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80",
        category: "irl",
        viewers: 360,
        playbackUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        channel: { name: "StreamLife", customURL: "streamlife" },
      },
      {
        id: "live-9",
        title: "Piano Chill",
        thumbnail: "https://images.unsplash.com/photo-1511379938547-c1f6941983b9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80",
        category: "music",
        viewers: 230,
        playbackUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        channel: { name: "PianoVN", customURL: "pianovn" },
      },
    ];
  const [streams] = useState<Stream[]>(demo);
  const [showAllStreams, setShowAllStreams] = useState(false);
  const categories = useMemo(() => {
    const set = new Set<string>();
    streams.forEach((s) => set.add(s.category));
    return Array.from(set);
  }, [streams]);

  type Post = {
    id: string;
    author: { username: string; avatar?: string };
    content: string;
    images: string[];
    videos: string[];
    createdAt: number;
  };

  const postsFollowed = useMemo<Post[]>(() => {
    return [
      {
        id: crypto.randomUUID(),
        author: { username: "gamervn", avatar: "https://i.pravatar.cc/100?u=gamervn" },
        content: "Tối nay leo rank lúc 20:00, anh em vào xem nhé!",
        images: [
          "https://images.unsplash.com/photo-1542751371-653f8b61b8e0?auto=format&fit=crop&w=800&q=60",
        ],
        videos: [],
        createdAt: BASE_TIME - 3600_000,
      },
      {
        id: crypto.randomUUID(),
        author: { username: "chilltalk", avatar: "https://i.pravatar.cc/100?u=chilltalk" },
        content: "Đêm khuya tâm sự nghề streamer",
        images: [],
        videos: ["https://www.w3schools.com/html/mov_bbb.mp4"],
        createdAt: BASE_TIME - 5400_000,
      },
      {
        id: crypto.randomUUID(),
        author: { username: "lofivn", avatar: "https://i.pravatar.cc/100?u=lofivn" },
        content: "Playlist Lofi mới cho cuối tuần",
        images: [
          "https://images.unsplash.com/photo-1511379938547-c1f6941983b9?auto=format&fit=crop&w=800&q=60",
        ],
        videos: [],
        createdAt: BASE_TIME - 7200_000,
      },
    ];
  }, []);

  const postsAll = useMemo<Post[]>(() => {
    return [
      ...postsFollowed,
      {
        id: crypto.randomUUID(),
        author: { username: "buildervn", avatar: "https://i.pravatar.cc/100?u=buildervn" },
        content: "Map sinh tồn mới, có ai tham gia không?",
        images: [
          "https://images.unsplash.com/photo-1551033406-611cf9a28f76?auto=format&fit=crop&w=800&q=60",
        ],
        videos: [],
        createdAt: BASE_TIME - 8200_000,
      },
      {
        id: crypto.randomUUID(),
        author: { username: "pianovn", avatar: "https://i.pravatar.cc/100?u=pianovn" },
        content: "Teaser bản cover mới",
        images: [],
        videos: ["https://www.w3schools.com/html/mov_bbb.mp4"],
        createdAt: BASE_TIME - 4600_000,
      },
    ];
  }, [postsFollowed]);

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-4">Trang chủ</h1>

      <section className="mb-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Stream đang live</h2>
          <Button type="button" variant="outline" className="h-8" onClick={() => setShowAllStreams((v) => !v)}>
            {showAllStreams ? "Thu gọn" : "Hiển thị tất cả"}
          </Button>
        </div>
        {streams.length === 0 ? (
          <div className="rounded border border-dashed p-8 text-center">
            <p className="mb-2 text-sm text-muted-foreground">Chưa có stream</p>
            <div className="flex items-center justify-center gap-2">
              <Link href="/dashboard/go-live" className="inline-block">
                <span className="inline-flex items-center rounded bg-primary px-3 py-1 text-white">Bắt đầu phát trực tuyến</span>
              </Link>
              <Link href="/watch" className="inline-block">
                <span className="inline-flex items-center rounded border px-3 py-1">Xem thử player</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {streams.slice(0, showAllStreams ? streams.length : 6).map((stream) => (
              <Link
                key={stream.id}
                href={`/watch?${stream.playbackUrl ? `url=${encodeURIComponent(stream.playbackUrl)}&` : ""}room=${encodeURIComponent(stream.id)}`}
                className="block"
              >
                <StreamCard stream={stream} />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Bài viết từ kênh theo dõi</h2>
        {postsFollowed.length === 0 ? (
          <div className="rounded border border-dashed p-6 text-center text-sm text-muted-foreground">Chưa có bài viết từ kênh bạn theo dõi</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {postsFollowed.map((p) => (
              <Card key={p.id}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <Avatar className="size-8">
                      {p.author.avatar ? <AvatarImage alt="" src={p.author.avatar} /> : null}
                      <AvatarFallback>{p.author.username.slice(0,1).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="text-sm font-medium">@{p.author.username}</div>
                    <div className="text-xs text-muted-foreground ml-auto">{new Date(p.createdAt).toLocaleString("vi-VN")}</div>
                  </div>
                  <div className="text-sm whitespace-pre-wrap">{p.content}</div>
                  {p.images.length ? (
                    <div className="grid grid-cols-2 gap-2">
                      {p.images.map((src, i) => (
                        <div key={i} className="relative rounded overflow-hidden border" style={{ aspectRatio: "4/3" }}>
                          <img src={src} alt="post" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {p.videos.length ? (
                    <div className="grid grid-cols-1 gap-2">
                      {p.videos.map((src, i) => (
                        <div key={i} className="relative rounded overflow-hidden border" style={{ aspectRatio: "16/9" }}>
                          <video src={src} controls className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Bài viết mới</h2>
        {postsAll.length === 0 ? (
          <div className="rounded border border-dashed p-6 text-center text-sm text-muted-foreground">Chưa có bài viết</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {postsAll.map((p) => (
              <Card key={p.id}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <Avatar className="size-8">
                      {p.author.avatar ? <AvatarImage alt="" src={p.author.avatar} /> : null}
                      <AvatarFallback>{p.author.username.slice(0,1).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="text-sm font-medium">@{p.author.username}</div>
                    <div className="text-xs text-muted-foreground ml-auto">{new Date(p.createdAt).toLocaleString("vi-VN")}</div>
                  </div>
                  <div className="text-sm whitespace-pre-wrap">{p.content}</div>
                  {p.images.length ? (
                    <div className="grid grid-cols-2 gap-2">
                      {p.images.map((src, i) => (
                        <div key={i} className="relative rounded overflow-hidden border" style={{ aspectRatio: "4/3" }}>
                          <img src={src} alt="post" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {p.videos.length ? (
                    <div className="grid grid-cols-1 gap-2">
                      {p.videos.map((src, i) => (
                        <div key={i} className="relative rounded overflow-hidden border" style={{ aspectRatio: "16/9" }}>
                          <video src={src} controls className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Danh mục</h2>
        <div className="flex flex-wrap gap-2 mb-3">
          {categories.map((c) => (
            <Badge key={c} variant="outline">{c.toUpperCase()}</Badge>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {streams.slice(0, 6).map((stream) => (
            <Link
              key={stream.id}
              href={`/watch?${stream.playbackUrl ? `url=${encodeURIComponent(stream.playbackUrl)}&` : ""}room=${encodeURIComponent(stream.id)}`}
              className="block"
            >
              <StreamCard stream={stream} />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

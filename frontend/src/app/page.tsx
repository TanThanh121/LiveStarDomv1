"use client";

import { useEffect, useMemo, useState } from "react";
import StreamCard from "@/components/StreamCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Stream } from "@/types";
import api from "@/lib/api";

const BASE_TIME = 1736380800000;

type BackendStream = {
  _id?: string;
  id?: string;
  title?: string;
  thumbnail?: string;
  category?: string;
  viewers?: number;
  playbackUrl?: string;
  channel?: { name?: string; customURL?: string } | null;
  tags?: string[];
};

export default function Home() {
  const [streams, setStreams] = useState<Stream[]>([]);
  const [showAllStreams, setShowAllStreams] = useState(false);
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [latestPosts, setLatestPosts] = useState<Post[]>([]);
  const [showAllFeed, setShowAllFeed] = useState(false);
  const [showAllLatest, setShowAllLatest] = useState(false);
  const categories = useMemo(() => {
    const set = new Set<string>();
    streams.forEach((s) => set.add(s.category));
    return Array.from(set);
  }, [streams]);

  useEffect(() => {
    const run = async () => {
      try {
        const res = await api.get("/streams/live", { params: { limit: 30 } });
        const arr = res.data?.data?.streams || [];
        const backendBase =
          (process.env.NEXT_PUBLIC_API_URL || "")
            .replace(/\/$/, "")
            .replace(/\/api$/, "") || "http://localhost:4000";
        const mapped: Stream[] = arr.map((s: BackendStream) => {
          const thumb =
            typeof s.thumbnail === "string"
              ? s.thumbnail
              : "default-thumbnail.png";
          const resolvedThumb = thumb.startsWith("http")
            ? thumb
            : thumb.startsWith("/")
            ? `${backendBase}${thumb}`
            : `${backendBase}/${thumb}`;
          return {
            id: s._id || s.id,
            title: s.title || "",
            thumbnail: resolvedThumb,
            category: s.category || "other",
            viewers: s.viewers || 0,
            playbackUrl: s.playbackUrl,
            channel: {
              name: s.channel?.name,
              customURL: s.channel?.customURL,
            },
            tags: s.tags || [],
          } as Stream;
        });
        setStreams(mapped);
      } catch {
        setStreams([]);
      }
    };
    run();
  }, []);

  type Post = {
    id: string;
    author: { username: string; avatar?: string };
    content: string;
    images: string[];
    videos: string[];
    createdAt: number;
    channelId?: string;
    channelURL?: string;
  };

  type BackendPost = {
    _id?: string;
    author?: {
      username?: string;
      displayName?: string;
      avatar?: string;
    } | null;
    channel?: { _id?: string; name?: string; customURL?: string } | null;
    text?: string;
    attachments?: string[];
    type?: "text" | "image" | "video";
    createdAt?: string;
  };

  useEffect(() => {
    const run = async () => {
      try {
        const backendBase =
          (process.env.NEXT_PUBLIC_API_URL || "")
            .replace(/\/$/, "")
            .replace(/\/api$/, "") || "http://localhost:4000";
        const resolveUrl = (u: string) => {
          if (!u) return "";
          return u.startsWith("http")
            ? u
            : u.startsWith("/")
            ? `${backendBase}${u}`
            : `${backendBase}/${u}`;
        };
        const [feedRes, latestRes] = await Promise.all([
          api
            .get("/posts/feed", { params: { limit: 30 } })
            .catch(() => ({ data: { data: [] } })),
          api
            .get("/posts/latest", { params: { limit: 30 } })
            .catch(() => ({ data: { data: [] } })),
        ]);
        const feedArr: BackendPost[] = feedRes.data?.data || [];
        const latestArr: BackendPost[] = latestRes.data?.data || [];
        const mapPost = (p: BackendPost): Post => {
          const atts = Array.isArray(p.attachments) ? p.attachments : [];
          const videoRe = /\.(mp4|mov|webm|mkv)$/i;
          const videos = atts
            .filter((a) => videoRe.test(a))
            .map((a) => resolveUrl(a));
          const images = atts
            .filter((a) => !videoRe.test(a))
            .map((a) => resolveUrl(a));
          return {
            id: p._id || crypto.randomUUID(),
            author: {
              username: p.author?.username || "user",
              avatar: p.author?.avatar
                ? resolveUrl(p.author.avatar)
                : undefined,
            },
            content: p.text || "",
            images,
            videos,
            createdAt: p.createdAt
              ? new Date(p.createdAt).getTime()
              : Date.now(),
            channelId: p.channel?._id,
            channelURL: p.channel?.customURL,
          };
        };
        setFeedPosts(feedArr.map(mapPost));
        setLatestPosts(latestArr.map(mapPost));
      } catch {
        setFeedPosts([]);
        setLatestPosts([]);
      }
    };
    run();
  }, []);

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-4">Trang chủ</h1>

      <section className="mb-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Stream đang live</h2>
          <Button
            type="button"
            variant="outline"
            className="h-8"
            onClick={() => setShowAllStreams((v) => !v)}
          >
            {showAllStreams ? "Thu gọn" : "Hiển thị tất cả"}
          </Button>
        </div>
        {streams.length === 0 ? (
          <div className="rounded border border-dashed p-8 text-center">
            <p className="mb-2 text-sm text-muted-foreground">
              Hiện tại ko có streamer nào live
            </p>
            <div className="flex items-center justify-center gap-2">
              <Link href="/dashboard/go-live" className="inline-block">
                <span className="inline-flex items-center rounded bg-primary px-3 py-1 text-white">
                  Bắt đầu phát trực tuyến
                </span>
              </Link>
              <Link href="/watch" className="inline-block">
                <span className="inline-flex items-center rounded border px-3 py-1">
                  Xem thử player
                </span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {streams
              .slice(0, showAllStreams ? streams.length : 6)
              .map((stream) => (
                <Link
                  key={stream.id}
                  href={`/watch?${
                    stream.playbackUrl
                      ? `url=${encodeURIComponent(stream.playbackUrl)}&`
                      : ""
                  }room=${encodeURIComponent(stream.id)}${
                    String(stream.id).startsWith("demo-") ? "&loop=1" : ""
                  }`}
                  className="block"
                >
                  <StreamCard stream={stream} />
                </Link>
              ))}
          </div>
        )}
      </section>

      <section className="mb-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Bài viết từ kênh theo dõi</h2>
          <Button
            type="button"
            variant="outline"
            className="h-8"
            onClick={() => setShowAllFeed((v) => !v)}
          >
            {showAllFeed ? "Thu gọn" : "Hiển thị tất cả"}
          </Button>
        </div>
        {feedPosts.length === 0 ? (
          <div className="rounded border border-dashed p-6 text-center text-sm text-muted-foreground">
            Chưa có bài viết từ kênh bạn theo dõi
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {feedPosts.slice(0, showAllFeed ? feedPosts.length : 4).map((p) => (
              <Link
                key={p.id}
                href={`/channels/${encodeURIComponent(
                  p.channelURL || p.channelId || ""
                )}`}
                className="block"
              >
                <Card>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <Avatar className="size-8">
                        {p.author.avatar ? (
                          <AvatarImage alt="" src={p.author.avatar} />
                        ) : null}
                        <AvatarFallback>
                          {p.author.username.slice(0, 1).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="text-sm font-medium">
                        @{p.author.username}
                      </div>
                      <div className="text-xs text-muted-foreground ml-auto">
                        {new Date(p.createdAt).toLocaleString("vi-VN")}
                      </div>
                    </div>
                    <div className="text-sm whitespace-pre-wrap">
                      {p.content}
                    </div>
                    {p.images.length ? (
                      <div className="grid grid-cols-2 gap-2">
                        {p.images.map((src, i) => (
                          <div
                            key={i}
                            className="relative rounded overflow-hidden border"
                            style={{ aspectRatio: "4/3" }}
                          >
                            <img
                              src={src}
                              alt="post"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    ) : null}
                    {p.videos.length ? (
                      <div className="grid grid-cols-1 gap-2">
                        {p.videos.map((src, i) => (
                          <div
                            key={i}
                            className="relative rounded overflow-hidden border"
                            style={{ aspectRatio: "16/9" }}
                          >
                            <video
                              src={src}
                              controls
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mb-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Bài viết mới</h2>
          <Button
            type="button"
            variant="outline"
            className="h-8"
            onClick={() => setShowAllLatest((v) => !v)}
          >
            {showAllLatest ? "Thu gọn" : "Hiển thị tất cả"}
          </Button>
        </div>
        {latestPosts.length === 0 ? (
          <div className="rounded border border-dashed p-6 text-center text-sm text-muted-foreground">
            Chưa có bài viết
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {latestPosts
              .slice(0, showAllLatest ? latestPosts.length : 6)
              .map((p) => (
                <Link
                  key={p.id}
                  href={`/channels/${encodeURIComponent(
                    p.channelURL || p.channelId || ""
                  )}`}
                  className="block"
                >
                  <Card>
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-center gap-2">
                        <Avatar className="size-8">
                          {p.author.avatar ? (
                            <AvatarImage alt="" src={p.author.avatar} />
                          ) : null}
                          <AvatarFallback>
                            {p.author.username.slice(0, 1).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="text-sm font-medium">
                          @{p.author.username}
                        </div>
                        <div className="text-xs text-muted-foreground ml-auto">
                          {new Date(p.createdAt).toLocaleString("vi-VN")}
                        </div>
                      </div>
                      <div className="text-sm whitespace-pre-wrap">
                        {p.content}
                      </div>
                      {p.images.length ? (
                        <div className="grid grid-cols-2 gap-2">
                          {p.images.map((src, i) => (
                            <div
                              key={i}
                              className="relative rounded overflow-hidden border"
                              style={{ aspectRatio: "4/3" }}
                            >
                              <img
                                src={src}
                                alt="post"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ))}
                        </div>
                      ) : null}
                      {p.videos.length ? (
                        <div className="grid grid-cols-1 gap-2">
                          {p.videos.map((src, i) => (
                            <div
                              key={i}
                              className="relative rounded overflow-hidden border"
                              style={{ aspectRatio: "16/9" }}
                            >
                              <video
                                src={src}
                                controls
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                </Link>
              ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Danh mục</h2>
        <div className="flex flex-wrap gap-2 mb-3">
          {categories.map((c) => (
            <Badge key={c} variant="outline">
              {c.toUpperCase()}
            </Badge>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {streams.slice(0, 6).map((stream) => (
            <Link
              key={stream.id}
              href={`/watch?${
                stream.playbackUrl
                  ? `url=${encodeURIComponent(stream.playbackUrl)}&`
                  : ""
              }room=${encodeURIComponent(stream.id)}${
                String(stream.id).startsWith("demo-") ? "&loop=1" : ""
              }`}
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

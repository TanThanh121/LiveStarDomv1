"use client";

import { useEffect, useMemo, useState } from "react";
import StreamCard from "@/components/StreamCard";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import Link from "next/link";
import { Stream } from "@/types";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  Radio,
  Tv2,
  TrendingUp,
  Newspaper,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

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
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    streams.forEach((s) => set.add(s.category));
    return Array.from(set);
  }, [streams]);

  const filteredStreams = useMemo(() => {
    if (!selectedCategory) return streams;
    return streams.filter((s) => s.category === selectedCategory);
  }, [streams, selectedCategory]);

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
    <div className="min-h-screen">
      {/* ── Category filter bar ── */}
      {categories.length > 0 && (
        <div className="sticky top-14 z-30 border-b bg-background/95 backdrop-blur">
          <div className="px-4 py-2.5 flex gap-2 overflow-x-auto scrollbar-none">
            <button
              onClick={() => setSelectedCategory(null)}
              className={cn(
                "flex-shrink-0 rounded-full px-3.5 py-1 text-sm font-medium transition-colors",
                selectedCategory === null
                  ? "bg-violet-600 text-white"
                  : "bg-muted hover:bg-muted/70 text-foreground"
              )}
            >
              Tất cả
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() =>
                  setSelectedCategory(cat === selectedCategory ? null : cat)
                }
                className={cn(
                  "flex-shrink-0 rounded-full px-3.5 py-1 text-sm font-medium transition-colors capitalize",
                  selectedCategory === cat
                    ? "bg-violet-600 text-white"
                    : "bg-muted hover:bg-muted/70 text-foreground"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="px-4 pt-6 pb-12 max-w-screen-2xl mx-auto">
        {/* ── Live streams ── */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <Radio className="size-5 text-red-500 animate-pulse" />
              <h2 className="text-xl font-bold">Stream đang live</h2>
              {filteredStreams.length > 0 && (
                <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {filteredStreams.length}
                </span>
              )}
            </div>
            {filteredStreams.length > 8 && (
              <button
                onClick={() => setShowAllStreams((v) => !v)}
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {showAllStreams ? (
                  <><ChevronUp className="size-4" /> Thu gọn</>
                ) : (
                  <><ChevronDown className="size-4" /> Xem thêm</>  
                )}
              </button>
            )}
          </div>

          {filteredStreams.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed py-20 text-center">
              <Tv2 className="size-16 text-muted-foreground/25 mb-4" />
              <h3 className="text-lg font-semibold mb-1">Chưa có ai đang live</h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-xs">
                Hiện tại không có streamer nào đang phát trực tiếp. Hãy là người đầu tiên!
              </p>
              <div className="flex gap-3">
                <Link
                  href="/dashboard/go-live"
                  className="inline-flex items-center gap-2 rounded-full bg-violet-600 hover:bg-violet-700 text-white px-5 py-2 text-sm font-semibold transition-colors"
                >
                  <Radio className="size-4" /> Bắt đầu Live
                </Link>
                <Link
                  href="/watch"
                  className="inline-flex items-center rounded-full border px-5 py-2 text-sm font-semibold hover:bg-muted transition-colors"
                >
                  Xem thử player
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Featured stream – only show when no category filter and ≥2 streams */}
              {!selectedCategory && filteredStreams.length >= 2 && (
                <div className="mb-6">
                  <Link
                    href={`/watch?${
                      filteredStreams[0].playbackUrl
                        ? `url=${encodeURIComponent(filteredStreams[0].playbackUrl)}&`
                        : ""
                    }room=${encodeURIComponent(filteredStreams[0].id)}${
                      String(filteredStreams[0].id).startsWith("demo-") ? "&loop=1" : ""
                    }`}
                    className="block"
                  >
                    <StreamCard stream={filteredStreams[0]} featured />
                  </Link>
                </div>
              )}

              {/* Stream grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {(
                  !selectedCategory && filteredStreams.length >= 2
                    ? filteredStreams.slice(1)
                    : filteredStreams
                )
                  .slice(0, showAllStreams ? undefined : 8)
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
            </>
          )}
        </section>

        {/* ── Feed posts ── */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="size-5 text-violet-500" />
              <h2 className="text-xl font-bold">Bài viết từ kênh theo dõi</h2>
            </div>
            {feedPosts.length > 4 && (
              <button
                onClick={() => setShowAllFeed((v) => !v)}
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {showAllFeed ? (
                  <><ChevronUp className="size-4" /> Thu gọn</>
                ) : (
                  <><ChevronDown className="size-4" /> Xem thêm</>
                )}
              </button>
            )}
          </div>

          {feedPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              Chưa có bài viết từ kênh bạn theo dõi
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {feedPosts
                .slice(0, showAllFeed ? feedPosts.length : 4)
                .map((p) => (
                  <Link
                    key={p.id}
                    href={`/channels/${encodeURIComponent(
                      p.channelURL || p.channelId || ""
                    )}`}
                    className="block group"
                  >
                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar className="size-9">
                            {p.author.avatar ? (
                              <AvatarImage alt="" src={p.author.avatar} />
                            ) : null}
                            <AvatarFallback className="text-xs font-bold">
                              {p.author.username.slice(0, 1).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-sm font-semibold leading-none group-hover:text-violet-500 transition-colors">
                              @{p.author.username}
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                              {new Date(p.createdAt).toLocaleString("vi-VN")}
                            </div>
                          </div>
                        </div>
                        <div className="text-sm whitespace-pre-wrap line-clamp-3">
                          {p.content}
                        </div>
                        {p.images.length > 0 && (
                          <div className="grid grid-cols-2 gap-1.5 rounded-lg overflow-hidden">
                            {p.images.slice(0, 4).map((src, i) => (
                              <div
                                key={i}
                                className="relative aspect-[4/3] bg-muted"
                              >
                                <img
                                  src={src}
                                  alt="post"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                        {p.videos.length > 0 && (
                          <div className="rounded-lg overflow-hidden">
                            <video
                              src={p.videos[0]}
                              controls
                              className="w-full aspect-video object-cover"
                            />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
            </div>
          )}
        </section>

        {/* ── Latest posts ── */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <Newspaper className="size-5 text-blue-500" />
              <h2 className="text-xl font-bold">Bài viết mới nhất</h2>
            </div>
            {latestPosts.length > 6 && (
              <button
                onClick={() => setShowAllLatest((v) => !v)}
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {showAllLatest ? (
                  <><ChevronUp className="size-4" /> Thu gọn</>
                ) : (
                  <><ChevronDown className="size-4" /> Xem thêm</>
                )}
              </button>
            )}
          </div>

          {latestPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              Chưa có bài viết
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {latestPosts
                .slice(0, showAllLatest ? latestPosts.length : 6)
                .map((p) => (
                  <Link
                    key={p.id}
                    href={`/channels/${encodeURIComponent(
                      p.channelURL || p.channelId || ""
                    )}`}
                    className="block group"
                  >
                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar className="size-9">
                            {p.author.avatar ? (
                              <AvatarImage alt="" src={p.author.avatar} />
                            ) : null}
                            <AvatarFallback className="text-xs font-bold">
                              {p.author.username.slice(0, 1).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-sm font-semibold leading-none group-hover:text-violet-500 transition-colors">
                              @{p.author.username}
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                              {new Date(p.createdAt).toLocaleString("vi-VN")}
                            </div>
                          </div>
                        </div>
                        <div className="text-sm whitespace-pre-wrap line-clamp-3">
                          {p.content}
                        </div>
                        {p.images.length > 0 && (
                          <div className="rounded-lg overflow-hidden">
                            <img
                              src={p.images[0]}
                              alt="post"
                              className="w-full aspect-video object-cover"
                            />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

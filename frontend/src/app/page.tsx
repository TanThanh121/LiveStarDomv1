"use client";

import { useEffect, useMemo, useState } from "react";
import StreamCard from "@/components/StreamCard";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { Stream } from "@/types";
import api from "@/lib/api";

type ApiStream = {
  _id?: string;
  id?: string;
  title: string;
  thumbnail: string;
  category: string;
  viewers?: number;
  playbackUrl?: string;
  channel?: { name?: string; customURL?: string };
};

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [catChip, setCatChip] = useState<string>("all");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get("/streams/live");
        const list = (res.data?.data?.streams ||
          res.data?.streams ||
          []) as ApiStream[];
        const mapped: Stream[] = list
          .filter((s) => s._id || s.id)
          .map((s) => ({
          id: String(s._id || s.id),
          title: s.title,
          thumbnail: s.thumbnail,
          category: s.category,
          viewers: typeof s.viewers === "number" ? s.viewers : 0,
          playbackUrl: s.playbackUrl,
          channel: s.channel
            ? { name: s.channel?.name, customURL: s.channel?.customURL }
            : undefined,
        }));
        if (!cancelled) {
          if (
            mapped.length === 0 &&
            process.env.NEXT_PUBLIC_DEMO_MODE === "true"
          ) {
            const demo: Stream[] = Array.from({ length: 9 }).map((_, i) => ({
              id: `demo-${i + 1}`,
              title: `Live Demo #${i + 1}`,
              thumbnail: `https://placehold.co/640x360/png?text=Live+${i + 1}`,
              category: i % 3 === 0 ? "gaming" : i % 3 === 1 ? "irl" : "music",
              viewers: Math.floor(50 + Math.random() * 500),
              playbackUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
            }));
            setStreams(demo);
          } else {
            setStreams(mapped);
          }
        }
      } catch {
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    streams.forEach((s) => set.add(s.category));
    return ["all", ...Array.from(set)];
  }, [streams]);
  const filtered = useMemo(
    () => (catChip === "all" ? streams : streams.filter((s) => s.category === catChip)),
    [streams, catChip]
  );
  const recommended = useMemo(() => filtered.slice(0, 6), [filtered]);
  const gaming = useMemo(
    () => streams.filter((s) => s.category === "gaming").slice(0, 6),
    [streams]
  );
  const chatting = useMemo(
    () => streams.filter((s) => s.category === "irl").slice(0, 6),
    [streams]
  );
  const trending = useMemo(
    () =>
      filtered
        .slice()
        .sort((a, b) => b.viewers - a.viewers)
        .slice(0, 6),
    [filtered]
  );
  const latest = useMemo(() => streams.slice(0, 6), [streams]);
        const upcoming = useMemo(
          () =>
            Array.from({ length: 6 }).map((_, i) => ({
              id: `up-${i + 1}`,
              title: `Sắp phát #${i + 1}`,
              thumbnail: `https://placehold.co/640x360/png?text=Upcoming+${i + 1}`,
              category: i % 2 === 0 ? "gaming" : "irl",
              viewers: 0,
            })),
          []
        );

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-4">Khám phá</h1>
      <div className="mb-4 flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            className={`h-8 px-3 rounded-md border ${catChip === c ? "bg-foreground text-background" : "bg-background"}`}
            onClick={() => setCatChip(c)}
          >
            {c.toUpperCase()}
          </button>
        ))}
      </div>
      {!loading && streams.length === 0 ? (
        <div className="rounded border border-dashed p-8 text-center">
          <p className="mb-2 text-sm text-muted-foreground">
            Hiện chưa có stream đang live.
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
      ) : null}
      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Đề xuất</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-48" />
              ))
            : recommended.map((stream) => (
                <Link
                  key={stream.id}
                  href={`/watch?${
                    stream.playbackUrl
                      ? `url=${encodeURIComponent(stream.playbackUrl)}&`
                      : ""
                  }room=${encodeURIComponent(stream.id)}`}
                  className="block"
                >
                  <StreamCard stream={stream} />
                </Link>
              ))}
        </div>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Game</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-48" />
              ))
            : gaming.map((stream) => (
                <Link
                  key={stream.id}
                  href={`/watch?${
                    stream.playbackUrl
                      ? `url=${encodeURIComponent(stream.playbackUrl)}&`
                      : ""
                  }room=${encodeURIComponent(stream.id)}`}
                  className="block"
                >
                  <StreamCard stream={stream} />
                </Link>
              ))}
        </div>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Trò chuyện</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-48" />
              ))
            : chatting.map((stream) => (
                <Link
                  key={stream.id}
                  href={`/watch?${
                    stream.playbackUrl
                      ? `url=${encodeURIComponent(stream.playbackUrl)}&`
                      : ""
                  }room=${encodeURIComponent(stream.id)}`}
                  className="block"
                >
                  <StreamCard stream={stream} />
                </Link>
              ))}
        </div>
      </section>

      <section className="mb-2">
        <h2 className="text-lg font-semibold mb-2">Đang thịnh hành</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-48" />
              ))
            : trending.map((stream) => (
              <Link
                key={stream.id}
                href={`/watch?${
                  stream.playbackUrl
                    ? `url=${encodeURIComponent(stream.playbackUrl)}&`
                    : ""
                }room=${encodeURIComponent(stream.id)}`}
                className="block"
              >
                <StreamCard stream={stream} />
              </Link>
            ))}
        </div>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Mới phát</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-48" />
              ))
            : latest.map((stream) => (
                <Link
                  key={stream.id}
                  href={`/watch?${
                    stream.playbackUrl
                      ? `url=${encodeURIComponent(stream.playbackUrl)}&`
                      : ""
                  }room=${encodeURIComponent(stream.id)}`}
                  className="block"
                >
                  <StreamCard stream={stream} />
                </Link>
              ))}
        </div>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Sắp phát</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {upcoming.map((stream) => (
            <div key={stream.id} className="block">
              <StreamCard stream={stream} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

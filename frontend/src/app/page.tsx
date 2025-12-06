"use client";

import { useMemo, useState } from "react";
import StreamCard from "@/components/StreamCard";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { Stream } from "@/types";

const UPCOMING_IMAGES = [
  "https://images.unsplash.com/photo-1542751371-653f8b61b8e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80",
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80",
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80",
  "https://images.unsplash.com/photo-1511512578047-dfb367046420?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80",
  "https://images.unsplash.com/photo-1511379938547-c1f6941983b9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80",
  "https://images.unsplash.com/photo-1507874457470-272b3c8d8ee2?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=675&q=80",
];

export default function Home() {
  const [loading] = useState(false);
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
  const [catChip, setCatChip] = useState<string>("all");
 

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
              thumbnail: UPCOMING_IMAGES[i % UPCOMING_IMAGES.length],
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

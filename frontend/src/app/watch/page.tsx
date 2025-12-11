"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Hls from "hls.js";
import ChatBox from "@/components/ChatBox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Heart,
  Share2,
  Users,
  BarChart3,
  CircleDollarSign,
  Star,
  Coffee,
  Crown,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { useSocket } from "@/hooks/useSocket";
import { useUserStore } from "@/stores/userStore";

function WatchContent() {
  const search = useSearchParams();
  const normalizeHlsUrl = (u: string) => {
    return (u || "").trim();
  };
  const initialUrl = normalizeHlsUrl(
    search.get("url") ||
      (process.env.NEXT_PUBLIC_DEMO_MODE === "true"
        ? "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"
        : "")
  );
  const initialRoom = search.get("room") || "";
  const loopParam = (search.get("loop") || "").trim() === "1";
  const [url, setUrl] = useState(initialUrl);
  const [room] = useState(initialRoom);
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [theater, setTheater] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [viewers, setViewers] = useState(0);
  const [showChat, setShowChat] = useState(true);
  const [followers, setFollowers] = useState(0);
  const [likes, setLikes] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [title, setTitle] = useState("Demo stream");
  const [tags, setTags] = useState<string[]>(["Gaming", "Vietnamese"]);
  const [category, setCategory] = useState("Just Chatting");
  const [language] = useState("vi");
  const [liveStart, setLiveStart] = useState<number>(0);
  const [statsOpen, setStatsOpen] = useState(false);
  const [bitrate, setBitrate] = useState(0);
  const [bufferLen, setBufferLen] = useState(0);
  const [dropped, setDropped] = useState(0);
  const [fps, setFps] = useState(0);
  const [shareMode, setShareMode] = useState<"link" | "embed">("link");
  const [provider, setProvider] = useState<"video" | "youtube">("video");
  type HlsLevelInfo = { height?: number; bitrate?: number; name?: string };
  const [levels, setLevels] = useState<
    Array<{ index: number; height?: number; bitrate?: number; name?: string }>
  >([]);
  const [level, setLevel] = useState<number | "auto">("auto");
  const [volume, setVolume] = useState(1);
  const [mini, setMini] = useState(false);
  const [hotkeysOpen, setHotkeysOpen] = useState(false);
  const [playerTheme, setPlayerTheme] = useState<"dark" | "light">("dark");
  const [donateOpen, setDonateOpen] = useState(false);
  const [donateAmount, setDonateAmount] = useState<number>(20000);
  const [donateAnon, setDonateAnon] = useState(false);
  const [donateNote, setDonateNote] = useState("");
  const [donateConfirm, setDonateConfirm] = useState(false);
  const [wallet, setWallet] = useState<number>(() => {
    try {
      return Number(
        typeof window !== "undefined"
          ? localStorage.getItem("app_wallet_balance") || "0"
          : "0"
      );
    } catch {
      return 0;
    }
  });
  type ActiveSub = {
    planId: string;
    planName: string;
    amount: number;
    start: number;
    expires: number;
    autoRenew: boolean;
  };
  const [serverActive, setServerActive] = useState<ActiveSub | null>(null);
  const [channelId, setChannelId] = useState<string | null>(null);
  const [streamerId, setStreamerId] = useState<string | null>(null);
  const me = useUserStore((s) => s.user);
  const isStreamerMe = useMemo(() => {
    if (!me?.id || !streamerId) return false;
    return String(me.id) === String(streamerId);
  }, [me?.id, streamerId]);
  const [subOpen, setSubOpen] = useState(false);
  const plans = useMemo(
    () => [
      { id: "vip100", name: "Gói 100k", amount: 100000, durationDays: 30 },
    ],
    []
  );
  const [selectedPlan, setSelectedPlan] = useState<string>("vip100");
  const [subConfirm, setSubConfirm] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const retriesRef = useRef(0);
  const playerRef = useRef<HTMLDivElement>(null);
  const [currentStreamId, setCurrentStreamId] = useState<string | null>(null);
  const shareLink = useMemo(() => {
    return `/watch?url=${encodeURIComponent(url)}&room=${encodeURIComponent(
      room
    )}`;
  }, [url, room]);
  const { socket } = useSocket();
  type DonationAlert = {
    id?: string;
    amount: number;
    text: string;
    anonymous?: boolean;
    user?: { username?: string; displayName?: string; avatar?: string };
  };
  const [donationAlerts, setDonationAlerts] = useState<DonationAlert[]>([]);
  const [ttsDonate, setTtsDonate] = useState(false);

  const parseYouTubeId = useCallback((u: string) => {
    try {
      const m = (u || "").trim();
      const urlObj = new URL(m);
      const host = urlObj.hostname.replace(/^www\./, "");
      if (host.includes("youtube.com")) {
        if (urlObj.pathname.startsWith("/watch")) {
          const v = urlObj.searchParams.get("v");
          return v || null;
        }
        const segs = urlObj.pathname.split("/").filter(Boolean);
        if (segs[0] === "live" || segs[0] === "embed") return segs[1] || null;
      } else if (host.includes("youtu.be")) {
        const segs = urlObj.pathname.split("/").filter(Boolean);
        return segs[0] || null;
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const youtubeEmbedUrl = useMemo(() => {
    const id = parseYouTubeId(url);
    return id
      ? `https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1`
      : "";
  }, [url, parseYouTubeId]);

  const play = useCallback(async () => {
    try {
      setLoading(true);
      const src = url.trim();
      const ytId = parseYouTubeId(src);
      if (ytId) {
        setProvider("youtube");
        try {
          hlsRef.current?.destroy();
        } catch {}
        hlsRef.current = null;
        return;
      }
      setProvider("video");
      if (!videoRef.current) return;
      hlsRef.current?.destroy();
      hlsRef.current = null;
      if (Hls.isSupported() && src.endsWith(".m3u8")) {
        const hls = new Hls({ maxBufferLength: 10 });
        hlsRef.current = hls;
        hls.loadSource(src);
        hls.attachMedia(videoRef.current);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          try {
            const lvls = (hls.levels || []).map((l, i) => {
              const info = l as unknown as HlsLevelInfo;
              return {
                index: i,
                height: info.height,
                bitrate: info.bitrate,
                name: info.name,
              };
            });
            setLevels(lvls);
            setLevel("auto");
          } catch {}
        });
        hls.on(Hls.Events.LEVEL_SWITCHED, (_evt: unknown, data: unknown) => {
          const d = data as { level?: number };
          if (typeof d?.level === "number") setLevel(d.level);
        });
        hls.on(Hls.Events.ERROR, (_evt, data) => {
          if (data?.fatal) {
            try {
              hls.destroy();
            } catch {}
            const max = 5;
            const srcNow = (videoRef.current?.src || src).trim();
            const hasLive = srcNow.includes("/live/");
            const isIndex = srcNow.endsWith("/index.m3u8");
            const isFlat = srcNow.endsWith(".m3u8") && !isIndex;
            if (retriesRef.current < max) {
              retriesRef.current += 1;
              if (hasLive) {
                if (isIndex) {
                  setUrl(srcNow.replace("/index.m3u8", ".m3u8"));
                } else if (isFlat) {
                  setUrl(srcNow.replace(/\.m3u8$/, "/index.m3u8"));
                }
              }
              setTimeout(() => {
                if (retriesRef.current) play();
              }, 1200);
            } else {
              if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
                setUrl("https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8");
                retriesRef.current = 0;
              } else {
                toast.error("Không thể phát HLS");
              }
            }
          }
        });
      } else {
        videoRef.current.src = src;
      }
      await videoRef.current.play().catch(() => {});
    } finally {
      setLoading(false);
    }
  }, [url, parseYouTubeId]);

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
    if (!room) {
      if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return;
      (async () => {
        try {
          const ch = await api.get("/channels/me");
          const c = ch.data?.data ?? ch.data;
          const cu = String(c?.customURL || "").trim();
          if (cu) router.replace(`/watch?room=${encodeURIComponent(cu)}`);
        } catch {}
      })();
    }
    setLiveStart(Date.now());
  }, [room, router]);

  useEffect(() => {
    (async () => {
      try {
        const w = await api.get("/wallet/me");
        const data = w.data?.data ?? w.data;
        const b = Number(data?.balance ?? 0);
        setWallet(isNaN(b) ? 0 : b);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (!channelId) return;
        const subsRes = await api.get("/wallet/subscriptions");
        const list = subsRes.data?.data ?? subsRes.data;
        type BackendSub = {
          channel?: { _id?: string } | string;
          planId?: string;
          planName?: string;
          amount?: number;
          start?: string | number;
          expires?: string | number;
          autoRenew?: boolean;
        };
        const getChannelId = (x: BackendSub) => {
          const ch = x.channel;
          return typeof ch === "string" ? ch : String(ch?._id || "");
        };
        const s: BackendSub | null = Array.isArray(list)
          ? (list.find(
              (x: BackendSub) => getChannelId(x) === String(channelId)
            ) as BackendSub)
          : null;
        if (s) {
          setServerActive({
            planId: String(s.planId || "vip100"),
            planName: String(s.planName || "Gói 100k"),
            amount: Number(s.amount || 100000),
            start: new Date(s.start as number | string).getTime(),
            expires: new Date(s.expires as number | string).getTime(),
            autoRenew: Boolean(s.autoRenew),
          });
        } else {
          setServerActive(null);
        }
      } catch {}
    })();
  }, [channelId]);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return;
    if (!currentStreamId) return;
    socket.connect();
    socket.emit("join_stream", { streamId: currentStreamId });
    const onViewer = (data: {
      streamId: string;
      current: number;
      peak?: number;
    }) => {
      if (
        data?.streamId === currentStreamId &&
        typeof data.current === "number"
      )
        setViewers(data.current);
    };
    socket.on("viewer_count", onViewer);
    return () => {
      socket.emit("leave_stream");
      socket.off("viewer_count", onViewer);
    };
  }, [currentStreamId, socket]);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return;
    if (!currentStreamId) return;
    const onDonation = (data: DonationAlert) => {
      setDonationAlerts((prev) => {
        const next = [...prev, data];
        return next.slice(-3);
      });
      if (
        ttsDonate &&
        typeof window !== "undefined" &&
        "speechSynthesis" in window
      ) {
        try {
          const u = new SpeechSynthesisUtterance(String(data?.text || ""));
          u.lang = "vi-VN";
          window.speechSynthesis.speak(u);
        } catch {}
      }
      const id = String(data?.id || "");
      setTimeout(() => {
        setDonationAlerts((prev) => prev.filter((x, i) => (x.id || "") !== id));
      }, 8000);
    };
    socket.on("donation_alert", onDonation);
    return () => {
      socket.off("donation_alert", onDonation);
    };
  }, [currentStreamId, socket, ttsDonate]);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") return;
    if (!room || room.startsWith("demo-")) {
      const id = setInterval(() => {
        setViewers((v) => Math.max(0, v + Math.floor(-3 + Math.random() * 7)));
      }, 3000);
      return () => clearInterval(id);
    }
  }, [room, router]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!room) return;
        if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return;
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(room);
        if (isObjectId) {
          const res = await api.get(`/streams/${room}`);
          const s = res.data?.data || res.data;
          if (s?.playbackUrl && !cancelled) setUrl(s.playbackUrl);
          if (s?.title && !cancelled) setTitle(s.title);
          if (Array.isArray(s?.tags) && !cancelled) setTags(s.tags);
          if (s?.category && !cancelled) setCategory(s.category);
          try {
            const cid = s?.channel?._id || s?.channel || null;
            if (!cancelled) setChannelId(cid || null);
            if (!cancelled) setCurrentStreamId(String(s?._id || room));
            const sid = s?.streamer?._id || s?.streamer || null;
            if (!cancelled && sid) setStreamerId(String(sid));
          } catch {}
        } else {
          try {
            const chRes = await api.get(`/channels/@${room}`);
            const ch = chRes.data?.data || chRes.data;
            const chId = ch?._id || ch?.id;
            if (chId) {
              const stRes = await api.get(`/streams/channel/${chId}`);
              const s = stRes.data?.data || stRes.data;
              if (s && s.playbackUrl) {
                if (!cancelled) setUrl(s.playbackUrl);
                if (!cancelled && s.title) setTitle(s.title);
                if (!cancelled && Array.isArray(s.tags)) setTags(s.tags || []);
                if (!cancelled && s.category) setCategory(s.category);
                if (!cancelled) setChannelId(chId);
                if (!cancelled) setCurrentStreamId(String(s._id || ""));
                const sid = s?.streamer?._id || s?.streamer || null;
                if (!cancelled && sid) setStreamerId(String(sid));
              } else {
                if (!cancelled) {
                  toast.error("Kênh của bạn chưa live");
                  router.push("/dashboard/go-live");
                }
              }
            }
          } catch {}
        }
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [room, router]);

  useEffect(() => {
    (async () => {
      try {
        if (!channelId) return;
        const chRes = await api.get(`/channels/${channelId}`);
        const ch = chRes.data?.data || chRes.data;
        const f = Number(ch?.followers || 0);
        setFollowers(isNaN(f) ? 0 : f);
        try {
          const ck = await api.get(`/follows/${channelId}/check`);
          const isF = !!(ck.data?.data?.isFollowing ?? ck.data?.isFollowing);
          setIsFollowing(isF);
        } catch {}
      } catch {}
    })();
  }, [channelId]);

  useEffect(() => {
    if (!statsOpen) return;
    let prevFrames = 0;
    let prevTs = performance.now();
    const rafLoop = () => {
      if (videoRef.current) {
        try {
          const v = videoRef.current as HTMLVideoElement & {
            webkitDroppedFrameCount?: number;
            webkitDecodedFrameCount?: number;
            getVideoPlaybackQuality?: () => {
              droppedVideoFrames?: number;
              totalVideoFrames?: number;
            };
          };
          const q = v.getVideoPlaybackQuality?.();
          if (q) {
            setDropped(q.droppedVideoFrames || 0);
            const b = v.buffered;
            if (b && b.length) {
              const end = b.end(b.length - 1);
              const cur = v.currentTime;
              setBufferLen(Math.max(0, Number((end - cur).toFixed(2))));
            }
            const now = performance.now();
            const fpsNow = q.totalVideoFrames || 0;
            const dt = Math.max(1, now - prevTs);
            const df = Math.max(0, fpsNow - prevFrames);
            setFps(Math.round((df * 1000) / dt));
            prevFrames = fpsNow;
            prevTs = now;
          } else if (
            typeof v.webkitDroppedFrameCount === "number" &&
            typeof v.webkitDecodedFrameCount === "number"
          ) {
            setDropped(v.webkitDroppedFrameCount || 0);
            const b = v.buffered;
            if (b && b.length) {
              const end = b.end(b.length - 1);
              const cur = v.currentTime;
              setBufferLen(Math.max(0, Number((end - cur).toFixed(2))));
            }
            const now = performance.now();
            const fpsNow = v.webkitDecodedFrameCount || 0;
            const dt = Math.max(1, now - prevTs);
            const df = Math.max(0, fpsNow - prevFrames);
            setFps(Math.round((df * 1000) / dt));
            prevFrames = fpsNow;
            prevTs = now;
          }
        } catch {}
      }
      if (statsOpen) requestAnimationFrame(rafLoop);
    };
    const h = hlsRef.current;
    const onFragLoaded = (
      _evt: unknown,
      data: { stats?: { loaded?: number; tload?: number } }
    ) => {
      const bytes = data?.stats?.loaded || 0;
      const ms = data?.stats?.tload || 0;
      if (bytes > 0 && ms > 0)
        setBitrate(Math.round((bytes * 8) / (ms / 1000) / 1000));
    };
    (
      h as unknown as {
        on: (
          evt: string,
          cb: (
            evt: unknown,
            data: { stats?: { loaded?: number; tload?: number } }
          ) => void
        ) => void;
      }
    )?.on(Hls.Events.FRAG_LOADED, onFragLoaded);
    requestAnimationFrame(rafLoop);
    return () => {
      (
        h as unknown as {
          off: (
            evt: string,
            cb: (
              evt: unknown,
              data: { stats?: { loaded?: number; tload?: number } }
            ) => void
          ) => void;
        }
      )?.off(Hls.Events.FRAG_LOADED, onFragLoaded);
    };
  }, [statsOpen]);

  useEffect(() => {
    const v = videoRef.current;
    if (v) {
      v.volume = volume;
      if (volume <= 0) {
        v.muted = true;
        setIsMuted(true);
      } else {
        if (isMuted) v.muted = false;
        setIsMuted(false);
      }
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (theater) {
      setMini(false);
      return;
    }
    const onScroll = () => {
      const r = playerRef.current?.getBoundingClientRect();
      if (!r) return;
      const topCut = 0;
      setMini(r.top < topCut);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [theater]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = (target?.tagName || "").toLowerCase();
      const typing = !!(
        target?.isContentEditable ||
        tag === "input" ||
        tag === "textarea" ||
        target?.getAttribute("role") === "textbox"
      );
      if (typing) return;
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
      <div
        className={`mx-auto ${
          theater ? "max-w-6xl" : "max-w-[1280px]"
        } relative`}
      >
        <main className={theater ? undefined : "md:pr-[356px]"}>
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2">
                <Input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="Dán URL .m3u8, mp4 hoặc YouTube"
                />
                <Button type="button" onClick={play}>
                  {loading ? "Đang tải..." : "Phát"}
                </Button>
              </div>
              <div
                ref={playerRef}
                className={`${
                  mini
                    ? "fixed bottom-3 right-3 md:right-[360px] w-[320px] h-[180px] z-40"
                    : "w-full"
                } ${
                  playerTheme === "dark" ? "bg-black" : "bg-gray-100"
                } rounded-md overflow-hidden relative`}
                style={mini ? undefined : { aspectRatio: "16/9" }}
              >
                {provider === "youtube" && youtubeEmbedUrl ? (
                  <iframe
                    src={youtubeEmbedUrl}
                    title="YouTube"
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : (
                  <video
                    ref={videoRef}
                    controls
                    playsInline
                    loop={loopParam || initialRoom.startsWith("demo-")}
                    className="w-full h-full"
                    preload="auto"
                  />
                )}
                {donationAlerts.length ? (
                  <div className="absolute top-2 left-2 right-2 flex flex-col items-center gap-2 pointer-events-none">
                    {donationAlerts.map((d, i) => (
                      <div
                        key={(d.id || "") + String(i)}
                        className="mx-auto max-w-md bg-black/70 text-white rounded-md px-3 py-2 flex items-center gap-2"
                      >
                        <CircleDollarSign className="size-4" />
                        <span className="font-medium">
                          {new Intl.NumberFormat("vi-VN", {
                            style: "currency",
                            currency: "VND",
                          }).format(Number(d.amount || 0))}
                        </span>
                        <span className="flex-1 truncate">
                          {String(d.text || "")}
                        </span>
                        {d.anonymous ? (
                          <span className="text-xs">Ẩn danh</span>
                        ) : (
                          <span className="text-xs">
                            {String(
                              d.user?.displayName || d.user?.username || ""
                            )}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
              <div
                className="flex flex-wrap items-center gap-2"
                aria-label="Thanh thông tin stream"
              >
                <Badge variant="default">LIVE</Badge>
                <span className="px-2 py-1 rounded bg-muted text-sm flex items-center gap-1">
                  <Users className="size-4" />
                  {viewers}
                </span>
                <span className="px-2 py-1 rounded bg-muted text-sm">
                  {followers} theo dõi
                </span>
                <span className="px-2 py-1 rounded bg-muted text-sm">
                  {likes} lượt thích
                </span>
                <Button
                  type="button"
                  variant="outline"
                  className="h-8"
                  onClick={() => setTheater((v) => !v)}
                >
                  {theater ? "Thoát Theater" : "Theater"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-8"
                  onClick={() => {
                    if (!videoRef.current) return;
                    videoRef.current.muted = !videoRef.current.muted;
                    setIsMuted(videoRef.current.muted);
                  }}
                >
                  {isMuted ? "Bỏ mute" : "Mute"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-8"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(shareLink)
                      .then(() => toast.success("Đã sao chép link"))
                      .catch(() => {})
                  }
                >
                  <Share2 className="size-4 mr-1" />
                  Chia sẻ
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-8"
                  onClick={() => setLikes((l) => l + 1)}
                >
                  <Heart className="size-4 mr-1" />
                  Thả tim
                </Button>
                {isStreamerMe ? null : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-8"
                      onClick={() => setDonateOpen((v) => !v)}
                    >
                      <CircleDollarSign className="size-4 mr-1" />
                      Donate
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-8"
                      onClick={() => setTtsDonate((v) => !v)}
                    >
                      {ttsDonate ? "Tắt đọc donate" : "Đọc donate"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-8"
                      onClick={() => setSubOpen((v) => !v)}
                    >
                      <Star className="size-4 mr-1" />
                      Subscribe
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-8"
                      onClick={() => {
                        (async () => {
                          try {
                            if (!channelId) return;
                            if (isFollowing) {
                              await api.delete(`/follows/${channelId}`);
                              setIsFollowing(false);
                              setFollowers((n) => Math.max(0, n - 1));
                            } else {
                              await api.post(`/follows/${channelId}`, {
                                notifications: true,
                              });
                              setIsFollowing(true);
                              setFollowers((n) => n + 1);
                            }
                          } catch {}
                        })();
                      }}
                    >
                      {isFollowing ? "Bỏ theo dõi" : "Theo dõi"}
                    </Button>
                  </>
                )}
                <Button
                  type="button"
                  variant="outline"
                  className="h-8"
                  onClick={() => setStatsOpen((s) => !s)}
                  disabled={provider === "youtube"}
                  aria-label="Mở thống kê"
                >
                  <BarChart3 className="size-4 mr-1" />
                  Stats
                </Button>
                {provider === "video" && levels.length ? (
                  <select
                    value={typeof level === "number" ? level : "auto"}
                    onChange={(e) => {
                      const val = e.target.value;
                      const h = hlsRef.current;
                      if (!h) return;
                      if (val === "auto") {
                        h.currentLevel = -1 as unknown as number;
                        setLevel("auto");
                      } else {
                        const idx = Number(val);
                        h.currentLevel = idx as unknown as number;
                        setLevel(idx);
                      }
                    }}
                    className="h-8 rounded-md border px-2 text-sm"
                    aria-label="Chọn chất lượng"
                  >
                    <option value="auto">Auto</option>
                    {levels.map((l) => (
                      <option key={l.index} value={l.index}>
                        {l.name || `${l.height || ""}p`}{" "}
                        {l.bitrate
                          ? `(${Math.round((l.bitrate || 0) / 1000)} kbps)`
                          : ""}
                      </option>
                    ))}
                  </select>
                ) : null}
                {provider === "video" ? (
                  <div className="flex items-center gap-1">
                    <span className="text-xs">Âm lượng</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      className="h-8"
                      aria-label="Âm lượng"
                    />
                  </div>
                ) : null}
                {provider === "video" ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-8"
                    onClick={async () => {
                      if (!videoRef.current) return;
                      if (document.pictureInPictureElement) {
                        await document.exitPictureInPicture?.();
                      } else {
                        const el = videoRef.current as HTMLVideoElement & {
                          requestPictureInPicture?: () => Promise<unknown>;
                        };
                        try {
                          await el.requestPictureInPicture?.();
                        } catch {}
                      }
                    }}
                  >
                    PiP
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  className="h-8"
                  onClick={() => setHotkeysOpen((v) => !v)}
                >
                  Hotkeys
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-8"
                  onClick={() =>
                    setPlayerTheme((t) => (t === "dark" ? "light" : "dark"))
                  }
                >
                  Theme: {playerTheme}
                </Button>
              </div>
              {donateOpen ? (
                <div className="mt-2 p-3 rounded-md border bg-popover text-sm space-y-2 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Donate cho @{room}</span>
                    <span className="ml-auto">
                      Số dư:{" "}
                      {new Intl.NumberFormat("vi-VN", {
                        style: "currency",
                        currency: "VND",
                      }).format(wallet)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={`h-8 px-3 rounded-md border ${
                        donateAmount === 10000
                          ? "bg-foreground text-background"
                          : "bg-background"
                      }`}
                      onClick={() => setDonateAmount(10000)}
                    >
                      <Coffee className="size-4 mr-1 inline" /> 10.000đ
                    </button>
                    <button
                      type="button"
                      className={`h-8 px-3 rounded-md border ${
                        donateAmount === 20000
                          ? "bg-foreground text-background"
                          : "bg-background"
                      }`}
                      onClick={() => setDonateAmount(20000)}
                    >
                      <Heart className="size-4 mr-1 inline" /> 20.000đ
                    </button>
                    <button
                      type="button"
                      className={`h-8 px-3 rounded-md border ${
                        donateAmount === 50000
                          ? "bg-foreground text-background"
                          : "bg-background"
                      }`}
                      onClick={() => setDonateAmount(50000)}
                    >
                      <Star className="size-4 mr-1 inline" /> 50.000đ
                    </button>
                    <button
                      type="button"
                      className={`h-8 px-3 rounded-md border ${
                        donateAmount === 100000
                          ? "bg-foreground text-background"
                          : "bg-background"
                      }`}
                      onClick={() => setDonateAmount(100000)}
                    >
                      <Crown className="size-4 mr-1 inline" /> 100.000đ
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
                    <Input
                      value={String(donateAmount)}
                      onChange={(e) =>
                        setDonateAmount(Number(e.target.value || "0"))
                      }
                      placeholder="Số tiền"
                    />
                    <label className="flex items-center gap-2 px-2">
                      <input
                        type="checkbox"
                        checked={donateAnon}
                        onChange={() => setDonateAnon((v) => !v)}
                      />{" "}
                      Ẩn danh
                    </label>
                  </div>
                  <Input
                    value={donateNote}
                    onChange={(e) => setDonateNote(e.target.value)}
                    placeholder="Lời nhắn"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      onClick={() => {
                        const amt = donateAmount;
                        if (amt <= 0) {
                          toast.error("Số tiền không hợp lệ");
                          return;
                        }
                        if (wallet < amt) {
                          toast.error("Số dư không đủ");
                          return;
                        }
                        setDonateConfirm(true);
                      }}
                    >
                      Xác nhận
                    </Button>
                    <Link
                      href="/wallet"
                      className="text-xs px-3 py-2 rounded-md border hover:bg-muted"
                    >
                      Nạp thêm
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setDonateOpen(false);
                        setDonateConfirm(false);
                      }}
                      className="h-8"
                    >
                      Đóng
                    </Button>
                  </div>
                  {donateConfirm ? (
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-muted-foreground">
                        Bạn có chắc chắn?
                      </span>
                      <Button
                        type="button"
                        onClick={() => {
                          (async () => {
                            try {
                              const amt = donateAmount;
                              if (!channelId) {
                                toast.error("Không xác định được kênh");
                                return;
                              }
                              const payload = {
                                channelId,
                                amount: amt,
                                note: donateNote || "",
                                anonymous: donateAnon,
                              };
                              const res = await api.post(
                                "/wallet/donate",
                                payload
                              );
                              const data = res.data?.data ?? res.data;
                              const b = Number(data?.balance ?? wallet);
                              setWallet(isNaN(b) ? wallet : b);
                              setDonateConfirm(false);
                              setDonateOpen(false);
                              toast.success(
                                "Đã donate " +
                                  new Intl.NumberFormat("vi-VN", {
                                    style: "currency",
                                    currency: "VND",
                                  }).format(amt)
                              );
                            } catch (err) {
                              const resp = (
                                err as {
                                  response?: { data?: { message?: string } };
                                }
                              ).response?.data;
                              toast.error(resp?.message || "Donate thất bại");
                            }
                          })();
                        }}
                      >
                        Đồng ý
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setDonateConfirm(false)}
                      >
                        Hủy
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : null}
              {subOpen ? (
                <div className="mt-2 p-3 rounded-md border bg-popover text-sm space-y-2 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Subscribe kênh @{room}</span>
                    <span className="ml-auto">
                      Số dư:{" "}
                      {new Intl.NumberFormat("vi-VN", {
                        style: "currency",
                        currency: "VND",
                      }).format(wallet)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {plans.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className={`h-8 px-3 rounded-md border ${
                          selectedPlan === p.id
                            ? "bg-foreground text-background"
                            : "bg-background"
                        }`}
                        onClick={() => setSelectedPlan(p.id)}
                      >
                        {p.name} ·{" "}
                        {new Intl.NumberFormat("vi-VN", {
                          style: "currency",
                          currency: "VND",
                        }).format(p.amount)}{" "}
                        · {p.durationDays} ngày
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      onClick={() => {
                        const plan = plans.find((p) => p.id === selectedPlan);
                        if (!plan) return;
                        const amt = plan.amount;
                        if (amt <= 0) {
                          toast.error("Số tiền không hợp lệ");
                          return;
                        }
                        if (wallet < amt) {
                          toast.error("Số dư không đủ");
                          return;
                        }
                        setSubConfirm(true);
                      }}
                    >
                      Xác nhận đăng ký
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setSubOpen(false);
                        setSubConfirm(false);
                      }}
                      className="h-8"
                    >
                      Đóng
                    </Button>
                  </div>
                  {subConfirm ? (
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-muted-foreground">
                        Bạn có chắc chắn?
                      </span>
                      <Button
                        type="button"
                        onClick={() => {
                          (async () => {
                            try {
                              const plan = plans.find(
                                (p) => p.id === selectedPlan
                              );
                              if (!plan) return;
                              if (!channelId) {
                                toast.error("Không xác định được kênh");
                                return;
                              }
                              const amt = plan.amount;
                              const payload = {
                                channelId,
                                planId: plan.id,
                                planName: plan.name,
                                amount: amt,
                                durationDays: plan.durationDays,
                                autoRenew: true,
                              };
                              const res = await api.post(
                                "/wallet/subscribe",
                                payload
                              );
                              const data = res.data?.data ?? res.data;
                              const b = Number(data?.balance ?? wallet);
                              setWallet(isNaN(b) ? wallet : b);
                              const sub = data?.subscription as {
                                planId?: string;
                                planName?: string;
                                amount?: number;
                                start?: string | number;
                                expires?: string | number;
                                autoRenew?: boolean;
                              };
                              if (sub) {
                                setServerActive({
                                  planId: String(sub.planId || plan.id),
                                  planName: String(sub.planName || plan.name),
                                  amount: Number(sub.amount || amt),
                                  start:
                                    typeof sub.start === "number"
                                      ? (sub.start as number)
                                      : new Date(
                                          sub.start || Date.now()
                                        ).getTime(),
                                  expires:
                                    typeof sub.expires === "number"
                                      ? (sub.expires as number)
                                      : new Date(
                                          sub.expires || Date.now()
                                        ).getTime(),
                                  autoRenew: Boolean(sub.autoRenew),
                                });
                              }
                              setSubConfirm(false);
                              setSubOpen(false);
                              toast.success(
                                "Đã đăng ký gói " +
                                  plan.name +
                                  " cho @" +
                                  room +
                                  " với " +
                                  new Intl.NumberFormat("vi-VN", {
                                    style: "currency",
                                    currency: "VND",
                                  }).format(amt)
                              );
                            } catch (err) {
                              const resp = (
                                err as {
                                  response?: { data?: { message?: string } };
                                }
                              ).response?.data;
                              toast.error(resp?.message || "Đăng ký thất bại");
                            }
                          })();
                        }}
                      >
                        Đồng ý
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setSubConfirm(false)}
                      >
                        Hủy
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : null}
              {serverActive ? (
                <div className="mt-2 p-3 rounded-md border bg-popover text-sm space-y-2 max-w-xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-sm">
                        {serverActive.planName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Hết hạn:{" "}
                        {new Date(serverActive.expires).toLocaleString("vi-VN")}
                      </div>
                    </div>
                    <Badge variant="default">
                      {new Intl.NumberFormat("vi-VN", {
                        style: "currency",
                        currency: "VND",
                      }).format(serverActive.amount)}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={async () => {
                        try {
                          if (!channelId) return;
                          const res = await api.put(
                            `/wallet/subscriptions/${encodeURIComponent(
                              channelId
                            )}/cancel`
                          );
                          const data = res.data?.data ?? res.data;
                          const sub = data?.subscription as {
                            planId?: string;
                            planName?: string;
                            amount?: number;
                            start?: string | number;
                            expires?: string | number;
                            autoRenew?: boolean;
                          };
                          if (sub) {
                            setServerActive({
                              planId: String(sub.planId || "vip100"),
                              planName: String(sub.planName || "Gói 100k"),
                              amount: Number(sub.amount || 100000),
                              start:
                                typeof sub.start === "number"
                                  ? (sub.start as number)
                                  : new Date(sub.start || Date.now()).getTime(),
                              expires:
                                typeof sub.expires === "number"
                                  ? (sub.expires as number)
                                  : new Date(
                                      sub.expires || Date.now()
                                    ).getTime(),
                              autoRenew: Boolean(sub.autoRenew),
                            });
                          }
                          toast.success(
                            "Đã hủy tự gia hạn. Gói vẫn hoạt động đến hết hạn."
                          );
                        } catch (err) {
                          const resp = (
                            err as {
                              response?: { data?: { message?: string } };
                            }
                          ).response?.data;
                          toast.error(resp?.message || "Hủy đăng ký thất bại");
                        }
                      }}
                    >
                      Hủy đăng ký
                    </Button>
                  </div>
                </div>
              ) : null}
              <div
                className="flex flex-wrap items-center gap-2 text-sm mt-2"
                aria-label="Thông tin chi tiết stream"
              >
                <span className="font-semibold">{title}</span>
                <span className="px-2 py-1 rounded bg-muted">{category}</span>
                {tags.map((t) => (
                  <span key={t} className="px-2 py-1 rounded bg-muted">
                    #{t}
                  </span>
                ))}
                <span className="px-2 py-1 rounded bg-muted">
                  {language.toUpperCase()}
                </span>
                <span
                  className="px-2 py-1 rounded bg-muted"
                  suppressHydrationWarning={true}
                >
                  {liveStart
                    ? new Date(Date.now() - liveStart)
                        .toISOString()
                        .substring(11, 19)
                    : "00:00:00"}
                </span>
              </div>
              {statsOpen ? (
                <div
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs mt-2"
                  aria-label="Bảng thống kê"
                >
                  <div className="px-2 py-1 rounded border">
                    Bitrate: {bitrate} kbps
                  </div>
                  <div className="px-2 py-1 rounded border">
                    Buffer: {bufferLen}s
                  </div>
                  <div className="px-2 py-1 rounded border">
                    Dropped: {dropped}
                  </div>
                  <div className="px-2 py-1 rounded border">FPS: {fps}</div>
                </div>
              ) : null}
              {hotkeysOpen ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs mt-2">
                  <div className="px-2 py-1 rounded border">
                    Space: Play/Pause
                  </div>
                  <div className="px-2 py-1 rounded border">M: Mute/Unmute</div>
                  <div className="px-2 py-1 rounded border">F: Fullscreen</div>
                  <div className="px-2 py-1 rounded border">P: PiP</div>
                </div>
              ) : null}
              <div className="mt-2">
                <div className="text-xs mb-1 flex gap-2">
                  <button
                    type="button"
                    className={`h-8 px-3 rounded-md border ${
                      shareMode === "link"
                        ? "bg-foreground text-background"
                        : "bg-background"
                    }`}
                    onClick={() => setShareMode("link")}
                  >
                    Link
                  </button>
                  <button
                    type="button"
                    className={`h-8 px-3 rounded-md border ${
                      shareMode === "embed"
                        ? "bg-foreground text-background"
                        : "bg-background"
                    }`}
                    onClick={() => setShareMode("embed")}
                  >
                    Embed
                  </button>
                </div>
                {shareMode === "link" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
                    <Input
                      value={shareLink}
                      readOnly
                      aria-label="Link chia sẻ"
                    />
                    <Button
                      type="button"
                      onClick={() =>
                        navigator.clipboard
                          .writeText(shareLink)
                          .then(() => toast.success("Đã sao chép link"))
                          .catch(() => {})
                      }
                    >
                      Sao chép
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
                    <Input
                      value={`<iframe src="/watch?room=${encodeURIComponent(
                        room
                      )}" width="880" height="495" frameborder="0" allow="autoplay; encrypted-media" allowfullscreen></iframe>`}
                      readOnly
                      aria-label="Snippet nhúng"
                    />
                    <Button
                      type="button"
                      onClick={() =>
                        navigator.clipboard
                          .writeText(
                            `<iframe src="/watch?room=${encodeURIComponent(
                              room
                            )}" width="880" height="495" frameborder="0" allow="autoplay; encrypted-media" allowfullscreen></iframe>`
                          )
                          .then(() => toast.success("Đã sao chép snippet"))
                          .catch(() => {})
                      }
                    >
                      Sao chép
                    </Button>
                  </div>
                )}
                <div className="sr-only" aria-live="polite">
                  Lượt thích hiện tại {likes}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Avatar className="size-10">
                  <AvatarFallback>
                    {room.slice(0, 1).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="font-semibold">{room}</div>
                  <div className="text-sm text-muted-foreground">
                    Mục tiêu: Xem stream của {room}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>

        <aside className="fixed right-0 top-14 bottom-0 w-[340px] hidden md:block border-l bg-background">
          <Card className="h-full rounded-none border-0">
            <CardContent className="p-0 h-full flex flex-col">
              <div className="flex items-center justify-between px-3 py-2 border-b">
                <div className="text-sm font-medium">Trò chuyện</div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowChat((v) => !v)}
                >
                  {showChat ? "Ẩn" : "Hiện"}
                </Button>
              </div>
              <div className="flex-1 min-h-0">
                {showChat ? (
                  <ChatBox
                    streamId={room}
                    followers={followers}
                    likes={likes}
                    isFollowing={isFollowing}
                    onToggleFollow={() => {
                      (async () => {
                        try {
                          if (!channelId) return;
                          if (isFollowing) {
                            await api.delete(`/follows/${channelId}`);
                            setIsFollowing(false);
                            setFollowers((n) => Math.max(0, n - 1));
                          } else {
                            await api.post(`/follows/${channelId}`, {
                              notifications: true,
                            });
                            setIsFollowing(true);
                            setFollowers((n) => n + 1);
                          }
                        } catch {}
                      })();
                    }}
                    onHeart={() => setLikes((l) => l + 1)}
                    bordered={false}
                    isStreamerMe={isStreamerMe}
                  />
                ) : (
                  <div className="p-3 text-sm text-muted-foreground">
                    Đã ẩn chat
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export default function WatchPage() {
  return (
    <Suspense
      fallback={
        <div className="p-4">
          <div className="h-48" />
        </div>
      }
    >
      <WatchContent />
    </Suspense>
  );
}

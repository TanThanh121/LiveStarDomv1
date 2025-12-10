"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Users, Eye, MessageCircle, ThumbsUp, Share2, ImagePlus, Send } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { Textarea } from "@/components/ui/textarea";

type Channel = {
  _id: string;
  name: string;
  description?: string;
  banner?: string;
  category?: string;
  tags?: string[];
  followers: number;
  totalViews: number;
  customURL?: string;
  isVerified?: boolean;
  owner?: { username: string; displayName?: string; avatar?: string };
};

type Post = {
  id: string;
  author: { username: string; avatar?: string };
  content: string;
  images: string[];
  videos: string[];
  createdAt: number;
  likes: number;
  liked?: boolean;
  comments: Array<{ id: string; user: { username: string; avatar?: string }; text: string; createdAt: number }>;
};

export default function ChannelPublicPage() {
  const { customURL: slug } = useParams() as { customURL: string };
  const [channel, setChannel] = useState<Channel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [curViewers, setCurViewers] = useState<number>(0);
  const [peakViewers, setPeakViewers] = useState<number>(0);
  const token = useAuthStore((s) => s.token);
  const isAuthed = useMemo(() => Boolean(token), [token]);
  const backendBase = useMemo(() => {
    const base = (process.env.NEXT_PUBLIC_API_URL || "")
      .replace(/\/$/, "")
      .replace(/\/api$/, "") || "http://localhost:4000";
    return base;
  }, []);
  type Tx = { id: string; type: "topup" | "donate" | "subscription"; amount: number; note?: string; date: number };
  type ActiveSub = { planId: string; planName: string; amount: number; start: number; expires: number; autoRenew: boolean };
  type SubsMap = Record<string, ActiveSub>;
  const plans = [
    { id: "basic", name: "Basic", amount: 30000, durationDays: 30 },
    { id: "standard", name: "Standard", amount: 70000, durationDays: 30 },
    { id: "premium", name: "Premium", amount: 150000, durationDays: 30 },
  ];
  const [balance, setBalance] = useState<number>(() => {
    try {
      return Number(typeof window !== "undefined" ? localStorage.getItem("app_wallet_balance") || "0" : "0");
    } catch {
      return 0;
    }
  });
  const [selected, setSelected] = useState<string>("standard");
  const [subs, setSubs] = useState<SubsMap>(() => {
    try {
      const s = typeof window !== "undefined" ? localStorage.getItem("app_channel_subs") : null;
      return s ? (JSON.parse(s) as SubsMap) : {};
    } catch {
      return {};
    }
  });
  const channelKey = (channel?.customURL || slug || "").trim();
  const active: ActiveSub | null = channelKey ? subs[channelKey] || null : null;
  const [voucher, setVoucher] = useState("");
  const [subOpen, setSubOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  type ScheduleItem = { _id: string; title?: string; description?: string; scheduledStartTime?: string; scheduledEndTime?: string; status?: string };
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [schedLoading, setSchedLoading] = useState<boolean>(false);

  const [posts, setPosts] = useState<Post[]>([]);
  const [postText, setPostText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const imagePreviews = useMemo(() => imageFiles.map((f) => URL.createObjectURL(f)), [imageFiles]);
  const videoRef = useRef<HTMLInputElement>(null);
  const [videoFiles, setVideoFiles] = useState<File[]>([]);
  const videoPreviews = useMemo(() => videoFiles.map((f) => URL.createObjectURL(f)), [videoFiles]);
  const [commentTexts, setCommentTexts] = useState<Record<string, string>>({});

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/channels/@${encodeURIComponent(slug)}`);
        const ch = res.data?.data || res.data;
        setChannel(ch);
      } catch (e: unknown) {
        const status = (e as { response?: { status?: number } }).response?.status;
        if (status === 404) {
          setError("Không tìm thấy kênh");
        } else {
          const msg = (e as { response?: { data?: { message?: string } } }).response?.data?.message || "Không tải được kênh";
          setError(msg);
        }
        setChannel(null);
      } finally {
        setLoading(false);
      }
    };
    if (slug) run();
  }, [slug]);

  useEffect(() => {
    const fetchViewers = async () => {
      if (!channel?._id) return;
      try {
        const res = await api.get(`/channels/${channel._id}/viewers`);
        const data = res.data?.data || res.data;
        setCurViewers(Number(data?.current || 0));
        setPeakViewers(Number(data?.peak || 0));
      } catch {}
    };
    fetchViewers();
  }, [channel?._id]);

  useEffect(() => {
    const fetchSchedules = async () => {
      if (!channel?._id) return;
      try {
        setSchedLoading(true);
        const res = await api.get(`/schedules/channel/${channel._id}`);
        const d = res.data?.data || res.data;
        const list = (d?.schedules || []) as ScheduleItem[];
        setSchedules(list);
      } catch {
        setSchedules([]);
      } finally {
        setSchedLoading(false);
      }
    };
    fetchSchedules();
  }, [channel?._id]);

  useEffect(() => {
    const owner = ((channel as Record<string, unknown>)?.owner as { username?: string; avatar?: string } | undefined) || undefined;
    const username = owner?.username || channel?.customURL || slug || "user";
    let avatar = owner?.avatar || "";
    if (avatar.startsWith("/uploads")) avatar = `${backendBase}${avatar}`;
    const now = Date.now();
    const demo: Post[] = [
      {
        id: crypto.randomUUID(),
        author: { username, avatar },
        content: "Chào mọi người, hôm nay mình sẽ live lúc 20:00!",
        images: [],
        videos: [],
        createdAt: now - 3600_000,
        likes: 12,
        liked: false,
        comments: [
          { id: crypto.randomUUID(), user: { username: "viewer1" }, text: "Hóng nhé!", createdAt: now - 3500_000 },
        ],
      },
      {
        id: crypto.randomUUID(),
        author: { username, avatar },
        content: "Ảnh hậu trường buổi stream",
        images: [
          "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=60",
          "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=800&q=60",
        ],
        videos: [],
        createdAt: now - 7200_000,
        likes: 32,
        liked: false,
        comments: [],
      },
      {
        id: crypto.randomUUID(),
        author: { username, avatar },
        content: "Teaser video ngắn",
        images: [],
        videos: [
          "https://www.w3schools.com/html/mov_bbb.mp4",
        ],
        createdAt: now - 5400_000,
        likes: 8,
        liked: false,
        comments: [],
      },
    ];
    setPosts(demo);
  }, [channel, backendBase, slug]);

  const onSelectImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    setImageFiles(files);
  };
  const onSelectVideos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 2);
    setVideoFiles(files);
  };
  const submitPost = async () => {
    const content = postText.trim();
    if (!content && imageFiles.length === 0 && videoFiles.length === 0) return;
    const owner = ((channel as Record<string, unknown>)?.owner as { username?: string; avatar?: string } | undefined) || undefined;
    const username = owner?.username || channel?.customURL || slug || "user";
    let avatar = owner?.avatar || "";
    if (avatar.startsWith("/uploads")) avatar = `${backendBase}${avatar}`;
    const newPost: Post = {
      id: crypto.randomUUID(),
      author: { username, avatar },
      content,
      images: imagePreviews,
      videos: videoPreviews,
      createdAt: Date.now(),
      likes: 0,
      liked: false,
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    setPostText("");
    setImageFiles([]);
    setVideoFiles([]);
  };
  const toggleLike = (id: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, liked: !p.liked, likes: p.liked ? Math.max(0, p.likes - 1) : p.likes + 1 } : p
      )
    );
  };
  const submitComment = (id: string) => {
    const text = (commentTexts[id] || "").trim();
    if (!text) return;
    const c = { id: crypto.randomUUID(), user: { username: "you" }, text, createdAt: Date.now() };
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, comments: [...p.comments, c] } : p)));
    setCommentTexts((prev) => ({ ...prev, [id]: "" }));
  };

  useEffect(() => {
    const checkFollow = async () => {
      if (!isAuthed || !channel?._id) {
        setIsFollowing(null);
        return;
      }
      try {
        const res = await api.get(`/follows/${channel._id}/check`);
        const data = res.data?.data || res.data;
        setIsFollowing(Boolean(data?.isFollowing));
      } catch {
        setIsFollowing(null);
      }
    };
    checkFollow();
  }, [isAuthed, channel?._id]);

  const toggleFollow = async () => {
    if (!channel || saving) return;
    if (!isAuthed) { toast.error("Vui lòng đăng nhập"); return; }
    setSaving(true);
    try {
      if (isFollowing) {
        await api.delete(`/follows/${channel._id}`);
        setIsFollowing(false);
        setChannel((prev) => (prev ? { ...prev, followers: Math.max((prev.followers || 0) - 1, 0) } : prev));
      } else {
        await api.post(`/follows/${channel._id}`);
        setIsFollowing(true);
        setChannel((prev) => (prev ? { ...prev, followers: (prev.followers || 0) + 1 } : prev));
      }
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } }).response?.data?.message || "Thao tác thất bại";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-6">
        <div className="animate-pulse space-y-4 max-w-5xl mx-auto">
          <div className="h-40 rounded-md bg-muted" />
          <div className="flex items-center gap-4">
            <div className="size-16 rounded-full bg-muted" />
            <div className="h-6 w-40 bg-muted rounded" />
          </div>
          <div className="h-24 bg-muted rounded" />
        </div>
      </div>
    );
  }

  if (error || !channel) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Card className="w-full max-w-xl">
          <CardContent className="p-6 space-y-3 text-center">
            <div className="text-xl">{error || "Không tìm thấy kênh"}</div>
            <Link
              href="/channels/create"
              className="text-primary hover:underline"
            >
              Tạo kênh mới
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-0">
      <div className="relative z-0 w-full h-48 sm:h-56 md:h-64 overflow-hidden">
        <Image
          src={(() => {
            const b = channel.banner;
            if (!b) return "/default-banner.png";
            if (b.startsWith("/uploads")) return `${backendBase}${b}`;
            if (b.startsWith("http://") || b.startsWith("https://") || b.startsWith("data:")) return b;
            return `/${b}`;
          })()}
          alt="Banner"
          fill
          className="object-cover"
        />
      </div>
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 md:px-8 mt-4">
        <div className="flex items-end gap-4">
          <Avatar className="size-36 -mt-12 border-2 border-background shadow-sm ring-2 ring-background">
            {(() => {
              const owner = ((channel as Record<string, unknown>)?.owner as { username?: string; avatar?: string } | undefined) || undefined;
              const a = owner?.avatar;
              const u = owner?.username;
              const key = u || channel.customURL || slug;
              const defaultSrc = `https://i.pravatar.cc/100?u=${encodeURIComponent(key || "u")}`;
              const src = (() => {
                if (!a) return defaultSrc;
                if (a.startsWith("/uploads")) return `${backendBase}${a}`;
                if (a.startsWith("http://") || a.startsWith("https://") || a.startsWith("data:")) return a;
                return `/${a}`;
              })();
              return <AvatarImage alt="" src={src} />;
            })()}
            <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-500 text-white">
              {(channel.customURL || slug || "U")[0]?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <div className="text-2xl font-semibold">{channel.name}</div>
              {channel.isVerified ? (
                <Badge className="bg-blue-600">Verified</Badge>
              ) : null}
            </div>
            <div className="inline-flex items-center text-sm font-medium rounded-md px-2 py-0.5 bg-black/40 backdrop-blur-sm text-white shadow-sm">@{channel.customURL}</div>
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="default" className="px-2 py-1 flex items-center gap-1">
                <Users className="size-3" />{channel.followers}
              </Badge>
              <Badge variant="secondary" className="px-2 py-1 flex items-center gap-1">
                <Eye className="size-3" />{channel.totalViews}
              </Badge>
              <Badge variant="outline" className="px-2 py-1">{curViewers} viewers (peak {peakViewers})</Badge>
            </div>
        <div className="mt-3 flex gap-2">
          <Link
            href={`/watch?room=${encodeURIComponent(slug)}`}
            className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
          >
            Xem live
          </Link>
          <Link
            href="/dashboard/go-live"
            className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
          >
            Go Live
          </Link>
          <button
            type="button"
            className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
            onClick={() => setSubOpen(true)}
          >
            Subscribe
          </button>
          <button type="button" onClick={toggleFollow} disabled={saving} className="text-xs px-3 py-1 rounded-md border hover:bg-muted">
            {isFollowing ? "Bỏ theo dõi" : "Theo dõi"}
          </button>
              <Link
                href={`/channels/${encodeURIComponent(slug)}/followers`}
                className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
              >
                Followers
              </Link>
              <Link
                href={`/channels/${encodeURIComponent(slug)}/following`}
                className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
              >
                Following
              </Link>
            </div>
          </div>
        </div>
        <div className="mt-6">
          <div className="flex items-center gap-2 border-b px-1">
            <button type="button" className="h-9 px-3 rounded-t-md border-b-2 border-b-foreground">Giới thiệu</button>
            <button type="button" className="h-9 px-3 rounded-t-md text-muted-foreground hover:text-foreground">Video</button>
            <button type="button" className="h-9 px-3 rounded-t-md text-muted-foreground hover:text-foreground">Clips</button>
            <button type="button" className="h-9 px-3 rounded-t-md text-muted-foreground hover:text-foreground">Lịch phát</button>
          </div>
          <Card className="mt-2">
            <CardContent className="p-6 space-y-3">
              <div className="text-lg font-medium">Giới thiệu</div>
              <div className="text-sm text-muted-foreground">
                {channel.description || "Chưa có mô tả"}
              </div>
              <div className="flex flex-wrap gap-2">
                {channel.tags?.map((t) => (
                  <Badge key={t} variant="secondary">#{t}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card className="mt-4">
            <CardContent className="p-6 space-y-3">
              <div className="text-lg font-medium">Lịch phát</div>
              {schedLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="p-3 rounded border bg-muted animate-pulse h-16" />
                  ))}
                </div>
              ) : schedules.length === 0 ? (
                <div className="text-sm text-muted-foreground">Chưa có lịch phát</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  {schedules.slice(0, 8).map((s) => (
                    <div key={s._id} className="px-3 py-2 rounded border flex items-center justify-between">
                      <div className="min-w-0 mr-2">
                        <div className="font-medium truncate">{s.title || "Stream"}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          {s.scheduledStartTime ? new Date(s.scheduledStartTime).toLocaleString("vi-VN") : ""}
                        </div>
                      </div>
                      <Badge variant={s.status === "live" ? "default" : s.status === "scheduled" ? "secondary" : "outline"}>
                        {s.status?.toUpperCase?.() || "SCHEDULED"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          <Card className="mt-4">
            <CardContent className="p-6 space-y-3">
              <div className="text-lg font-medium">Bài viết</div>
              <div className="space-y-2">
                <Textarea
                  value={postText}
                  onChange={(e) => setPostText(e.target.value)}
                  placeholder="Chia sẻ điều gì đó..."
                />
              <div className="flex items-center gap-2">
                <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={onSelectImages} />
                <Button type="button" variant="outline" className="h-8" onClick={() => fileRef.current?.click()}>
                  <ImagePlus className="size-4 mr-1" />Ảnh
                </Button>
                <input ref={videoRef} type="file" accept="video/*" multiple className="hidden" onChange={onSelectVideos} />
                <Button type="button" variant="outline" className="h-8" onClick={() => videoRef.current?.click()}>
                  <ImagePlus className="size-4 mr-1" />Video
                </Button>
                <Button
                  type="button"
                  className="h-8"
                  onClick={submitPost}
                  disabled={!postText.trim() && imageFiles.length === 0 && videoFiles.length === 0}
                >
                  <Send className="size-4 mr-1" />Đăng
                </Button>
              </div>
              {imagePreviews.length ? (
                <div className="grid grid-cols-2 gap-2">
                  {imagePreviews.map((src, i) => (
                    <div key={i} className="relative rounded overflow-hidden border" style={{ aspectRatio: "4/3" }}>
                      <img src={src} alt="preview" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              ) : null}
              {videoPreviews.length ? (
                <div className="grid grid-cols-2 gap-2">
                  {videoPreviews.map((src, i) => (
                    <div key={i} className="relative rounded overflow-hidden border" style={{ aspectRatio: "16/9" }}>
                      <video src={src} controls className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="space-y-3">
              {posts.map((p) => (
                <div key={p.id} className="rounded border p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <Avatar className="size-8">
                        {p.author.avatar ? <AvatarImage alt="" src={p.author.avatar} /> : null}
                        <AvatarFallback>{p.author.username.slice(0, 1).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="text-sm font-medium">{p.author.username}</div>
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
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2 py-1 rounded bg-muted">{p.likes} lượt thích</span>
                      <span className="px-2 py-1 rounded bg-muted">{p.comments.length} bình luận</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button type="button" variant="outline" className="h-8" onClick={() => toggleLike(p.id)}>
                        <ThumbsUp className="size-4 mr-1" />{p.liked ? "Bỏ thích" : "Thích"}
                      </Button>
                      <Button type="button" variant="outline" className="h-8">
                        <MessageCircle className="size-4 mr-1" />Bình luận
                      </Button>
                      <Button type="button" variant="outline" className="h-8">
                        <Share2 className="size-4 mr-1" />Chia sẻ
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {p.comments.map((c) => (
                        <div key={c.id} className="flex items-start gap-2">
                          <Avatar className="size-6">
                            {c.user.avatar ? <AvatarImage alt="" src={c.user.avatar} /> : null}
                            <AvatarFallback>{c.user.username.slice(0, 1).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="text-xs font-medium">{c.user.username}</div>
                            <div className="text-xs text-muted-foreground">{new Date(c.createdAt).toLocaleString("vi-VN")}</div>
                            <div className="text-sm">{c.text}</div>
                          </div>
                        </div>
                      ))}
                      <div className="grid grid-cols-[1fr_auto] gap-2">
                        <Input
                          value={commentTexts[p.id] || ""}
                          onChange={(e) => setCommentTexts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                          placeholder="Viết bình luận"
                        />
                        <Button type="button" variant="outline" className="h-8" onClick={() => submitComment(p.id)}>
                          Gửi
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        {subOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50" onClick={() => { setSubOpen(false); setConfirm(false); }} />
            <Card className="relative z-10 w-full max-w-lg">
              <CardContent className="p-6 space-y-3">
                <div className="text-lg font-medium">Đăng ký theo dõi kênh</div>
                <div className="text-sm">Kênh: <Badge variant="secondary">{`@${channel?.customURL || slug}`}</Badge></div>
                <div className="text-sm">Số dư: <span className="font-medium">{new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(balance)}</span></div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {plans.map((p) => (
                    <Button key={p.id} type="button" variant={selected === p.id ? "default" : "outline"} className="h-9" onClick={() => setSelected(p.id)}>
                      {p.name} · {new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(p.amount)} · {p.durationDays} ngày
                    </Button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Input value={voucher} onChange={(e) => setVoucher(e.target.value)} placeholder="Mã giảm giá (ví dụ: GIAM10)" />
                  <Badge variant="secondary">Tùy chọn</Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => {
                      const plan = plans.find((p) => p.id === selected);
                      if (!plan) return;
                      let amt = plan.amount;
                      if (voucher.trim().toUpperCase() === "GIAM10") amt = Math.round(amt * 0.9);
                      if (amt <= 0) { toast.error("Số tiền không hợp lệ"); return; }
                      if (balance < amt) { toast.error("Số dư không đủ"); return; }
                      setConfirm(true);
                    }}
                  >
                    Xác nhận đăng ký
                  </Button>
                  <Button type="button" variant="outline" onClick={() => { setSubOpen(false); setConfirm(false); }}>Đóng</Button>
                </div>
                {confirm ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Bạn có chắc chắn?</span>
                    <Button
                      type="button"
                      onClick={() => {
                        const plan = plans.find((p) => p.id === selected);
                        if (!plan || !channelKey) return;
                        let amt = plan.amount;
                        if (voucher.trim().toUpperCase() === "GIAM10") amt = Math.round(amt * 0.9);
                        const b = balance - amt;
                        const now = new Date().getTime();
                        const expires = now + plan.durationDays * 24 * 60 * 60 * 1000;
                        const sub: ActiveSub = { planId: plan.id, planName: plan.name, amount: amt, start: now, expires, autoRenew: false };
                        try {
                          const h = JSON.parse(localStorage.getItem("app_wallet_tx") || "[]") as Tx[];
                          const tx: Tx = { id: crypto.randomUUID(), type: "subscription", amount: amt, note: `Plan: ${plan.name} · Channel: ${channelKey}`, date: now };
                          const nx = [tx, ...h].slice(0, 50);
                          localStorage.setItem("app_wallet_tx", JSON.stringify(nx));
                          localStorage.setItem("app_wallet_balance", String(b));
                          const ns: SubsMap = { ...subs, [channelKey]: sub };
                          localStorage.setItem("app_channel_subs", JSON.stringify(ns));
                        } catch {}
                        setBalance(b);
                        setSubs((prev) => ({ ...prev, [channelKey]: sub }));
                        setConfirm(false);
                        setSubOpen(false);
                        toast.success("Đã đăng ký gói " + plan.name + " cho @" + channelKey + " với " + new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amt));
                      }}
                    >
                      Đồng ý
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setConfirm(false)}>Hủy</Button>
                  </div>
                ) : null}
                {active ? (
                  <div className="mt-2 text-xs text-muted-foreground">Gói hiện tại: {active.planName} · Hết hạn {new Date(active.expires).toLocaleString("vi-VN")}</div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </div>
  );
}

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
import {
  Users,
  Eye,
  MessageCircle,
  ThumbsUp,
  Share2,
  ImagePlus,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useUserStore } from "@/stores/userStore";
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
  comments: Array<{
    id: string;
    user: { username: string; avatar?: string };
    text: string;
    createdAt: number;
  }>;
  visibility?: "public" | "private";
};

type BackendPost = {
  _id?: string;
  author?: { username?: string; displayName?: string; avatar?: string } | null;
  text?: string;
  attachments?: string[];
  createdAt?: string | number;
  likes?: number;
  likedBy?: Array<string>;
  comments?: Array<{
    _id?: string;
    user?:
      | { username?: string; displayName?: string; avatar?: string }
      | string;
    text?: string;
    createdAt?: string | number;
  }>;
  visibility?: "public" | "private";
};
type BackendComment = NonNullable<BackendPost["comments"]>[number];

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
    const base =
      (process.env.NEXT_PUBLIC_API_URL || "")
        .replace(/\/$/, "")
        .replace(/\/api$/, "") || "http://localhost:4000";
    return base;
  }, []);

  type ActiveSub = {
    planId: string;
    planName: string;
    amount: number;
    start: number;
    expires: number;
    autoRenew: boolean;
  };
  const plans = [
    { id: "vip100", name: "Gói 100k", amount: 100000, durationDays: 30 },
  ];
  const [balance, setBalance] = useState<number>(0);
  const [selected, setSelected] = useState<string>("vip100");
  const channelKey = (channel?.customURL || slug || "").trim();
  const [serverActive, setServerActive] = useState<ActiveSub | null>(null);
  const [subOpen, setSubOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [schedTitle, setSchedTitle] = useState("");
  const [schedDesc, setSchedDesc] = useState("");
  const [schedStart, setSchedStart] = useState<string>("");
  const [schedDuration, setSchedDuration] = useState<number>(60);
  const [confirm, setConfirm] = useState(false);
  type ScheduleItem = {
    _id: string;
    title?: string;
    description?: string;
    scheduledStartTime?: string;
    scheduledEndTime?: string;
    status?: string;
  };
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [schedLoading, setSchedLoading] = useState<boolean>(false);

  const [posts, setPosts] = useState<Post[]>([]);
  const [postText, setPostText] = useState("");
  const [postVisibility, setPostVisibility] = useState<"public" | "private">(
    "public"
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const imagePreviews = useMemo(
    () => imageFiles.map((f) => URL.createObjectURL(f)),
    [imageFiles]
  );
  const videoRef = useRef<HTMLInputElement>(null);
  const [videoFiles, setVideoFiles] = useState<File[]>([]);
  const videoPreviews = useMemo(
    () => videoFiles.map((f) => URL.createObjectURL(f)),
    [videoFiles]
  );
  const [commentTexts, setCommentTexts] = useState<Record<string, string>>({});
  const [showComments, setShowComments] = useState<Record<string, boolean>>({});
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editText, setEditText] = useState<string>("");
  const [editVisibility, setEditVisibility] = useState<"public" | "private">(
    "public"
  );
  const [posting, setPosting] = useState(false);
  const user = useUserStore((s) => s.user);
  const isOwner = useMemo(() => {
    const ownerUsername =
      (
        (channel as Record<string, unknown>)?.owner as
          | { username?: string }
          | undefined
      )?.username || "";
    return Boolean(user?.username) && user!.username === ownerUsername;
  }, [user?.username, (channel as Record<string, unknown>)?.owner]);
  const canPost = isAuthed && isOwner;

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/channels/@${encodeURIComponent(slug)}`);
        const ch = res.data?.data || res.data;
        setChannel(ch);
      } catch (e: unknown) {
        const status = (e as { response?: { status?: number } }).response
          ?.status;
        if (status === 404) {
          setError("Không tìm thấy kênh");
        } else {
          const msg =
            (e as { response?: { data?: { message?: string } } }).response?.data
              ?.message || "Không tải được kênh";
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
    (async () => {
      try {
        const w = await api.get("/wallet/me");
        const data = w.data?.data ?? w.data;
        const b = Number(data?.balance ?? 0);
        setBalance(isNaN(b) ? 0 : b);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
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
        const cid = (channel as Record<string, unknown>)?._id as
          | string
          | undefined;
        const s: BackendSub | null = Array.isArray(list)
          ? (list.find(
              (x: BackendSub) => getChannelId(x) === String(cid || "")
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
  }, [channel?._id]);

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
    const fetchPosts = async () => {
      if (!channel?._id) return;
      try {
        const res = await api.get(`/posts/channel/${channel._id}`);
        const items = res.data?.data || res.data;
        const mapped: Post[] = (Array.isArray(items) ? items : []).map(
          (p: BackendPost) => {
            const author = p?.author || {};
            let avatar = author?.avatar || "";
            if (
              avatar &&
              typeof avatar === "string" &&
              avatar.startsWith("/uploads")
            )
              avatar = `${backendBase}${avatar}`;
            const imgs: string[] = [];
            const vids: string[] = [];
            for (const a of Array.isArray(p?.attachments)
              ? p.attachments
              : []) {
              const full =
                typeof a === "string" && a.startsWith("/uploads")
                  ? `${backendBase}${a}`
                  : a;
              if (/\.(mp4|mov|webm|mkv)$/i.test(a)) vids.push(full as string);
              else imgs.push(full as string);
            }
            const likedBy = Array.isArray(p?.likedBy)
              ? p.likedBy.map(String)
              : [];
            const liked = user?.id ? likedBy.includes(String(user.id)) : false;
            const commentsArr: BackendComment[] = Array.isArray(p?.comments)
              ? (p.comments as BackendComment[])
              : [];
            const comments = commentsArr.map((c: BackendComment) => {
              const cu =
                typeof c?.user === "object"
                  ? (c.user as {
                      username?: string;
                      displayName?: string;
                      avatar?: string;
                    })
                  : ({} as {
                      username?: string;
                      displayName?: string;
                      avatar?: string;
                    });
              let cAvatar = cu?.avatar || "";
              if (
                cAvatar &&
                typeof cAvatar === "string" &&
                cAvatar.startsWith("/uploads")
              )
                cAvatar = `${backendBase}${cAvatar}`;
              return {
                id: (c?._id as string) || crypto.randomUUID(),
                user: {
                  username: cu?.username || "user",
                  avatar: cAvatar || undefined,
                },
                text: (c?.text as string) || "",
                createdAt: c?.createdAt
                  ? new Date(c.createdAt as number | string).getTime()
                  : Date.now(),
              };
            });
            return {
              id: p?._id || crypto.randomUUID(),
              author: {
                username:
                  author?.username || channel?.customURL || slug || "user",
                avatar: avatar || undefined,
              },
              content: p?.text || "",
              images: imgs,
              videos: vids,
              createdAt: p?.createdAt
                ? new Date(p.createdAt as number | string).getTime()
                : Date.now(),
              likes: p?.likes || likedBy.length || 0,
              liked,
              comments,
              visibility: (p?.visibility as "public" | "private") || "public",
            } as Post;
          }
        );
        setPosts(mapped);
      } catch {
        setPosts([]);
      }
    };
    fetchPosts();
  }, [channel?._id, channel?.customURL, backendBase, slug, user?.id]);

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
    if (!channel?._id) {
      toast.error("Không xác định được kênh");
      return;
    }
    if (!content && imageFiles.length === 0 && videoFiles.length === 0) return;
    if (!isAuthed) {
      toast.error("Vui lòng đăng nhập");
      return;
    }
    if (posting) return;
    try {
      setPosting(true);
      const fd = new FormData();
      fd.append("text", content);
      fd.append("visibility", postVisibility);
      for (const f of imageFiles) fd.append("attachments", f);
      for (const f of videoFiles) fd.append("attachments", f);
      const res = await api.post(`/posts/channel/${channel._id}`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const saved = res.data?.data || res.data;
      const author = saved?.author || {};
      let avatar = author?.avatar || "";
      if (avatar && typeof avatar === "string" && avatar.startsWith("/uploads"))
        avatar = `${backendBase}${avatar}`;
      const imgs: string[] = [];
      const vids: string[] = [];
      for (const a of Array.isArray(saved?.attachments)
        ? saved.attachments
        : []) {
        const full =
          typeof a === "string" && a.startsWith("/uploads")
            ? `${backendBase}${a}`
            : a;
        if (/\.(mp4|mov|webm|mkv)$/i.test(a)) vids.push(full as string);
        else imgs.push(full as string);
      }
      const likedBy = Array.isArray(saved?.likedBy)
        ? saved.likedBy.map(String)
        : [];
      const liked = user?.id ? likedBy.includes(String(user.id)) : false;
      const commentsArr: BackendComment[] = Array.isArray(saved?.comments)
        ? (saved.comments as BackendComment[])
        : [];
      const comments = commentsArr.map((c: BackendComment) => {
        const cu =
          typeof c?.user === "object"
            ? (c.user as {
                username?: string;
                displayName?: string;
                avatar?: string;
              })
            : ({} as {
                username?: string;
                displayName?: string;
                avatar?: string;
              });
        let cAvatar = cu?.avatar || "";
        if (
          cAvatar &&
          typeof cAvatar === "string" &&
          cAvatar.startsWith("/uploads")
        )
          cAvatar = `${backendBase}${cAvatar}`;
        return {
          id: (c?._id as string) || crypto.randomUUID(),
          user: {
            username: cu?.username || "user",
            avatar: cAvatar || undefined,
          },
          text: (c?.text as string) || "",
          createdAt: c?.createdAt
            ? new Date(c.createdAt as number | string).getTime()
            : Date.now(),
        };
      });
      const newPost: Post = {
        id: saved?._id || crypto.randomUUID(),
        author: {
          username: author?.username || channel?.customURL || slug || "user",
          avatar: avatar || undefined,
        },
        content: saved?.text ?? content,
        images: imgs,
        videos: vids,
        createdAt: saved?.createdAt
          ? new Date(saved.createdAt).getTime()
          : Date.now(),
        likes: saved?.likes || likedBy.length || 0,
        liked,
        comments,
      };
      setPosts((prev) => [newPost, ...prev]);
      setPostText("");
      setImageFiles([]);
      setVideoFiles([]);
      toast.success("Đăng bài viết thành công");
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { message?: string } } }).response?.data
          ?.message || "Đăng bài viết thất bại";
      toast.error(msg);
    } finally {
      setPosting(false);
    }
  };
  const toggleLike = async (id: string) => {
    if (!isAuthed) {
      toast.error("Vui lòng đăng nhập");
      return;
    }
    try {
      const post = posts.find((p) => p.id === id);
      if (!post) return;
      if (post.liked) {
        const res = await api.delete(`/posts/${id}/like`);
        const saved = res.data?.data || res.data;
        setPosts((prev) =>
          prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  liked: false,
                  likes: saved?.likes || Math.max(0, p.likes - 1),
                }
              : p
          )
        );
      } else {
        const res = await api.post(`/posts/${id}/like`);
        const saved = res.data?.data || res.data;
        setPosts((prev) =>
          prev.map((p) =>
            p.id === id
              ? { ...p, liked: true, likes: saved?.likes || p.likes + 1 }
              : p
          )
        );
      }
    } catch {
      toast.error("Không thể cập nhật lượt thích");
    }
  };
  const submitComment = async (id: string) => {
    const text = (commentTexts[id] || "").trim();
    if (!text) return;
    if (!isAuthed) {
      toast.error("Vui lòng đăng nhập");
      return;
    }
    try {
      const res = await api.post(`/posts/${id}/comments`, { text });
      const saved = res.data?.data || res.data;
      const author = saved?.author || {};
      let avatar = author?.avatar || "";
      if (avatar && typeof avatar === "string" && avatar.startsWith("/uploads"))
        avatar = `${backendBase}${avatar}`;
      const imgs: string[] = [];
      const vids: string[] = [];
      for (const a of Array.isArray(saved?.attachments)
        ? saved.attachments
        : []) {
        const full =
          typeof a === "string" && a.startsWith("/uploads")
            ? `${backendBase}${a}`
            : a;
        if (/\.(mp4|mov|webm|mkv)$/i.test(a as string))
          vids.push(full as string);
        else imgs.push(full as string);
      }
      const commentsArr: BackendComment[] = Array.isArray(saved?.comments)
        ? (saved.comments as BackendComment[])
        : [];
      const comments = commentsArr.map((c: BackendComment) => {
        const cu =
          typeof c?.user === "object"
            ? (c.user as {
                username?: string;
                displayName?: string;
                avatar?: string;
              })
            : ({} as {
                username?: string;
                displayName?: string;
                avatar?: string;
              });
        let cAvatar = cu?.avatar || "";
        if (
          cAvatar &&
          typeof cAvatar === "string" &&
          cAvatar.startsWith("/uploads")
        )
          cAvatar = `${backendBase}${cAvatar}`;
        return {
          id: (c?._id as string) || crypto.randomUUID(),
          user: {
            username: cu?.username || "user",
            avatar: cAvatar || undefined,
          },
          text: (c?.text as string) || "",
          createdAt: c?.createdAt
            ? new Date(c.createdAt as number | string).getTime()
            : Date.now(),
        };
      });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                author: {
                  username: author?.username || p.author.username,
                  avatar: avatar || p.author.avatar,
                },
                images: imgs,
                videos: vids,
                comments,
              }
            : p
        )
      );
      setCommentTexts((prev) => ({ ...prev, [id]: "" }));
      setShowComments((prev) => ({ ...prev, [id]: true }));
    } catch {
      toast.error("Không thể gửi bình luận");
    }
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
    if (!isAuthed) {
      toast.error("Vui lòng đăng nhập");
      return;
    }
    setSaving(true);
    try {
      if (isFollowing) {
        await api.delete(`/follows/${channel._id}`);
        setIsFollowing(false);
        setChannel((prev) =>
          prev
            ? { ...prev, followers: Math.max((prev.followers || 0) - 1, 0) }
            : prev
        );
      } else {
        await api.post(`/follows/${channel._id}`);
        setIsFollowing(true);
        setChannel((prev) =>
          prev ? { ...prev, followers: (prev.followers || 0) + 1 } : prev
        );
      }
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { message?: string } } }).response?.data
          ?.message || "Thao tác thất bại";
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
            if (
              b.startsWith("http://") ||
              b.startsWith("https://") ||
              b.startsWith("data:")
            )
              return b;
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
              const owner =
                ((channel as Record<string, unknown>)?.owner as
                  | { username?: string; avatar?: string }
                  | undefined) || undefined;
              const a = owner?.avatar;
              const u = owner?.username;
              const key = u || channel.customURL || slug;
              const defaultSrc = `https://i.pravatar.cc/100?u=${encodeURIComponent(
                key || "u"
              )}`;
              const src = (() => {
                if (!a) return defaultSrc;
                if (a.startsWith("/uploads")) return `${backendBase}${a}`;
                if (
                  a.startsWith("http://") ||
                  a.startsWith("https://") ||
                  a.startsWith("data:")
                )
                  return a;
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
            <div className="inline-flex items-center text-sm font-medium rounded-md px-2 py-0.5 bg-black/40 backdrop-blur-sm text-white shadow-sm">
              @{channel.customURL}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Badge
                variant="default"
                className="px-2 py-1 flex items-center gap-1"
              >
                <Users className="size-3" />
                {channel.followers}
              </Badge>
              <Badge
                variant="secondary"
                className="px-2 py-1 flex items-center gap-1"
              >
                <Eye className="size-3" />
                {channel.totalViews}
              </Badge>
              <Badge variant="outline" className="px-2 py-1">
                {curViewers} viewers (peak {peakViewers})
              </Badge>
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
              {isOwner ? (
                <button
                  type="button"
                  className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
                  onClick={() => setScheduleOpen(true)}
                >
                  Tạo lịch phát
                </button>
              ) : null}
              <button
                type="button"
                className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
                onClick={() => setSubOpen(true)}
              >
                Subscribe
              </button>
              <button
                type="button"
                onClick={toggleFollow}
                disabled={saving}
                className="text-xs px-3 py-1 rounded-md border hover:bg-muted"
              >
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
            <button
              type="button"
              className="h-9 px-3 rounded-t-md border-b-2 border-b-foreground"
            >
              Giới thiệu
            </button>
            <button
              type="button"
              className="h-9 px-3 rounded-t-md text-muted-foreground hover:text-foreground"
            >
              Video
            </button>
            <button
              type="button"
              className="h-9 px-3 rounded-t-md text-muted-foreground hover:text-foreground"
            >
              Clips
            </button>
            <button
              type="button"
              className="h-9 px-3 rounded-t-md text-muted-foreground hover:text-foreground"
            >
              Lịch phát
            </button>
          </div>
          <Card className="mt-2">
            <CardContent className="p-6 space-y-3">
              <div className="text-lg font-medium">Giới thiệu</div>
              <div className="text-sm text-muted-foreground">
                {channel.description || "Chưa có mô tả"}
              </div>
              <div className="flex flex-wrap gap-2">
                {channel.tags?.map((t) => (
                  <Badge key={t} variant="secondary">
                    #{t}
                  </Badge>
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
                    <div
                      key={i}
                      className="p-3 rounded border bg-muted animate-pulse h-16"
                    />
                  ))}
                </div>
              ) : schedules.length === 0 ? (
                <div className="text-sm text-muted-foreground">
                  Chưa có lịch phát
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  {schedules.slice(0, 8).map((s) => (
                    <div
                      key={s._id}
                      className="px-3 py-2 rounded border flex items-center justify-between"
                    >
                      <div className="min-w-0 mr-2">
                        <div className="font-medium truncate">
                          {s.title || "Stream"}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {s.scheduledStartTime
                            ? new Date(s.scheduledStartTime).toLocaleString(
                                "vi-VN"
                              )
                            : ""}
                        </div>
                      </div>
                      <Badge
                        variant={
                          s.status === "live"
                            ? "default"
                            : s.status === "scheduled"
                            ? "secondary"
                            : "outline"
                        }
                      >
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
                {canPost ? (
                  <>
                    <Textarea
                      value={postText}
                      onChange={(e) => setPostText(e.target.value)}
                      placeholder="Chia sẻ điều gì đó..."
                    />
                    <div className="flex items-center gap-2">
                      <input
                        id="image-input"
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={onSelectImages}
                      />
                      <label htmlFor="image-input" className="cursor-pointer">
                        <Button type="button" variant="outline" className="h-8">
                          <ImagePlus className="size-4 mr-1" />
                          Ảnh
                        </Button>
                      </label>
                      <input
                        id="video-input"
                        ref={videoRef}
                        type="file"
                        accept="video/*"
                        multiple
                        className="hidden"
                        onChange={onSelectVideos}
                      />
                      <label htmlFor="video-input" className="cursor-pointer">
                        <Button type="button" variant="outline" className="h-8">
                          <ImagePlus className="size-4 mr-1" />
                          Video
                        </Button>
                      </label>
                      <select
                        value={postVisibility}
                        onChange={(e) =>
                          setPostVisibility(
                            e.target.value as "public" | "private"
                          )
                        }
                        className="h-8 rounded-md border bg-background px-2 text-sm"
                      >
                        <option value="public">Công khai</option>
                        <option value="private">Chỉ hội viên</option>
                      </select>
                      <Button
                        type="button"
                        className="h-8"
                        onClick={submitPost}
                        disabled={
                          posting ||
                          (!postText.trim() &&
                            imageFiles.length === 0 &&
                            videoFiles.length === 0)
                        }
                      >
                        <Send className="size-4 mr-1" />
                        Đăng
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-muted-foreground">
                    Chỉ chủ kênh đã đăng nhập mới có thể đăng bài.
                  </div>
                )}
                {imagePreviews.length ? (
                  <div className="grid grid-cols-2 gap-2">
                    {imagePreviews.map((src, i) => (
                      <div
                        key={i}
                        className="relative rounded overflow-hidden border"
                        style={{ aspectRatio: "4/3" }}
                      >
                        <img
                          src={src}
                          alt="preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                ) : null}
                {videoPreviews.length ? (
                  <div className="grid grid-cols-2 gap-2">
                    {videoPreviews.map((src, i) => (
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
              </div>
              <div className="space-y-3">
                {posts.map((p) => (
                  <div key={p.id} className="rounded border p-3 space-y-2">
                    {p.visibility === "private" ? (
                      <div className="flex items-center gap-2">
                        <Badge variant="default">Chỉ hội viên</Badge>
                      </div>
                    ) : null}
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
                        {p.author.username}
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
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2 py-1 rounded bg-muted">
                        {p.likes} lượt thích
                      </span>
                      <span className="px-2 py-1 rounded bg-muted">
                        {p.comments.length} bình luận
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-8"
                      onClick={() => toggleLike(p.id)}
                    >
                      <ThumbsUp className="size-4 mr-1" />
                      {p.liked ? "Bỏ thích" : "Thích"}
                    </Button>
                    {isOwner ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="h-8"
                        onClick={() => {
                          setEditingPostId(p.id);
                          setEditText(p.content);
                          setEditVisibility(p.visibility || "public");
                        }}
                      >
                        Sửa bài viết
                      </Button>
                    ) : null}
                      <Button
                        type="button"
                        variant="outline"
                        className="h-8"
                        onClick={() =>
                          setShowComments((prev) => ({
                            ...prev,
                            [p.id]: !prev[p.id],
                          }))
                        }
                      >
                        <MessageCircle className="size-4 mr-1" />
                        Bình luận
                      </Button>
                      <Button type="button" variant="outline" className="h-8">
                        <Share2 className="size-4 mr-1" />
                        Chia sẻ
                      </Button>
                    </div>
                    {showComments[p.id] ? (
                      <div className="space-y-2">
                        {p.comments.map((c) => (
                          <div key={c.id} className="flex items-start gap-2">
                            <Avatar className="size-6">
                              {c.user.avatar ? (
                                <AvatarImage alt="" src={c.user.avatar} />
                              ) : null}
                              <AvatarFallback>
                                {c.user.username.slice(0, 1).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="text-xs font-medium">
                                {c.user.username}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {new Date(c.createdAt).toLocaleString("vi-VN")}
                              </div>
                              <div className="text-sm">{c.text}</div>
                            </div>
                          </div>
                        ))}
                        <div className="grid grid-cols-[1fr_auto] gap-2">
                          <Input
                            value={commentTexts[p.id] || ""}
                            onChange={(e) =>
                              setCommentTexts((prev) => ({
                                ...prev,
                                [p.id]: e.target.value,
                              }))
                            }
                            placeholder="Viết bình luận"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            className="h-8"
                            onClick={() => submitComment(p.id)}
                          >
                            Gửi
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        {subOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => {
                setSubOpen(false);
                setConfirm(false);
              }}
            />
            <Card className="relative z-10 w-full max-w-lg">
              <CardContent className="p-6 space-y-3">
                <div className="text-lg font-medium">Đăng ký theo dõi kênh</div>
                <div className="text-sm">
                  Kênh:{" "}
                  <Badge variant="secondary">{`@${
                    channel?.customURL || slug
                  }`}</Badge>
                </div>
                <div className="text-sm">
                  Số dư:{" "}
                  <span className="font-medium">
                    {new Intl.NumberFormat("vi-VN", {
                      style: "currency",
                      currency: "VND",
                    }).format(balance)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {plans.map((p) => (
                    <Button
                      key={p.id}
                      type="button"
                      variant={selected === p.id ? "default" : "outline"}
                      className="h-9"
                      onClick={() => setSelected(p.id)}
                    >
                      {p.name} ·{" "}
                      {new Intl.NumberFormat("vi-VN", {
                        style: "currency",
                        currency: "VND",
                      }).format(p.amount)}{" "}
                      · {p.durationDays} ngày
                    </Button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => {
                      const plan = plans.find((p) => p.id === selected);
                      if (!plan) return;
                      const amt = plan.amount;
                      if (amt <= 0) {
                        toast.error("Số tiền không hợp lệ");
                        return;
                      }
                      if (balance < amt) {
                        toast.error("Số dư không đủ");
                        return;
                      }
                      setConfirm(true);
                    }}
                  >
                    Xác nhận đăng ký
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSubOpen(false);
                      setConfirm(false);
                    }}
                  >
                    Đóng
                  </Button>
                </div>
                {confirm ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      Bạn có chắc chắn?
                    </span>
                    <Button
                      type="button"
                      onClick={async () => {
                        const plan = plans.find((p) => p.id === selected);
                        if (!plan || !channel) return;
                        const amt = plan.amount;
                        try {
                          const payload = {
                            channelId: (channel as Record<string, unknown>)
                              ?._id,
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
                          const b = Number(data?.balance ?? balance);
                          setBalance(isNaN(b) ? balance : b);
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
                          setConfirm(false);
                          setSubOpen(false);
                          toast.success(
                            "Đã đăng ký gói " +
                              plan.name +
                              " cho @" +
                              (channel?.customURL || slug) +
                              " với " +
                              new Intl.NumberFormat("vi-VN", {
                                style: "currency",
                                currency: "VND",
                              }).format(amt)
                          );
                        } catch (e: unknown) {
                          const msg =
                            (
                              e as {
                                response?: { data?: { message?: string } };
                              }
                            ).response?.data?.message || "Đăng ký thất bại";
                          toast.error(msg);
                        }
                      }}
                    >
                      Đồng ý
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirm(false)}
                    >
                      Hủy
                    </Button>
                  </div>
                ) : null}
                {serverActive ? (
                  <div className="mt-2 flex items-center justify-between rounded border px-3 py-2">
                    <div>
                      <div className="font-medium text-sm">
                        {serverActive.planName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Hết hạn:{" "}
                        {new Date(serverActive.expires).toLocaleString("vi-VN")}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="default">
                        {new Intl.NumberFormat("vi-VN", {
                          style: "currency",
                          currency: "VND",
                        }).format(serverActive.amount)}
                      </Badge>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={async () => {
                          try {
                            const cid = (channel as Record<string, unknown>)
                              ?._id as string | undefined;
                            if (!cid) return;
                            const res = await api.put(
                              `/wallet/subscriptions/${encodeURIComponent(
                                String(cid)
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
                            toast.success(
                              "Đã hủy tự gia hạn. Gói vẫn hoạt động đến hết hạn."
                            );
                          } catch (e: unknown) {
                            const msg =
                              (
                                e as {
                                  response?: { data?: { message?: string } };
                                }
                              ).response?.data?.message ||
                              "Hủy đăng ký thất bại";
                            toast.error(msg);
                          }
                        }}
                      >
                        Hủy đăng ký
                      </Button>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        ) : null}
        {editingPostId ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setEditingPostId(null)}
            />
            <Card className="relative z-10 w-full max-w-lg">
              <CardContent className="p-4 space-y-3">
                <div className="text-lg font-semibold">Sửa bài viết</div>
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="w-full h-32 rounded-md border p-2 text-sm"
                />
                <div className="flex items-center gap-2">
                  <span className="text-sm">Chế độ</span>
                  <select
                    value={editVisibility}
                    onChange={(e) =>
                      setEditVisibility(
                        e.target.value === "private" ? "private" : "public"
                      )
                    }
                    className="h-8 rounded-md border px-2 text-sm"
                  >
                    <option value="public">Public</option>
                    <option value="private">Private (Subscribers)</option>
                  </select>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-8"
                    onClick={() => setEditingPostId(null)}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="button"
                    className="h-8"
                    onClick={async () => {
                      try {
                        const id = editingPostId!;
                        const res = await api.put(`/posts/${id}`, {
                          text: editText,
                          visibility: editVisibility,
                        });
                        const saved = res.data?.data ?? res.data;
                        setPosts((prev) => {
                          return prev.map((pp) =>
                            pp.id === id
                              ? {
                                  ...pp,
                                  content: saved?.text || editText,
                                  visibility:
                                    saved?.visibility || editVisibility,
                                }
                              : pp
                          );
                        });
                        setEditingPostId(null);
                      } catch {}
                    }}
                  >
                    Lưu
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : null}
        {scheduleOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setScheduleOpen(false)}
            />
            <Card className="relative z-10 w-full max-w-lg">
              <CardContent className="p-6 space-y-3">
                <div className="text-lg font-medium">Tạo lịch phát</div>
                <div className="grid grid-cols-1 gap-2">
                  <Input
                    value={schedTitle}
                    onChange={(e) => setSchedTitle(e.target.value)}
                    placeholder="Tiêu đề"
                  />
                  <Textarea
                    value={schedDesc}
                    onChange={(e) => setSchedDesc(e.target.value)}
                    placeholder="Mô tả"
                  />
                  <Input
                    type="datetime-local"
                    value={schedStart}
                    onChange={(e) => setSchedStart(e.target.value)}
                  />
                  <Input
                    type="number"
                    min={15}
                    max={600}
                    value={String(schedDuration)}
                    onChange={(e) => setSchedDuration(Number(e.target.value))}
                    placeholder="Thời lượng (phút)"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    onClick={async () => {
                      if (!channel?._id) return;
                      if (!schedStart) {
                        toast.error("Chọn thời gian bắt đầu");
                        return;
                      }
                      try {
                        const payload = {
                          channel: channel._id,
                          title: schedTitle || "Stream",
                          description: schedDesc || "",
                          scheduledStartTime: new Date(
                            schedStart
                          ).toISOString(),
                          estimatedDuration: Number(schedDuration || 60),
                          category: channel.category || "other",
                          tags: channel.tags || [],
                          isPublic: true,
                        };
                        await api.post("/schedules", payload);
                        setScheduleOpen(false);
                        toast.success("Đã tạo lịch phát");
                        try {
                          setSchedLoading(true);
                          const res = await api.get(
                            `/schedules/channel/${channel._id}`
                          );
                          const d = res.data?.data || res.data;
                          const list = (d?.schedules || []) as ScheduleItem[];
                          setSchedules(list);
                        } finally {
                          setSchedLoading(false);
                        }
                      } catch (e: unknown) {
                        const msg =
                          (e as { response?: { data?: { message?: string } } })
                            .response?.data?.message || "Tạo lịch thất bại";
                        toast.error(msg);
                      }
                    }}
                  >
                    Tạo lịch
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setScheduleOpen(false)}
                  >
                    Đóng
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import Link from "next/link";
import { useAuthStore } from "@/stores/authStore";
import { useUserStore } from "@/stores/userStore";
import { toast } from "sonner";
import {
  Users,
  Eye,
  UserIcon,
  MessageCircle,
  ThumbsUp,
  Share2,
  ImagePlus,
  Send,
} from "lucide-react";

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
};

export default function MyChannelPage() {
  const token = useAuthStore((s) => s.token);
  const user = useUserStore((s) => s.user);
  const isAuthed = useMemo(() => Boolean(token), [token]);
  const backendBase = useMemo(() => {
    const base =
      (process.env.NEXT_PUBLIC_API_URL || "")
        .replace(/\/$/, "")
        .replace(/\/api$/, "") || "http://localhost:4000";
    return base;
  }, []);
  const [channel, setChannel] = useState<Channel | null>(null);
  const [loading, setLoading] = useState(true);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [showAvatarEditor, setShowAvatarEditor] = useState(false);
  const [showBannerEditor, setShowBannerEditor] = useState(false);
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
  };
  type BackendPost = {
    _id?: string;
    author?: {
      username?: string;
      displayName?: string;
      avatar?: string;
    } | null;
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
  };
  type BackendComment = NonNullable<BackendPost["comments"]>[number];
  const [posts, setPosts] = useState<Post[]>([]);
  const [postText, setPostText] = useState("");
  const [postVisibility, setPostVisibility] = useState<"public" | "private">(
    "public"
  );
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const imagePreviews = useMemo(
    () => imageFiles.map((f) => URL.createObjectURL(f)),
    [imageFiles]
  );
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
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [schedTitle, setSchedTitle] = useState("");
  const [schedDesc, setSchedDesc] = useState("");
  const [schedStart, setSchedStart] = useState<string>("");
  const [schedDuration, setSchedDuration] = useState<number>(60);

  useEffect(() => {
    const run = async () => {
      if (!isAuthed) return;
      try {
        const [meRes, profileRes, chRes] = await Promise.all([
          api.get("/auth/me"),
          api.get("/users/profile"),
          api.get("/channels/me"),
        ]);
        const meUser = meRes.data?.data?.user || meRes.data?.user;
        const profUser = profileRes.data?.data?.user || profileRes.data?.user;
        if (meUser) {
          useUserStore.getState().setUser({
            id: meUser.id,
            username: meUser.username,
            role: meUser.role,
            avatar: profUser?.avatar,
          });
        }
        const ch = chRes.data?.data || chRes.data;
        setChannel(ch);
      } catch (e: unknown) {
        const status = (
          e as { response?: { status?: number; data?: { message?: string } } }
        ).response?.status;
        if (status === 404) {
          setChannel(null);
        } else if (status === 401) {
          toast.error("Bạn cần đăng nhập để xem kênh của mình");
        } else {
          const msg =
            (e as { response?: { data?: { message?: string } } }).response?.data
              ?.message || "Không tải được kênh";
          toast.error(msg);
        }
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [isAuthed]);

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
              if (/\.(mp4|mov|webm|mkv)$/i.test(a as string))
                vids.push(full as string);
              else imgs.push(full as string);
            }
            const likedBy = Array.isArray(p?.likedBy)
              ? p.likedBy.map(String)
              : [];
            const liked = user?.id ? likedBy.includes(String(user.id)) : false;
            const commentsArr = Array.isArray(p?.comments)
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
                username: author?.username || user?.username || "you",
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
            } as Post;
          }
        );
        setPosts(mapped);
      } catch {
        setPosts([]);
      }
    };
    fetchPosts();
  }, [channel?._id, backendBase, user?.username, user?.id]);

  const onSelectImages = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    setImageFiles(files);
  };
  const onSelectVideos = (e: ChangeEvent<HTMLInputElement>) => {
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
        if (/\.(mp4|mov|webm|mkv)$/i.test(a as string))
          vids.push(full as string);
        else imgs.push(full as string);
      }
      const likedBy = Array.isArray(saved?.likedBy)
        ? saved.likedBy.map(String)
        : [];
      const liked = user?.id ? likedBy.includes(String(user.id)) : false;
      const commentsArr = Array.isArray(saved?.comments)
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
          username: author?.username || user?.username || "you",
          avatar: avatar || undefined,
        },
        content: saved?.text ?? content,
        images: imgs,
        videos: vids,
        createdAt: saved?.createdAt
          ? new Date(saved.createdAt as number | string).getTime()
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
      const commentsArr = Array.isArray(saved?.comments)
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

  if (!isAuthed) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center space-y-4">
            <div className="text-lg">
              Vui lòng đăng nhập để xem kênh của bạn
            </div>
            <div className="flex gap-2 justify-center">
              <Link href="/login">
                <Button variant="outline">Đăng nhập</Button>
              </Link>
              <Link href="/register">
                <Button>Đăng ký</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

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

  if (!channel) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Card className="w-full max-w-xl">
          <CardContent className="p-6 space-y-4 text-center">
            <div className="text-xl">Bạn chưa có kênh</div>
            <div className="text-muted-foreground">
              Tạo kênh để bắt đầu phát trực tiếp và xây dựng cộng đồng.
            </div>
            <Button asChild>
              <Link href="/channels/create">Tạo kênh</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen p-0">
        <div className="relative z-0 w-full h-48 sm:h-56 md:h-64 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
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
              if (b.startsWith("/")) return b;
              return `${backendBase}/${b}`;
            })()}
            alt="Banner"
            className="object-cover w-full h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/10 to-transparent" />
        </div>
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 md:px-8 -mt-16">
          <div className="flex items-end gap-4">
            <Avatar className="size-28 -mt-16 border-2 border-background shadow-sm ring-2 ring-background">
              {avatarPreview || user?.avatar ? (
                <AvatarImage
                  alt=""
                  src={(() => {
                    const s = (avatarPreview || user?.avatar) as string;
                    if (!s) return "";
                    return s.startsWith("/uploads") ? `${backendBase}${s}` : s;
                  })()}
                />
              ) : null}
              <AvatarFallback>
                {user?.username?.[0]?.toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="text-3xl font-semibold">{channel.name}</div>
                {channel.isVerified ? (
                  <Badge className="bg-blue-600">Verified</Badge>
                ) : null}
              </div>
              <div
                className="mt-1 inline-flex items-center text-sm font-medium rounded-full px-3 py-1 
  bg-white/10 backdrop-blur-md text-white 
  border border-white/20 shadow-lg shadow-black/20"
              >
                @{channel.customURL || user?.username}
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
              </div>
              <div className="mt-3 flex gap-2 flex-wrap">
                {(() => {
                  const slug =
                    channel.customURL || channel._id || user?.username || "";
                  return (
                    <>
                      <Button variant="outline" asChild className="h-8">
                        <Link
                          href={`/channels/${encodeURIComponent(
                            slug
                          )}/followers`}
                        >
                          Followers
                        </Link>
                      </Button>
                      <Button variant="outline" asChild className="h-8">
                        <Link
                          href={`/channels/${encodeURIComponent(
                            slug
                          )}/following`}
                        >
                          Following
                        </Link>
                      </Button>
                    </>
                  );
                })()}
                <Button
                  asChild
                  className="transition-transform hover:scale-[1.02] hover:shadow-sm"
                >
                  <Link href="/dashboard/go-live">Go Live</Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="transition-transform hover:scale-[1.02] hover:shadow-sm"
                  onClick={() => setScheduleOpen(true)}
                >
                  Tạo lịch phát
                </Button>
                <Button
                  variant="outline"
                  asChild
                  className="transition-transform hover:scale-[1.02] hover:shadow-sm"
                >
                  <Link href="#">Chỉnh sửa kênh</Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="transition-transform hover:scale-[1.02] hover:shadow-sm"
                  onClick={() => setShowBannerEditor((v) => !v)}
                >
                  Đổi banner
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="transition-transform hover:scale-[1.02] hover:shadow-sm"
                  onClick={() => setShowAvatarEditor((v) => !v)}
                >
                  Đổi avatar
                </Button>
              </div>
            </div>
          </div>
          {scheduleOpen ? (
            <Card className="mt-4">
              <CardContent className="p-4 space-y-3">
                <div className="text-sm font-medium">Tạo lịch phát</div>
                <div className="grid grid-cols-1 gap-2">
                  <input
                    value={schedTitle}
                    onChange={(e) => setSchedTitle(e.target.value)}
                    placeholder="Tiêu đề"
                    className="h-9 rounded-md border bg-background px-3 text-sm w-full"
                  />
                  <Textarea
                    value={schedDesc}
                    onChange={(e) => setSchedDesc(e.target.value)}
                    placeholder="Mô tả"
                  />
                  <input
                    type="datetime-local"
                    value={schedStart}
                    onChange={(e) => setSchedStart(e.target.value)}
                    className="h-9 rounded-md border bg-background px-3 text-sm w-full"
                  />
                  <input
                    type="number"
                    min={15}
                    max={600}
                    value={String(schedDuration)}
                    onChange={(e) => setSchedDuration(Number(e.target.value))}
                    placeholder="Thời lượng (phút)"
                    className="h-9 rounded-md border bg-background px-3 text-sm w-full"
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
                          category: "other",
                          tags: [],
                          isPublic: true,
                        };
                        await api.post("/schedules", payload);
                        setScheduleOpen(false);
                        toast.success("Đã tạo lịch phát");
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
          ) : null}
          {showAvatarEditor ? (
            <Card className="mt-4">
              <CardContent className="p-4 space-y-3">
                <div className="text-sm font-medium">Upload avatar từ máy</div>
                <div className="space-y-2">
                  <div className="text-sm font-medium">Hoặc upload từ máy</div>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      className="text-sm"
                      id="file-avatar"
                    />
                    <Button
                      type="button"
                      onClick={async () => {
                        try {
                          const el = document.getElementById(
                            "file-avatar"
                          ) as HTMLInputElement | null;
                          const file = el?.files?.[0];
                          if (!file) {
                            toast.error("Chưa chọn file");
                            return;
                          }
                          const fd = new FormData();
                          fd.append("avatar", file);
                          const res = await api.post("/users/avatar", fd);
                          const data = res.data?.data ?? res.data;
                          if (data?.avatar) {
                            const path = String(data.avatar);
                            setAvatarPreview(path);
                            useUserStore.getState().setUser({
                              id: user!.id,
                              username: user!.username,
                              role: user!.role,
                              avatar: path,
                            });
                            toast.success("Đã upload avatar");
                          }
                        } catch (e: unknown) {
                          const msg =
                            (
                              e as {
                                response?: { data?: { message?: string } };
                              }
                            ).response?.data?.message || "Upload thất bại";
                          toast.error(msg);
                        }
                      }}
                    >
                      Upload
                    </Button>
                  </div>
                </div>
                {avatarPreview ? (
                  <div className="mt-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={avatarPreview}
                      alt="avatar preview"
                      className="max-w-40 rounded-md"
                    />
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
          {showBannerEditor ? (
            <Card className="mt-4">
              <CardContent className="p-4 space-y-3">
                <div className="text-sm font-medium">
                  Upload banner kênh từ máy
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium">Hoặc upload từ máy</div>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      className="text-sm"
                      id="file-banner"
                    />
                    <Button
                      type="button"
                      onClick={async () => {
                        try {
                          if (!channel?._id) return;
                          const el = document.getElementById(
                            "file-banner"
                          ) as HTMLInputElement | null;
                          const file = el?.files?.[0];
                          if (!file) {
                            toast.error("Chưa chọn file");
                            return;
                          }
                          const fd = new FormData();
                          fd.append("banner", file);
                          const res = await api.post(
                            `/channels/${channel._id}/banner`,
                            fd
                          );
                          const data = res.data?.data ?? res.data;
                          if (data?.banner) {
                            const path = String(data.banner);
                            setChannel({
                              ...(channel as Channel),
                              banner: path,
                            });
                            toast.success("Đã upload banner");
                          }
                        } catch (e: unknown) {
                          const msg =
                            (
                              e as {
                                response?: { data?: { message?: string } };
                              }
                            ).response?.data?.message || "Upload thất bại";
                          toast.error(msg);
                        }
                      }}
                    >
                      Upload
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}
          <Card className="mt-6">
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
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="size-4" />
                  Followers
                </div>
                <div className="text-2xl font-semibold">
                  {channel.followers}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Eye className="size-4" />
                  Views
                </div>
                <div className="text-2xl font-semibold">
                  {channel.totalViews}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <UserIcon className="size-4" />
                  Trạng thái
                </div>
                <div className="text-2xl font-semibold">
                  {user?.role === "creator" ? "Streamer" : "User"}
                </div>
              </CardContent>
            </Card>
          </div>
          <Card className="mt-6">
            <CardContent className="p-6 space-y-3">
              <div className="text-lg font-medium">Bài viết</div>
              <div className="space-y-2">
                <Textarea
                  value={postText}
                  onChange={(e) => setPostText(e.target.value)}
                  placeholder="Chia sẻ điều gì đó..."
                />
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={onSelectImages}
                    id="post-images"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-8"
                    onClick={() => {
                      const el = document.getElementById(
                        "post-images"
                      ) as HTMLInputElement | null;
                      if (el) {
                        el.value = "";
                        el.click();
                      }
                    }}
                  >
                    <ImagePlus className="size-4 mr-1" />
                    Ảnh
                  </Button>
                  <input
                    type="file"
                    multiple
                    accept="video/*"
                    className="hidden"
                    onChange={onSelectVideos}
                    id="post-videos"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-8"
                    onClick={() => {
                      const el = document.getElementById(
                        "post-videos"
                      ) as HTMLInputElement | null;
                      if (el) {
                        el.value = "";
                        el.click();
                      }
                    }}
                  >
                    <ImagePlus className="size-4 mr-1" />
                    Video
                  </Button>
                  <select
                    value={postVisibility}
                    onChange={(e) =>
                      setPostVisibility(e.target.value as "public" | "private")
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
                {imagePreviews.length ? (
                  <div className="grid grid-cols-2 gap-2">
                    {imagePreviews.map((src, i) => (
                      <div
                        key={i}
                        className="relative rounded overflow-hidden border"
                        style={{ aspectRatio: "4/3" }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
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
                            {/* eslint-disable-next-line @next/next/no-img-element */}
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
                      <Button
                        type="button"
                        variant="outline"
                        className="h-8"
                        onClick={() => {
                          setEditingPostId(p.id);
                          setEditText(p.content);
                          setEditVisibility("public");
                        }}
                      >
                        Sửa bài viết
                      </Button>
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
                          <input
                            value={commentTexts[p.id] || ""}
                            onChange={(e) =>
                              setCommentTexts((prev) => ({
                                ...prev,
                                [p.id]: e.target.value,
                              }))
                            }
                            placeholder="Viết bình luận"
                            className="h-9 rounded-md border bg-background px-3 text-sm"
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
      </div>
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
                      setPosts((prev) =>
                        prev.map((pp) =>
                          pp.id === id
                            ? {
                                ...pp,
                                content: saved?.text || editText,
                                createdAt: pp.createdAt,
                              }
                            : pp
                        )
                      );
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
    </>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import Image from "next/image";
import Link from "next/link";
import { useAuthStore } from "@/stores/authStore";
import { useUserStore } from "@/stores/userStore";
import { toast } from "sonner";
import { Users, Eye, UserIcon, MessageCircle, ThumbsUp, Share2, ImagePlus, Send } from "lucide-react";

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
  const [channel, setChannel] = useState<Channel | null>(null);
  const [loading, setLoading] = useState(true);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [showAvatarEditor, setShowAvatarEditor] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string>("");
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
  const [posts, setPosts] = useState<Post[]>([]);
  const [postText, setPostText] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const imagePreviews = useMemo(() => imageFiles.map((f) => URL.createObjectURL(f)), [imageFiles]);
  const [videoFiles, setVideoFiles] = useState<File[]>([]);
  const videoPreviews = useMemo(() => videoFiles.map((f) => URL.createObjectURL(f)), [videoFiles]);
  const [commentTexts, setCommentTexts] = useState<Record<string, string>>({});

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
          setAvatarUrl(profUser?.avatar || "");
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
    if (!channel || !user) return;
    const now = Date.now();
    const demo: Post[] = [
      {
        id: crypto.randomUUID(),
        author: { username: user.username, avatar: user.avatar || undefined },
        content: "Xin chào mọi người! Đây là bài viết đầu tiên trên kênh.",
        images: [],
        videos: [],
        createdAt: now - 3600 * 1000,
        likes: 5,
        liked: false,
        comments: [
          { id: crypto.randomUUID(), user: { username: "viewer1" }, text: "Chúc kênh phát triển!", createdAt: now - 3500 * 1000 },
        ],
      },
    ];
    setPosts(demo);
  }, [channel, user]);

  const onSelectImages = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    setImageFiles(files);
  };
  const onSelectVideos = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 2);
    setVideoFiles(files);
  };
  const submitPost = () => {
    const content = postText.trim();
    if (!content && imageFiles.length === 0 && videoFiles.length === 0) return;
    const newPost: Post = {
      id: crypto.randomUUID(),
      author: { username: user?.username || "you", avatar: user?.avatar || undefined },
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
    setPosts((prev) => {
      return prev.map((p) =>
        p.id === id
          ? {
              ...p,
              liked: !p.liked,
              likes: p.liked ? Math.max(0, p.likes - 1) : p.likes + 1,
            }
          : p
      );
    });
  };
  const submitComment = (id: string) => {
    const text = (commentTexts[id] || "").trim();
    if (!text) return;
    const c = {
      id: crypto.randomUUID(),
      user: { username: user?.username || "you", avatar: user?.avatar || undefined },
      text,
      createdAt: Date.now(),
    };
    setPosts((prev) => {
      return prev.map((p) =>
        p.id === id ? { ...p, comments: [...p.comments, c] } : p
      );
    });
    setCommentTexts((prev) => ({ ...prev, [id]: "" }));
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
    <div className="min-h-screen p-0">
      <div className="relative z-0 w-full h-48 sm:h-56 md:h-64 overflow-hidden">
        <Image
          src={(() => {
            const b = channel.banner;
            if (!b) return "/default-banner.png";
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
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/10 to-transparent" />
      </div>
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 md:px-8 -mt-16">
        <div className="flex items-end gap-4">
          <Avatar className="size-28 -mt-16 border-2 border-background shadow-sm ring-2 ring-background">
            {avatarPreview || user?.avatar ? (
              <AvatarImage
                alt=""
                src={(avatarPreview || user?.avatar) as string}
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
            <div className="mt-1 inline-flex items-center text-sm font-medium rounded-full px-3 py-1 
  bg-white/10 backdrop-blur-md text-white 
  border border-white/20 shadow-lg shadow-black/20">
              @{channel.customURL || user?.username}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="default" className="px-2 py-1 flex items-center gap-1">
                <Users className="size-3" />{channel.followers}
              </Badge>
              <Badge variant="secondary" className="px-2 py-1 flex items-center gap-1">
                <Eye className="size-3" />{channel.totalViews}
              </Badge>
            </div>
            <div className="mt-3 flex gap-2 flex-wrap">
              {(() => {
                const slug = channel.customURL || channel._id || user?.username || "";
                return (
                  <>
                    <Button variant="outline" asChild className="h-8">
                      <Link href={`/channels/${encodeURIComponent(slug)}/followers`}>Followers</Link>
                    </Button>
                    <Button variant="outline" asChild className="h-8">
                      <Link href={`/channels/${encodeURIComponent(slug)}/following`}>Following</Link>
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
                onClick={() => setShowAvatarEditor((v) => !v)}
              >
                Đổi avatar
              </Button>
            </div>
          </div>
        </div>
        {showAvatarEditor ? (
          <Card className="mt-4">
            <CardContent className="p-4 space-y-3">
              <div className="text-sm font-medium">Cập nhật avatar (URL)</div>
              <div className="flex items-center gap-2">
                <input
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-9 rounded-md border bg-background px-3 text-sm w-full"
                />
                <Button
                  type="button"
                  onClick={async () => {
                    const v = (avatarUrl || "").trim();
                    if (
                      !v ||
                      !(v.startsWith("http://") || v.startsWith("https://"))
                    ) {
                      toast.error("Vui lòng nhập URL http(s) hợp lệ");
                      return;
                    }
                    try {
                      await api.put("/users/profile", { avatar: v });
                      setAvatarPreview(v);
                      useUserStore.getState().setUser({
                        id: user!.id,
                        username: user!.username,
                        role: user!.role,
                        avatar: v,
                      });
                      toast.success("Đã cập nhật avatar");
                    } catch (err) {
                      const resp = (
                        err as { response?: { data?: { message?: string } } }
                      ).response?.data;
                      toast.error(resp?.message || "Cập nhật avatar thất bại");
                    }
                  }}
                >
                  Lưu
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 8 }).map((_, i) => {
                  const url = `https://i.pravatar.cc/300?img=${i + 1}`;
                  return (
                    <button
                      key={url}
                      type="button"
                      className="relative size-12 rounded-full overflow-hidden border hover:scale-[1.03] transition-transform"
                      onClick={() => setAvatarUrl(url)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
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
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="size-4" />Followers</div>
              <div className="text-2xl font-semibold">{channel.followers}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><Eye className="size-4" />Views</div>
              <div className="text-2xl font-semibold">{channel.totalViews}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><UserIcon className="size-4" />Trạng thái</div>
              <div className="text-2xl font-semibold">{user?.role === "creator" ? "Streamer" : "User"}</div>
            </CardContent>
          </Card>
        </div>
        <Card className="mt-6">
          <CardContent className="p-6 space-y-3">
            <div className="text-lg font-medium">Bài viết</div>
          <div className="space-y-2">
            <Textarea value={postText} onChange={(e) => setPostText(e.target.value)} placeholder="Chia sẻ điều gì đó..." />
            <div className="flex items-center gap-2">
              <input type="file" multiple accept="image/*" className="hidden" onChange={onSelectImages} id="post-images" />
              <label htmlFor="post-images">
                <Button type="button" variant="outline" className="h-8"><ImagePlus className="size-4 mr-1" />Ảnh</Button>
              </label>
              <input type="file" multiple accept="video/*" className="hidden" onChange={onSelectVideos} id="post-videos" />
              <label htmlFor="post-videos">
                <Button type="button" variant="outline" className="h-8"><ImagePlus className="size-4 mr-1" />Video</Button>
              </label>
              <Button type="button" className="h-8" onClick={submitPost} disabled={!postText.trim() && imageFiles.length === 0 && videoFiles.length === 0}><Send className="size-4 mr-1" />Đăng</Button>
            </div>
            {imagePreviews.length ? (
              <div className="grid grid-cols-2 gap-2">
                {imagePreviews.map((src, i) => (
                  <div key={i} className="relative rounded overflow-hidden border" style={{ aspectRatio: "4/3" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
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
                        {/* eslint-disable-next-line @next/next/no-img-element */}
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
                    <Button type="button" variant="outline" className="h-8" onClick={() => toggleLike(p.id)}><ThumbsUp className="size-4 mr-1" />{p.liked ? "Bỏ thích" : "Thích"}</Button>
                    <Button type="button" variant="outline" className="h-8"><MessageCircle className="size-4 mr-1" />Bình luận</Button>
                    <Button type="button" variant="outline" className="h-8"><Share2 className="size-4 mr-1" />Chia sẻ</Button>
                  </div>
                  <div className="grid grid-cols-[1fr_auto] gap-2">
                    <input
                      value={commentTexts[p.id] || ""}
                      onChange={(e) => setCommentTexts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      placeholder="Viết bình luận"
                      className="h-9 rounded-md border bg-background px-3 text-sm"
                    />
                    <Button type="button" variant="outline" className="h-8" onClick={() => submitComment(p.id)}>Gửi</Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

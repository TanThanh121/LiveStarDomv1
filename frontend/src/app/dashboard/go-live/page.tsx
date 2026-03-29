"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import api from "@/lib/api";
import { toast } from "sonner";
import { useEffect, useState } from "react";

const CATEGORIES = [
  { value: "just_chatting", label: "Just Chatting" },
  { value: "music_singing", label: "Music & Singing" },
  { value: "art_drawing", label: "Art & Drawing" },
  { value: "food_cooking", label: "Food & Cooking" },
  { value: "travel_outdoors", label: "Travel & Outdoors" },
  { value: "science_technology", label: "Science & Technology" },
  { value: "education", label: "Education" },
  { value: "sports_fitness", label: "Sports & Fitness" },
  { value: "podcast_talk_show", label: "Podcast & Talk Show" },
  { value: "asmr", label: "ASMR" },
  { value: "entertainment", label: "Entertainment" },
  { value: "irl_life", label: "IRL Life" },
  { value: "movies_reaction", label: "Movies & Reaction" },
  { value: "beauty_fashion", label: "Beauty & Fashion" },
  { value: "gaming", label: "Gaming" },
  { value: "other", label: "Khác" },
];

const GAMING_SUBCATEGORIES = [
  { value: "fps", label: "FPS Games" },
  { value: "moba", label: "MOBA Games" },
  { value: "battle_royale", label: "Battle Royale" },
  { value: "action", label: "Action Games" },
  { value: "adventure", label: "Adventure Games" },
  { value: "rpg", label: "RPG Games" },
  { value: "strategy", label: "Strategy Games" },
  { value: "simulation", label: "Simulation Games" },
  { value: "sports", label: "Sports Games" },
  { value: "racing", label: "Racing Games" },
  { value: "horror", label: "Horror Games" },
  { value: "fighting", label: "Fighting Games" },
  { value: "indie", label: "Indie Games" },
  { value: "retro", label: "Retro Games" },
];

const formSchema = z.object({
  title: z.string().min(1),
  category: z.string().min(1),
  subCategory: z.string().optional(),
  description: z.string().optional(),
  tags: z.string().optional(),
});

export default function GoLive() {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      category: "gaming",
      subCategory: "",
      description: "",
      tags: "",
    },
  });
  const [isStreamer, setIsStreamer] = useState(false);
  const [streamKey, setStreamKey] = useState<string | null>(null);
  const [channelId, setChannelId] = useState<string | null>(null);
  const [channelError, setChannelError] = useState<string | null>(null);
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
  const [currentStreamId, setCurrentStreamId] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const me = await api.get("/users/profile");
        const u = me.data?.data?.user ?? me.data?.user;
        setIsStreamer(Boolean(u?.isStreamer));
        setStreamKey(u?.streamKey || null);
      } catch {}
      try {
        const ch = await api.get("/channels/me");
        const c = ch.data?.data ?? ch.data;
        setChannelId(c?._id || c?.id || null);
        setChannelError(null);
      } catch (e) {
        const resp = (e as { response?: { data?: { message?: string } } })
          .response?.data;
        setChannelError(resp?.message || "Bạn chưa có kênh");
      }
    })();
  }, []);

  const becomeStreamer = async () => {
    try {
      const res = await api.put("/users/streamer");
      const data = res.data?.data ?? res.data;
      setIsStreamer(Boolean(data?.isStreamer));
      setStreamKey(data?.streamKey || null);
      toast.success("Đã bật chế độ streamer");
    } catch {
      toast.error("Không bật được chế độ streamer");
    }
  };

  const rotateKey = async () => {
    try {
      const res = await api.post("/users/stream-key/rotate");
      const data = res.data?.data ?? res.data;
      setStreamKey(data?.streamKey || null);
      toast.success("Đã tạo stream key mới");
    } catch {
      toast.error("Không tạo được stream key");
    }
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      let cid = channelId;
      if (!cid) {
        try {
          const ch = await api.get("/channels/me");
          const c = ch.data?.data ?? ch.data;
          cid = c?._id || c?.id || null;
          if (!cid) {
            toast.error("Bạn chưa có kênh");
            return;
          }
          setChannelId(cid);
        } catch {
          toast.error("Bạn chưa có kênh");
          return;
        }
      }
      if (!isStreamer || !streamKey) {
        toast.error("Bật chế độ streamer và tạo stream key trước");
        return;
      }
      const payload = {
        title: values.title,
        description: values.description || "",
        category: values.category,
        subCategory:
          values.category === "gaming" && values.subCategory
            ? values.subCategory
            : undefined,
        tags: values.tags
          ? values.tags
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
        channel: cid,
        streamPath: `/live/${streamKey}`,
        streamKey: streamKey,
      };
      const res = await api.post("/streams", payload);
      const s = res.data?.data ?? res.data;
      setPlaybackUrl(s?.playbackUrl || null);
      setCurrentStreamId(s?._id || s?.id || null);
      if (thumbnailFile && (s?._id || s?.id)) {
        try {
          const fd = new FormData();
          fd.append("thumbnail", thumbnailFile);
          await api.post(`/streams/${s._id || s.id}/thumbnail`, fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          toast.success("Đã cập nhật thumbnail");
          setThumbnailFile(null);
          setThumbnailPreview(null);
        } catch (e) {
          void e;
          toast.error("Upload thumbnail thất bại");
        }
      }
      toast.success("Khởi tạo stream thành công");
    } catch (err) {
      const resp = (err as { response?: { data?: { message?: string } } })
        .response?.data;
      toast.error(resp?.message || "Lỗi khởi tạo stream");
    }
  };

  const updateMetadata = async () => {
    try {
      if (!currentStreamId) {
        toast.error("Chưa có stream đang chạy");
        return;
      }
      const v = form.getValues();
      const payload = {
        title: v.title,
        description: v.description || "",
        category: v.category,
        subCategory:
          v.category === "gaming" && v.subCategory ? v.subCategory : undefined,
        tags: v.tags
          ? v.tags
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
      };
      const res = await api.put(`/streams/${currentStreamId}`, payload);
      const s = res.data?.data ?? res.data;
      setPlaybackUrl(s?.playbackUrl || playbackUrl);
      toast.success("Đã cập nhật metadata stream");
    } catch (err) {
      const resp = (err as { response?: { data?: { message?: string } } })
        .response?.data;
      toast.error(resp?.message || "Cập nhật thất bại");
    }
  };

  const endCurrentStream = async () => {
    try {
      if (!currentStreamId) {
        toast.error("Chưa có stream đang chạy");
        return;
      }
      const res = await api.put(`/streams/${currentStreamId}/end`);
      const s = res.data?.data ?? res.data;
      setPlaybackUrl(s?.playbackUrl || null);
      toast.success("Đã kết thúc stream");
    } catch (err) {
      const resp = (err as { response?: { data?: { message?: string } } })
        .response?.data;
      toast.error(resp?.message || "Kết thúc thất bại");
    }
  };

  return (
    <div className="space-y-6 p-4">
      <div className="space-y-2">
        <div className="text-lg font-semibold">Trạng thái streamer</div>
        <div className="flex items-center gap-2">
          <Button
            variant={isStreamer ? "secondary" : "default"}
            onClick={becomeStreamer}
          >
            {isStreamer ? "Đã bật streamer" : "Bật chế độ streamer"}
          </Button>
          <Button variant="outline" onClick={rotateKey} disabled={!isStreamer}>
            Tạo/Rotate stream key
          </Button>
        </div>
        <div className="text-sm">
          Stream Server:{" "}
          <span className="font-mono">rtmp://localhost:1940/live</span>
        </div>
        <div className="text-sm">
          Stream Key:{" "}
          <span className="font-mono">{streamKey || "chưa có"}</span>
        </div>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4 max-w-xl"
        >
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tiêu đề</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Danh mục</FormLabel>
                <FormControl>
                  <select
                    className="h-9 rounded-md border bg-background px-3 text-sm"
                    value={field.value}
                    onChange={field.onChange}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </FormControl>
              </FormItem>
            )}
          />
          {form.watch("category") === "gaming" ? (
            <FormField
              control={form.control}
              name="subCategory"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Thể loại game</FormLabel>
                  <FormControl>
                    <select
                      className="h-9 rounded-md border bg-background px-3 text-sm"
                      value={field.value}
                      onChange={field.onChange}
                    >
                      <option value="">Chọn thể loại</option>
                      {GAMING_SUBCATEGORIES.map((g) => (
                        <option key={g.value} value={g.value}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </FormControl>
                </FormItem>
              )}
            />
          ) : null}
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Mô tả</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="tags"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tags (phân tách bằng dấu phẩy)</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
              </FormItem>
            )}
          />
          <div className="space-y-2">
            <div className="text-sm font-medium">Thumbnail</div>
            <div className="flex items-center gap-2">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setThumbnailFile(f);
                  if (!f) {
                    setThumbnailPreview(null);
                  } else {
                    const reader = new FileReader();
                    reader.onload = () =>
                      setThumbnailPreview(reader.result as string);
                    reader.readAsDataURL(f);
                  }
                }}
                className="h-9 rounded-md border bg-background px-3 text-sm"
              />
              {thumbnailPreview ? (
                <img
                  src={thumbnailPreview}
                  alt="thumbnail"
                  className="h-16 w-28 object-cover rounded border"
                />
              ) : null}
            </div>
          </div>
          <Button type="submit">Khởi tạo stream</Button>
        </form>
      </Form>

      {!channelId ? (
        <div className="space-y-3 border rounded-md p-4 max-w-xl">
          <div className="font-medium">Tạo kênh nhanh</div>
          {channelError ? (
            <div className="text-xs text-destructive">{channelError}</div>
          ) : null}
          <QuickCreateChannel
            onCreated={(id) => {
              setChannelId(id);
              toast.success("Tạo kênh thành công");
            }}
          />
        </div>
      ) : null}

      {playbackUrl ? (
        <div className="space-y-2">
          <div className="text-lg font-semibold">Phát lại</div>
          <div className="text-sm">
            HLS:{" "}
            <a
              className="text-primary"
              href={playbackUrl}
              target="_blank"
              rel="noreferrer"
            >
              {playbackUrl}
            </a>
          </div>
          <div className="text-xs text-muted-foreground">
            Phát bằng trang Watch:{" "}
            <a
              className="text-primary"
              href={`/watch?${
                playbackUrl ? `url=${encodeURIComponent(playbackUrl)}&` : ""
              }room=${encodeURIComponent(currentStreamId || "")}`}
            >
              mở player
            </a>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={updateMetadata}>
              Cập nhật metadata
            </Button>
            <Button variant="destructive" onClick={endCurrentStream}>
              End stream
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  if (!currentStreamId) {
                    toast.error("Chưa có stream đang chạy");
                    return;
                  }
                  if (!thumbnailFile) {
                    toast.info("Chọn file ảnh trước");
                    return;
                  }
                  const fd = new FormData();
                  fd.append("thumbnail", thumbnailFile);
                  await api.post(`/streams/${currentStreamId}/thumbnail`, fd, {
                    headers: { "Content-Type": "multipart/form-data" },
                  });
                  toast.success("Đã cập nhật thumbnail");
                  setThumbnailFile(null);
                  setThumbnailPreview(null);
                } catch (e) {
                  const resp = (
                    e as { response?: { data?: { message?: string } } }
                  ).response?.data;
                  toast.error(resp?.message || "Upload thumbnail thất bại");
                }
              }}
            >
              Cập nhật thumbnail
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function QuickCreateChannel({
  onCreated,
}: {
  onCreated: (id: string) => void;
}) {
  const schema = z.object({
    name: z.string().min(1),
    customURL: z.string().optional(),
    category: z.string().min(1),
    tags: z.string().optional(),
  });
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", customURL: "", category: "gaming", tags: "" },
  });
  const submit = async (v: z.infer<typeof schema>) => {
    try {
      const res = await api.post("/channels", {
        name: v.name,
        customURL: v.customURL || undefined,
        category: v.category,
        tags: v.tags
          ? v.tags
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
      });
      const c = res.data?.data ?? res.data;
      onCreated(c?._id || c?.id);
    } catch (e) {
      const resp = (e as { response?: { data?: { message?: string } } })
        .response?.data;
      toast.error(resp?.message || "Tạo kênh thất bại");
    }
  };
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-3">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tên kênh</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="customURL"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Đường dẫn kênh (tuỳ chọn)</FormLabel>
              <FormControl>
                <Input placeholder="vd: mychannel" {...field} />
              </FormControl>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Danh mục</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="tags"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tags (phân tách bằng dấu phẩy)</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
            </FormItem>
          )}
        />
        <Button type="submit" variant="outline">
          Tạo kênh
        </Button>
      </form>
    </Form>
  );
}

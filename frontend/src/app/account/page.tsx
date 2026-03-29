"use client";

import { useEffect, useState, useMemo } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useUserStore } from "@/stores/userStore";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

const profileSchema = z.object({
  displayName: z
    .string()
    .min(1, "Tên hiển thị bắt buộc")
    .max(50, "Tối đa 50 ký tự"),
  bio: z.string().max(500, "Tối đa 500 ký tự").optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(6, "Ít nhất 6 ký tự"),
  newPassword: z.string().min(6, "Ít nhất 6 ký tự"),
});

export default function AccountPage() {
  const token = useAuthStore((s) => s.token);
  const user = useUserStore((s) => s.user);
  const router = useRouter();
  const isAuthed = useMemo(() => Boolean(token), [token]);

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [accountInfo, setAccountInfo] = useState<{
    username: string;
    email: string;
    isStreamer?: boolean;
    streamKey?: string;
  } | null>(null);

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName: "", bio: "" },
  });

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });

  useEffect(() => {
    if (!isAuthed) {
      router.replace("/login");
      return;
    }
    const run = async () => {
      try {
        setLoadingProfile(true);
        const res = await api.get("/users/profile");
        const u = res.data?.data?.user ?? res.data?.user;
        profileForm.reset({
          displayName: u?.displayName || user?.username || "",
          bio: u?.bio || "",
        });
        setAccountInfo({
          username: u?.username || user?.username || "",
          email: u?.email || "",
          isStreamer: u?.isStreamer,
          streamKey: u?.streamKey,
        });
        useUserStore.getState().setUser({
          id: u?._id || user?.id || "",
          username: u?.username || user?.username || "",
          role: useUserStore.getState().user?.role ?? "viewer",
          avatar: u?.avatar || user?.avatar || null,
        });
      } catch (err) {
        void err;
        toast.error("Không tải được hồ sơ");
      } finally {
        setLoadingProfile(false);
      }
    };
    run();
  }, [
    isAuthed,
    profileForm,
    router,
    user?.id,
    user?.username,
    user?.avatar,
    user?.role,
  ]);

  useEffect(() => {
    if (!avatarFile) return;
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(avatarFile);
  }, [avatarFile]);

  const submitProfile = async (values: z.infer<typeof profileSchema>) => {
    try {
      setLoadingProfile(true);
      let updatedAvatar: string | null = null;
      if (avatarFile) {
        const fd = new FormData();
        fd.append("avatar", avatarFile);
        const up = await api.post("/users/avatar", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        const relative = up.data?.data?.avatar ?? up.data?.avatar;
        updatedAvatar = resolveAvatarSrc(relative);
        useUserStore.getState().setUser({
          id: useUserStore.getState().user?.id || "",
          username: useUserStore.getState().user?.username || "",
          role: useUserStore.getState().user?.role || "user",
          avatar: updatedAvatar || undefined,
        });
        setAvatarPreview(null);
        setAvatarFile(null);
      }
      const body = { displayName: values.displayName, bio: values.bio || "" };
      const res = await api.put("/users/profile", body);
      const u = res.data?.data?.user ?? res.data?.user;
      useUserStore.getState().setUser({
        id: u?._id || (useUserStore.getState().user?.id ?? ""),
        username: u?.username || (useUserStore.getState().user?.username ?? ""),
        role: useUserStore.getState().user?.role ?? "viewer",
        avatar: updatedAvatar ?? u?.avatar ?? null,
      });
      toast.success("Cập nhật hồ sơ thành công");
    } catch (err) {
      const resp = (err as { response?: { data?: { message?: string } } })
        .response?.data;
      toast.error(resp?.message || "Cập nhật thất bại");
    } finally {
      setLoadingProfile(false);
    }
  };

  const backendBase = useMemo(() => {
    const base =
      (process.env.NEXT_PUBLIC_API_URL || "")
        .replace(/\/$/, "")
        .replace(/\/api$/, "") || "http://localhost:4000";
    return base;
  }, []);

  const resolveAvatarSrc = (src?: string | null) => {
    if (!src) return "";
    if (src.startsWith("/uploads")) return `${backendBase}${src}`;
    return src;
  };

  const submitPassword = async (values: z.infer<typeof passwordSchema>) => {
    try {
      await api.put("/users/change-password", values);
      toast.success("Đổi mật khẩu thành công");
      passwordForm.reset();
    } catch (err) {
      const resp = (err as { response?: { data?: { message?: string } } })
        .response?.data;
      toast.error(resp?.message || "Đổi mật khẩu thất bại");
    }
  };

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Thông tin tài khoản</CardTitle>
            <CardDescription>Chi tiết đăng nhập và trạng thái</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-muted-foreground">Username</div>
                <div className="font-medium">
                  {accountInfo?.username || user?.username || ""}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Email</div>
                <div className="font-medium">{accountInfo?.email || ""}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Vai trò</div>
                <div className="font-medium">
                  {useUserStore.getState().user?.role || "viewer"}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Streamer</div>
                <div className="font-medium">
                  {accountInfo?.isStreamer ? "Đã bật" : "Chưa bật"}
                </div>
              </div>
              {accountInfo?.isStreamer && accountInfo.streamKey ? (
                <div className="sm:col-span-2">
                  <div className="text-sm text-muted-foreground">
                    Stream key
                  </div>
                  <div className="font-mono break-all text-sm">
                    {accountInfo.streamKey}
                  </div>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tài khoản</CardTitle>
            <CardDescription>Thông tin và hồ sơ cá nhân</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Avatar className="size-16">
                {avatarPreview || user?.avatar ? (
                  <AvatarImage
                    src={resolveAvatarSrc(
                      (avatarPreview || (user?.avatar as string)) as string
                    )}
                    alt="avatar"
                  />
                ) : null}
                <AvatarFallback>
                  {user?.username?.[0]?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                  className="h-9 rounded-md border bg-background px-3 text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    try {
                      if (!avatarFile) {
                        toast.info("Chọn file ảnh trước");
                        return;
                      }
                      const fd = new FormData();
                      fd.append("avatar", avatarFile);
                      const res = await api.post("/users/avatar", fd, {
                        headers: { "Content-Type": "multipart/form-data" },
                      });
                      const relative =
                        res.data?.data?.avatar ?? res.data?.avatar;
                      const full = resolveAvatarSrc(relative);
                      useUserStore.getState().setUser({
                        id: useUserStore.getState().user?.id || "",
                        username: useUserStore.getState().user?.username || "",
                        role: useUserStore.getState().user?.role || "user",
                        avatar: full,
                      });
                      setAvatarPreview(null);
                      setAvatarFile(null);
                      toast.success("Upload avatar thành công");
                    } catch (err) {
                      const resp = (
                        err as { response?: { data?: { message?: string } } }
                      ).response?.data;
                      toast.error(resp?.message || "Upload avatar thất bại");
                    }
                  }}
                >
                  Upload
                </Button>
              </div>
            </div>
            <Form {...profileForm}>
              <form
                onSubmit={profileForm.handleSubmit(submitProfile)}
                className="mt-4 space-y-4"
              >
                <FormField
                  control={profileForm.control}
                  name="displayName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tên hiển thị</FormLabel>
                      <FormControl>
                        <Input
                          className="transition-colors hover:bg-input/50"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={profileForm.control}
                  name="bio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Giới thiệu</FormLabel>
                      <FormControl>
                        <Textarea
                          className="transition-colors hover:bg-input/50"
                          rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    className="transition-transform hover:scale-[1.01] hover:shadow-sm"
                    disabled={loadingProfile}
                  >
                    Lưu thay đổi
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Đổi mật khẩu</CardTitle>
            <CardDescription>Cập nhật mật khẩu đăng nhập</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...passwordForm}>
              <form
                onSubmit={passwordForm.handleSubmit(submitPassword)}
                className="space-y-4"
              >
                <FormField
                  control={passwordForm.control}
                  name="currentPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mật khẩu hiện tại</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          className="transition-colors hover:bg-input/50"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={passwordForm.control}
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mật khẩu mới</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          className="transition-colors hover:bg-input/50"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="transition-transform hover:scale-[1.01] hover:shadow-sm"
                >
                  Đổi mật khẩu
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

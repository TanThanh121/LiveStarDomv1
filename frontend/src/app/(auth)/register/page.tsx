"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useUserStore } from "@/stores/userStore";
import { toast } from "sonner";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

const formSchema = z.object({
  username: z
    .string()
    .min(3, "Username ít nhất 3 ký tự")
    .max(30, "Username tối đa 30 ký tự")
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Chỉ gồm chữ, số và dấu gạch dưới (_), không dấu/không khoảng trắng"
    ),
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu ít nhất 6 ký tự"),
  displayName: z.string().max(50).optional(),
});

export default function Register() {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { username: "", email: "", password: "", displayName: "" },
  });
  const [showPassword, setShowPassword] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const router = useRouter();

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      const res = await api.post("/auth/register", values);
      const token: string = res.data?.data?.token ?? res.data?.token;
      const user = res.data?.data?.user ?? res.data?.user;
      if (token) {
        useAuthStore.getState().setToken(token);
      }
      if (user) {
        useUserStore
          .getState()
          .setUser({ id: user.id, username: user.username, role: user.role });
      }
      if (avatarFile) {
        try {
          const fd = new FormData();
          fd.append("avatar", avatarFile);
          const up = await api.post("/users/avatar", fd, { headers: { "Content-Type": "multipart/form-data" } });
          const relative = up.data?.data?.avatar ?? up.data?.avatar;
          const backendBase = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "").replace(/\/api$/, "") || "http://localhost:4000";
          const full = relative?.startsWith("/uploads") ? `${backendBase}${relative}` : relative;
          useUserStore.getState().setUser({ id: user?.id, username: user?.username, role: user?.role, avatar: full });
        } catch {}
      }
      toast.success("Đăng ký thành công");
      router.replace("/");
    } catch (err) {
      const resp = (
        err as unknown as {
          response?: {
            data?: { message?: string; errors?: { msg?: string }[] };
          };
        }
      )?.response?.data;
      const message =
        resp?.message || resp?.errors?.[0]?.msg || "Đăng ký thất bại";
      toast.error(message);
    }
  };

  useEffect(() => {
    if (!avatarFile) return;
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(avatarFile);
  }, [avatarFile]);

  const token = useAuthStore((s) => s.token);
  useEffect(() => {
    if (token) {
      document.cookie = `token=${token}; path=/; max-age=${
        7 * 24 * 60 * 60
      }; samesite=lax`;
    }
  }, [token]);

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <Card className="w-full max-w-md transition-all hover:shadow-md hover:border-ring">
        <CardHeader>
          <CardTitle>Đăng ký</CardTitle>
          <CardDescription>
            Tạo tài khoản mới để bắt đầu trải nghiệm.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tên người dùng</FormLabel>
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
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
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
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mật khẩu</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          className="transition-colors hover:bg-input/50 pr-10"
                          type={showPassword ? "text" : "password"}
                          {...field}
                        />
                        <button
                          type="button"
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground text-xs hover:text-foreground cursor-pointer"
                          onClick={() => setShowPassword((v) => !v)}
                        >
                          {showPassword ? "Ẩn" : "Hiện"}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="displayName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tên hiển thị (tuỳ chọn)</FormLabel>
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
              <div className="space-y-2">
                <div className="text-sm font-medium">Ảnh đại diện (tuỳ chọn)</div>
              <div className="flex items-center gap-2">
                <input type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files?.[0] || null)} className="h-9 rounded-md border bg-background px-3 text-sm" />
                <Button type="button" variant="outline" onClick={async () => {
                  try {
                    if (!avatarFile) { toast.info("Chọn file ảnh trước"); return; }
                    const fd = new FormData();
                    fd.append("avatar", avatarFile);
                    const up = await api.post("/users/avatar", fd, { headers: { "Content-Type": "multipart/form-data" } });
                    const relative = up.data?.data?.avatar ?? up.data?.avatar;
                    const backendBase = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "").replace(/\/api$/, "") || "http://localhost:4000";
                    const full = relative?.startsWith("/uploads") ? `${backendBase}${relative}` : relative;
                    useUserStore.getState().setUser({ id: useUserStore.getState().user?.id || "", username: useUserStore.getState().user?.username || "", role: useUserStore.getState().user?.role || "user", avatar: full });
                    toast.success("Upload avatar thành công");
                  } catch (e) {
                    const resp = (e as { response?: { data?: { message?: string } } }).response?.data;
                    toast.error(resp?.message || "Upload avatar thất bại");
                  }
                }}>Upload</Button>
              </div>
                {avatarPreview ? (
                  <div className="mt-2">
                    <Image src={avatarPreview} alt="preview" width={80} height={80} className="rounded-md object-cover border" />
                  </div>
                ) : null}
                <div className="text-xs text-muted-foreground">Bạn có thể cập nhật avatar sau tại trang Tài khoản.</div>
              </div>
              <Button
                type="submit"
                className="w-full transition-transform hover:scale-[1.01] hover:shadow-sm"
              >
                Đăng ký
              </Button>
            </form>
          </Form>
          <div className="mt-4 text-sm text-muted-foreground">
            Đã có tài khoản?{" "}
            <Link className="text-primary hover:underline" href="/login">
              Đăng nhập
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

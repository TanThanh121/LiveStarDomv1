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
import { useRouter } from "next/navigation";

const formSchema = z.object({
  login: z.string().min(1, "Nhập email hoặc username"),
  password: z.string().min(6, "Mật khẩu ít nhất 6 ký tự"),
});

export default function Login() {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { login: "", password: "" },
  });
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<"password" | "otp">("password");
  const router = useRouter();

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (mode === "otp") {
      toast.info("Đăng nhập OTP sẽ khả dụng khi backend sẵn sàng");
      return;
    }
    try {
      const res = await api.post("/auth/login", {
        login: values.login,
        password: values.password,
      });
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
      toast.success("Đăng nhập thành công");
      router.replace("/");
    } catch (err) {
      void err;
      toast.error("Đăng nhập thất bại");
    }
  };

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
          <CardTitle>Đăng nhập</CardTitle>
          <CardDescription>
            Chào mừng trở lại. Vui lòng đăng nhập để tiếp tục.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex gap-2 text-sm">
            <button type="button" className={`h-8 px-3 rounded-md border ${mode === "password" ? "bg-foreground text-background" : "bg-background"}`} onClick={() => setMode("password")}>Mật khẩu</button>
            <button type="button" className={`h-8 px-3 rounded-md border ${mode === "otp" ? "bg-foreground text-background" : "bg-background"}`} onClick={() => setMode("otp")}>OTP Email</button>
          </div>
          <div className="mb-3 text-right text-xs">
            <button type="button" className="text-primary hover:underline" onClick={() => toast.info("Quên mật khẩu sẽ khả dụng khi backend sẵn sàng")}>Quên mật khẩu?</button>
          </div>
          {mode === "password" ? (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="login"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email hoặc Username</FormLabel>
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
                <Button
                  type="submit"
                  className="w-full transition-transform hover:scale-[1.01] hover:shadow-sm"
                >
                  Đăng nhập
                </Button>
              </form>
            </Form>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="text-sm mb-1">Email</div>
                <Input className="transition-colors hover:bg-input/50" placeholder="email@example.com" />
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" className="transition-transform hover:scale-[1.01] hover:shadow-sm" onClick={() => toast.info("Gửi OTP sẽ khả dụng khi backend sẵn sàng")}>Gửi mã OTP</Button>
              </div>
              <div>
                <div className="text-sm mb-1">Mã OTP</div>
                <Input className="transition-colors hover:bg-input/50" placeholder="Nhập mã OTP" />
              </div>
              <Button type="button" className="w-full transition-transform hover:scale-[1.01] hover:shadow-sm" onClick={() => toast.info("Đăng nhập OTP sẽ khả dụng khi backend sẵn sàng")}>Đăng nhập bằng OTP</Button>
            </div>
          )}
          <div className="mt-4 text-sm text-muted-foreground">
            Chưa có tài khoản?{" "}
            <Link className="text-primary hover:underline" href="/register">
              Đăng ký
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

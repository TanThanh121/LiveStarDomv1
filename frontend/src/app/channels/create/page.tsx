"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "sonner";
import Image from "next/image";
import { useRef, useState } from "react";

const schema = z.object({
  name: z
    .string()
    .min(3, "Tên kênh ít nhất 3 ký tự")
    .max(50, "Tối đa 50 ký tự"),
  description: z
    .string()
    .max(1000, "Tối đa 1000 ký tự")
    .optional()
    .or(z.literal("")),
  banner: z
    .string()
    .refine(
      (v) =>
        !v ||
        v.startsWith("http://") ||
        v.startsWith("https://") ||
        v.startsWith("data:"),
      "Banner phải là URL http(s) hoặc data URL"
    )
    .optional()
    .or(z.literal("")),
  category: z.enum(["gaming", "irl", "music", "creative", "esports", "other"], {
    required_error: "Chọn danh mục",
    invalid_type_error: "Danh mục không hợp lệ",
  }),
  tags: z.string().optional().or(z.literal("")),
  customURL: z
    .string()
    .regex(/^[a-z0-9_-]+$/, "Chỉ chữ thường, số, _ và -")
    .optional()
    .or(z.literal("")),
});

export default function CreateChannelPage() {
  const token = useAuthStore((s) => s.token);
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      description: "",
      banner: "",
      category: "other",
      tags: "",
      customURL: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof schema>) => {
    try {
      const body = {
        name: values.name,
        description: values.description || undefined,
        banner: values.banner || undefined,
        category: values.category,
        tags: (values.tags || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        customURL: values.customURL || undefined,
      };
      const res = await api.post("/channels", body);
      const ch = res.data?.data || res.data;
      toast.success("Tạo kênh thành công");
      const next = ch?.customURL
        ? `/channels/${ch.customURL}`
        : `/channels/${ch?._id}`;
      router.replace(next);
    } catch (err) {
      const resp = (err as { response?: { data?: { message?: string } } })
        .response?.data;
      toast.error(resp?.message || "Tạo kênh thất bại");
    }
  };

  const onPickBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Ảnh banner tối đa 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      form.setValue("banner", dataUrl, { shouldValidate: true });
      setBannerPreview(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  if (!token) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center space-y-4">
            <div className="text-lg">Vui lòng đăng nhập để tạo kênh</div>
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

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <Card className="w-full max-w-2xl transition-all hover:shadow-md hover:border-ring">
        <CardHeader>
          <CardTitle>Tạo kênh</CardTitle>
          <CardDescription>
            Thiết lập kênh của bạn theo phong cách Twitch.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="grid grid-cols-1 gap-4"
            >
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tên kênh</FormLabel>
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
                name="customURL"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Custom URL</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="ví dụ: thanhtinh_"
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
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Danh mục</FormLabel>
                    <FormControl>
                      <select
                        className="h-9 rounded-md border bg-background px-3 text-sm transition-colors hover:bg-input/50"
                        value={field.value}
                        onChange={field.onChange}
                      >
                        <option value="gaming">Gaming</option>
                        <option value="irl">IRL</option>
                        <option value="music">Music</option>
                        <option value="creative">Creative</option>
                        <option value="esports">Esports</option>
                        <option value="other">Other</option>
                      </select>
                    </FormControl>
                    <FormMessage />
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
                      <Input
                        placeholder="valorant, highlight"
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
                name="banner"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Banner</FormLabel>
                    <FormControl>
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="https://..."
                          className="transition-colors hover:bg-input/50"
                          {...field}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          className="transition-transform hover:scale-[1.02] hover:shadow-sm"
                          onClick={() => fileRef.current?.click()}
                        >
                          Chọn ảnh
                        </Button>
                        <input
                          ref={fileRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={onPickBanner}
                        />
                      </div>
                    </FormControl>
                    {bannerPreview || field.value ? (
                      <div className="relative mt-2 w-full h-32 rounded-md overflow-hidden">
                        <Image
                          src={(bannerPreview || field.value) as string}
                          alt="Banner preview"
                          fill
                          className="object-cover"
                        />
                      </div>
                    ) : null}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mô tả</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={4}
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
                className="w-full transition-transform hover:scale-[1.01] hover:shadow-sm"
              >
                Tạo kênh
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

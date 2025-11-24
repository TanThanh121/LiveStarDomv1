'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import api from '@/lib/api';
import { toast } from 'sonner';

const formSchema = z.object({
  title: z.string().min(1),
  category: z.string(),
  thumbnail: z.string().optional(),
});

export default function GoLive() {
  const form = useForm<z.infer<typeof formSchema>>({ resolver: zodResolver(formSchema) });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      await api.post('/streams/go-live', values);
      toast.success('Stream đã khởi tạo');
    } catch (err) {
      toast.error('Lỗi');
    }
  };

  return (
    <div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField control={form.control} name="title" render={({ field }) => (
            <FormItem>
              <FormLabel>Tiêu đề</FormLabel>
              <FormControl><Input {...field} /></FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="category" render={({ field }) => (
            <FormItem>
              <FormLabel>Danh mục</FormLabel>
              <FormControl><Input {...field} /></FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="thumbnail" render={({ field }) => (
            <FormItem>
              <FormLabel>Thumbnail URL</FormLabel>
              <FormControl><Input {...field} /></FormControl>
            </FormItem>
          )} />
          <Button type="submit">Go Live</Button>
        </form>
      </Form>
      <div className="mt-4">
        Hướng dẫn OBS: Sử dụng stream key [your_key] và server URL rtmp://server/live
      </div>
    </div>
  );
}
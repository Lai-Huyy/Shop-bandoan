'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api/errors';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { restaurantsService } from '@/services/restaurants.service';
import type { Restaurant } from '@/types/restaurant';

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nhập tên nhà hàng.')
    .max(150, 'Tối đa 150 ký tự.'),
  slug: z
    .string()
    .trim()
    .max(180, 'Tối đa 180 ký tự.')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Dùng chữ thường không dấu, số và dấu gạch nối.',
    ),
  address: z
    .string()
    .trim()
    .min(1, 'Nhập địa chỉ.')
    .max(500, 'Tối đa 500 ký tự.'),
  phone: z.string().trim().max(20, 'Tối đa 20 ký tự.'),
  imageUrl: z
    .string()
    .trim()
    .max(2048, 'URL quá dài.')
    .refine(
      (v) => !v || (/^https?:\/\//i.test(v) && URL.canParse(v)),
      'Nhập đường dẫn http hoặc https hợp lệ.',
    ),
  description: z.string().trim().max(5000, 'Tối đa 5.000 ký tự.'),
  isActive: z.boolean(),
});
const fields = [
  ['name', 'Tên nhà hàng'],
  ['slug', 'Đường dẫn (ví dụ: bep-nha)'],
  ['address', 'Địa chỉ'],
  ['phone', 'Điện thoại'],
  ['imageUrl', 'Đường dẫn ảnh'],
  ['description', 'Mô tả'],
] as const;

export function RestaurantForm({
  restaurant,
  onClose,
}: {
  restaurant?: Restaurant;
  onClose(): void;
}) {
  const client = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: restaurant?.name ?? '',
      slug: restaurant?.slug ?? '',
      address: restaurant?.address ?? '',
      phone: restaurant?.phone ?? '',
      imageUrl: restaurant?.imageUrl ?? '',
      description: restaurant?.description ?? '',
      isActive: restaurant?.isActive ?? true,
    },
  });
  const save = useMutation({
    mutationFn: (values: z.infer<typeof schema>) => {
      const payload = {
        ...values,
        phone: values.phone || null,
        description: values.description || null,
        imageUrl: values.imageUrl || null,
      };
      return restaurant
        ? restaurantsService.update(restaurant.id, payload)
        : restaurantsService.create(payload);
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['restaurants'] });
      if (restaurant)
        void client.invalidateQueries({
          queryKey: ['restaurant', restaurant.id],
        });
      toast.success(restaurant ? 'Đã cập nhật nhà hàng.' : 'Đã thêm nhà hàng.');
      onClose();
    },
    onError: (e) =>
      toast.error(
        e instanceof ApiError && e.statusCode === 409
          ? 'Đường dẫn đã được sử dụng.'
          : 'Không lưu được nhà hàng. Hãy kiểm tra các trường và thử lại.',
      ),
  });
  return (
    <form
      noValidate
      onSubmit={handleSubmit((v) => save.mutate(v))}
      className="grid gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-2"
    >
      <h2 className="text-lg font-semibold sm:col-span-2">
        {restaurant ? 'Sửa nhà hàng' : 'Thêm nhà hàng'}
      </h2>
      {fields.map(([key, label]) => (
        <label key={key} className="space-y-1 text-sm font-medium">
          <span>
            {label}
            {['name', 'address', 'slug'].includes(key) ? ' *' : ''}
          </span>
          {key === 'description' ? (
            <Textarea {...register(key)} />
          ) : (
            <Input
              type={
                key === 'phone' ? 'tel' : key === 'imageUrl' ? 'url' : 'text'
              }
              {...register(key)}
            />
          )}
          {errors[key] && (
            <span role="alert" className="text-destructive">
              {errors[key].message}
            </span>
          )}
        </label>
      ))}
      <label className="flex items-center gap-2">
        <input type="checkbox" {...register('isActive')} />
        Đang hoạt động
      </label>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={save.isPending}
          onClick={onClose}
        >
          Hủy
        </Button>
        <Button disabled={save.isPending}>
          {save.isPending ? 'Đang lưu…' : 'Lưu nhà hàng'}
        </Button>
      </div>
    </form>
  );
}

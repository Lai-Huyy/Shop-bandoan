'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { EmptyState } from '@/components/common/empty-state';
import { LoadingState } from '@/components/common/loading-state';
import { Card, CardContent } from '@/components/ui/card';
import { restaurantsService } from '@/services/restaurants.service';
import { RestaurantList } from './restaurant-list';

export function RestaurantDetail() {
  const id = useSearchParams().get('id');
  const query = useQuery({
    queryKey: ['restaurant', id],
    queryFn: () => restaurantsService.getById(encodeURIComponent(id ?? '')),
    enabled: Boolean(id),
  });
  if (!id) return <RestaurantList />;
  const restaurant = query.data;
  return (
    <section className="space-y-4">
      <Link href="/restaurant" className="inline-block text-sm underline">
        ← Tất cả nhà hàng
      </Link>
      {query.isLoading ? (
        <LoadingState label="Đang tải nhà hàng" />
      ) : !restaurant ? (
        <EmptyState
          title="Không tìm thấy nhà hàng"
          description="Nhà hàng có thể không còn trong danh sách."
        />
      ) : (
        <Card>
          <CardContent className="space-y-4 break-words pt-6">
            {restaurant.imageUrl &&
              /^https?:\/\//i.test(restaurant.imageUrl) && (
                <Image
                  unoptimized
                  width={800}
                  height={400}
                  className="max-h-72 w-full rounded-xl object-cover"
                  src={restaurant.imageUrl}
                  alt={restaurant.name}
                />
              )}
            <h2 className="text-2xl font-semibold">{restaurant.name}</h2>
            <p>{restaurant.isActive ? 'Đang hoạt động' : 'Tạm ngừng'}</p>
            <p>Địa chỉ: {restaurant.address}</p>
            {restaurant.phone && (
              <p>
                Điện thoại:{' '}
                <a className="underline" href={'tel:' + restaurant.phone}>
                  {restaurant.phone}
                </a>
              </p>
            )}
            {restaurant.description && (
              <p className="whitespace-pre-line text-muted-foreground">
                {restaurant.description}
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}

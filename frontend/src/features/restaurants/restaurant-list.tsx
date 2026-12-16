'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/common/empty-state';
import { restaurantsService } from '@/services/restaurants.service';
import type { Restaurant } from '@/types/restaurant';
import { RestaurantForm } from './restaurant-form';

export function RestaurantList({ manage = false }: { manage?: boolean }) {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<Restaurant | 'new' | null>(null);
  const list = useQuery({
    queryKey: ['restaurants', search, page],
    queryFn: () =>
      restaurantsService.list({ page, limit: 10, search: search || undefined }),
  });
  const remove = useMutation({
    mutationFn: restaurantsService.remove,
    onSuccess: (_, id) => {
      if (page > 1 && list.data?.items.length === 1) setPage(page - 1);
      void client.invalidateQueries({ queryKey: ['restaurants'] });
      client.removeQueries({ queryKey: ['restaurant', id] });
      toast.success('Đã xóa nhà hàng.');
    },
    onError: () => toast.error('Không thể xóa nhà hàng.'),
  });
  if (manage && editor)
    return (
      <RestaurantForm
        restaurant={editor === 'new' ? undefined : editor}
        onClose={() => setEditor(null)}
      />
    );
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <form
          className="flex flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(
              String(new FormData(e.currentTarget).get('search')).trim(),
            );
          }}
        >
          <Input
            name="search"
            defaultValue={search}
            maxLength={100}
            aria-label="Tìm nhà hàng"
            placeholder="Tên hoặc đường dẫn"
            type="search"
          />
          <Button type="submit" variant="outline">
            Tìm
          </Button>
        </form>
        {manage && (
          <Button onClick={() => setEditor('new')}>Thêm nhà hàng</Button>
        )}
      </div>
      {list.isLoading ? (
        <Skeleton className="h-44" />
      ) : list.isError ? (
        <EmptyState
          title="Không tải được nhà hàng"
          description="Kiểm tra kết nối và thử lại."
          action={<Button onClick={() => void list.refetch()}>Thử lại</Button>}
        />
      ) : !list.data?.items.length ? (
        <EmptyState
          title={search ? 'Không tìm thấy nhà hàng' : 'Chưa có nhà hàng'}
          description={
            search ? 'Thử từ khóa khác.' : 'Danh sách sẽ xuất hiện tại đây.'
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.data.items.map((r) => (
            <article
              key={r.id}
              className="min-w-0 space-y-3 rounded-2xl border bg-card p-5"
            >
              <p className="text-sm text-muted-foreground">
                {r.isActive ? 'Đang hoạt động' : 'Tạm ngừng'}
              </p>
              <h2 className="break-words text-lg font-semibold">
                <Link
                  href={'/restaurant?id=' + r.id}
                  className="hover:underline"
                >
                  {r.name}
                </Link>
              </h2>
              <p className="break-words text-sm">{r.address}</p>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href={'/restaurant?id=' + r.id}>Chi tiết</Link>
                </Button>
                {manage && (
                  <>
                    <Button size="sm" onClick={() => setEditor(r)}>
                      Sửa
                    </Button>
                    <ConfirmDialog
                      title="Xóa nhà hàng?"
                      description={
                        'Nhà hàng ' +
                        r.name +
                        ' sẽ không còn xuất hiện trong danh sách.'
                      }
                      confirmLabel="Xóa"
                      trigger={
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={remove.isPending}
                        >
                          Xóa
                        </Button>
                      }
                      onConfirm={() => remove.mutateAsync(r.id)}
                    />
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {list.data && (
        <Pagination
          page={page}
          totalPages={list.data.meta.totalPages}
          onPageChange={setPage}
        />
      )}
    </section>
  );
}

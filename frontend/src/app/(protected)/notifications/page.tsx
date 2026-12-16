'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/page-header';
import { EmptyState } from '@/components/common/empty-state';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthContext } from '@/providers/auth-provider';
import { notificationsService } from '@/services/notifications.service';

export default function NotificationsPage() {
  const { user } = useAuthContext();
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const key = ['notifications', user?.id];
  const list = useQuery({
    queryKey: [...key, page],
    queryFn: () => notificationsService.list(page),
    enabled: !!user,
    refetchOnMount: 'always',
  });
  const read = useMutation({
    mutationFn: notificationsService.markRead,
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
    onError: () => toast.error('Không cập nhật được trạng thái đã đọc.'),
  });
  const data = list.data;
  return (
    <section className="space-y-5">
      <PageHeader
        title="Thông báo"
        description={
          data ? data.unreadCount + ' thông báo chưa đọc' : undefined
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={list.isFetching}
              onClick={() => void list.refetch()}
            >
              <RefreshCw size={16} />
              Làm mới
            </Button>
            <Button
              disabled={!data?.unreadCount || read.isPending}
              onClick={() => read.mutate(null)}
            >
              <CheckCheck size={16} />
              Đọc tất cả
            </Button>
          </div>
        }
      />
      {list.isLoading ? (
        <Skeleton className="h-48" />
      ) : list.isError ? (
        <EmptyState
          title="Không tải được thông báo"
          description="Nhấn Làm mới để thử lại."
        />
      ) : !data?.items.length ? (
        <EmptyState
          title="Chưa có thông báo"
          description="Các cập nhật mới về đơn hàng sẽ xuất hiện tại đây."
        />
      ) : (
        <>
          {data.items.map((item) => (
            <article
              key={item.id}
              className={
                'flex gap-3 rounded-2xl border p-4 ' +
                (item.isRead ? 'bg-card' : 'border-primary/40 bg-primary/5')
              }
            >
              <Bell
                aria-hidden
                className={
                  item.isRead ? 'text-muted-foreground' : 'text-primary'
                }
                size={20}
              />
              <div className="min-w-0 flex-1 space-y-2 break-words">
                <h2 className="font-semibold">
                  {item.title}
                  {!item.isRead && (
                    <span className="ml-2 text-xs">• Chưa đọc</span>
                  )}
                </h2>
                <p className="text-sm">{item.content}</p>
                <time
                  className="block text-xs text-muted-foreground"
                  dateTime={item.createdAt}
                >
                  {new Date(item.createdAt).toLocaleString('vi-VN')}
                </time>
                <div className="flex flex-wrap items-center gap-3">
                  {item.orderId && (
                    <Link
                      className="text-sm underline"
                      href={'/orders/' + item.orderId}
                      onClick={() => {
                        if (!item.isRead) read.mutate(item.id);
                      }}
                    >
                      Xem đơn hàng
                    </Link>
                  )}
                  {!item.isRead && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={read.isPending}
                      onClick={() => read.mutate(item.id)}
                    >
                      Đánh dấu đã đọc
                    </Button>
                  )}
                </div>
              </div>
            </article>
          ))}
          <Pagination
            page={page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </section>
  );
}

'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/common/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { adminNavigation } from '@/constants/navigation';
import { OrderStatistics } from '@/features/admin-orders/order-statistics';
import { OrderStatusBadge } from '@/features/orders/order-status';
import { ordersService } from '@/services/orders.service';

export default function AdminDashboardPage() {
  const summary = useQuery({
    queryKey: ['admin-orders-summary'],
    queryFn: ordersService.adminSummary,
  });
  const recent = useQuery({
    queryKey: ['admin-orders', 'recent'],
    queryFn: () =>
      ordersService.adminList({ page: 1, limit: 5, sort: 'newest' }),
  });
  return (
    <section className="space-y-6">
      <PageHeader
        title="Tổng quan cửa hàng"
        description="Thống kê toàn thời gian · Doanh thu chỉ tính các đơn đã giao."
        action={
          <Button
            variant="outline"
            disabled={summary.isFetching || recent.isFetching}
            onClick={() => {
              void summary.refetch();
              void recent.refetch();
            }}
          >
            <RefreshCw size={16} />
            Làm mới
          </Button>
        }
      />
      {summary.isError ? (
        <p role="alert">Không tải được thống kê. Hãy thử làm mới.</p>
      ) : (
        <OrderStatistics data={summary.data} isLoading={summary.isLoading} />
      )}
      <nav
        aria-label="Quản lý cửa hàng"
        className="grid grid-cols-2 gap-3 md:grid-cols-3"
      >
        {adminNavigation
          .filter((item) => item.href !== '/admin')
          .map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 rounded-xl border bg-card p-4 font-medium hover:border-primary"
            >
              <Icon className="text-primary" size={20} />
              {label}
            </Link>
          ))}
      </nav>
      <section className="rounded-2xl border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Đơn mới nhất</h2>
          <Link className="text-sm underline" href="/admin/orders">
            Xem tất cả
          </Link>
        </div>
        {recent.isLoading ? (
          <Skeleton className="mt-4 h-28" />
        ) : recent.isError ? (
          <p role="alert">Không tải được đơn hàng.</p>
        ) : recent.data?.items.length ? (
          recent.data.items.map((order) => (
            <article
              key={order.id}
              className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3"
            >
              <div>
                <p className="break-all font-medium">{order.orderNumber}</p>
                <time
                  className="text-sm text-muted-foreground"
                  dateTime={order.createdAt}
                >
                  {new Date(order.createdAt).toLocaleString('vi-VN')}
                </time>
              </div>
              <OrderStatusBadge status={order.status} />
              <strong>
                {Number(order.totalAmount).toLocaleString('vi-VN')} ₫
              </strong>
            </article>
          ))
        ) : (
          <EmptyState
            title="Chưa có đơn hàng"
            description="Đơn mới sẽ xuất hiện tại đây."
          />
        )}
      </section>
    </section>
  );
}

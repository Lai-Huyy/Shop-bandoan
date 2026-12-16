import {
  ClipboardList,
  DollarSign,
  PackageCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import type { AdminOrderSummary } from '@/types/order';

export function OrderStatistics({
  data,
  isLoading,
}: {
  data?: AdminOrderSummary;
  isLoading: boolean;
}) {
  const cards = data
    ? [
        { label: 'Tổng đơn', value: data.totalOrders, icon: ClipboardList },
        {
          label: 'Chờ xác nhận',
          value: data.pendingOrders,
          icon: PackageCheck,
        },
        { label: 'Đang giao', value: data.shippingOrders, icon: Truck },
        { label: 'Đã giao', value: data.deliveredOrders, icon: PackageCheck },
        { label: 'Đã hủy', value: data.cancelledOrders, icon: XCircle },
        {
          label: 'Doanh thu đã giao',
          value: `${Number(data.deliveredRevenue).toLocaleString('vi-VN')} ₫`,
          icon: DollarSign,
        },
      ]
    : [];
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
      {isLoading
        ? Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-24" />
          ))
        : cards.map((card) => (
            <article
              key={card.label}
              className="rounded-2xl border bg-card p-4 shadow-sm transition hover:-translate-y-0.5"
            >
              <card.icon className="h-5 w-5 text-primary" />
              <p className="mt-3 text-xl font-bold">{card.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{card.label}</p>
            </article>
          ))}
    </div>
  );
}

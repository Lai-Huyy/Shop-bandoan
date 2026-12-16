import type { Order, OrderStatus, Prisma } from '../../../generated/prisma';

const titles: Record<OrderStatus, string> = {
  PENDING: 'Đã tiếp nhận đơn hàng',
  CONFIRMED: 'Đơn hàng đã được xác nhận',
  PREPARING: 'Cửa hàng đang chuẩn bị đơn',
  READY_FOR_PICKUP: 'Đơn hàng đã sẵn sàng để lấy',
  OUT_FOR_DELIVERY: 'Đơn hàng đang được giao',
  DELIVERED: 'Đã giao hàng',
  CANCELLED: 'Đơn hàng đã hủy',
};

export function orderNotification(
  order: Pick<Order, 'id' | 'userId' | 'status' | 'orderNumber'>,
): Prisma.NotificationUncheckedCreateInput {
  return {
    userId: order.userId,
    type: 'ORDER_STATUS',
    title: titles[order.status],
    content: 'Mã đơn: ' + order.orderNumber,
    metadata: { orderId: order.id },
  };
}

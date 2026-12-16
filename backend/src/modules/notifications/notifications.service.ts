import { Injectable, NotFoundException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { NotificationsRepository } from './notifications.repository';
import type {
  NotificationsQueryDto,
  NotificationsPageDto,
} from './dto/notifications.dto';

@Injectable()
export class NotificationsService {
  constructor(private readonly repository: NotificationsRepository) {}
  async list(
    userId: string,
    { page, limit }: NotificationsQueryDto,
  ): Promise<NotificationsPageDto> {
    const [rows, totalItems, unreadCount] = await this.repository.list(
      userId,
      (page - 1) * limit,
      limit,
    );
    const items = rows.map(({ metadata, ...item }) => {
      const orderId =
        item.type === 'ORDER_STATUS' &&
        metadata &&
        typeof metadata === 'object' &&
        !Array.isArray(metadata)
          ? metadata.orderId
          : null;
      return {
        ...item,
        orderId:
          typeof orderId === 'string' && isUUID(orderId) ? orderId : null,
      };
    });
    return {
      items,
      unreadCount,
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.ceil(totalItems / limit),
      },
    };
  }
  async read(userId: string, id?: string) {
    const updated = await this.repository.markRead(userId, id);
    if (updated === null) throw new NotFoundException('Notification not found');
    return { updated };
  }
}

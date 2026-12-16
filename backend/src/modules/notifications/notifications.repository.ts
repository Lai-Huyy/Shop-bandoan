import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class NotificationsRepository {
  constructor(private readonly prisma: PrismaService) {}
  list(userId: string, skip: number, take: number) {
    const where = { userId };
    return this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        skip,
        take,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          title: true,
          content: true,
          type: true,
          createdAt: true,
          isRead: true,
          metadata: true,
        },
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { ...where, isRead: false } }),
    ]);
  }
  async markRead(userId: string, id?: string) {
    const where = { userId, ...(id ? { id } : {}) };
    const { count } = await this.prisma.notification.updateMany({
      where: { ...where, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    if (
      id &&
      !count &&
      !(await this.prisma.notification.findFirst({
        where,
        select: { id: true },
      }))
    )
      return null;
    return count;
  }
}

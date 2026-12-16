import { NotFoundException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsRepository } from './notifications.repository';

describe('Notifications', () => {
  const notification = {
    updateMany: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
  };
  const repo = new NotificationsRepository({
    notification,
    $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
  } as never);
  const service = new NotificationsService(repo);
  beforeEach(() => jest.resetAllMocks());
  it('scopes the page and both counts to the owner, exposing only the order link', async () => {
    const orderId = '6822046c-d5df-4659-8028-79cdf345d872';
    notification.findMany.mockResolvedValue([
      { type: 'ORDER_STATUS', metadata: { orderId, private: 'hidden' } },
    ]);
    notification.count.mockResolvedValueOnce(11).mockResolvedValueOnce(3);
    const result = await service.list('owner', { page: 2, limit: 10 });
    expect(notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'owner' },
        skip: 10,
        take: 10,
      }),
    );
    expect(notification.count).toHaveBeenCalledWith({
      where: { userId: 'owner', isRead: false },
    });
    expect(result.items).toEqual([{ type: 'ORDER_STATUS', orderId }]);
    expect(result.meta.totalPages).toBe(2);
    expect(result.unreadCount).toBe(3);
  });
  it('does not disclose foreign records or overwrite a previous read time', async () => {
    notification.updateMany.mockResolvedValue({ count: 0 });
    notification.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'mine' });
    await expect(service.read('owner', 'foreign')).rejects.toThrow(
      NotFoundException,
    );
    expect(notification.findFirst).toHaveBeenCalledWith({
      where: { id: 'foreign', userId: 'owner' },
      select: { id: true },
    });
    await expect(service.read('owner', 'mine')).resolves.toEqual({
      updated: 0,
    });
  });
  it('marks only unread records for this user', async () => {
    notification.updateMany.mockResolvedValue({ count: 2 });
    await expect(service.read('owner')).resolves.toEqual({ updated: 2 });
    expect(notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'owner', isRead: false } }),
    );
  });
});

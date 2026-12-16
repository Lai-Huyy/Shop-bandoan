import { apiClient, getApiData } from '@/lib/api/client';
import type { PaginationMeta } from '@/types/api';

interface NotificationPage {
  items: {
    id: string;
    title: string;
    content: string;
    type: 'SYSTEM' | 'PROMOTION' | 'ORDER_STATUS';
    createdAt: string;
    isRead: boolean;
    orderId: string | null;
  }[];
  meta: PaginationMeta;
  unreadCount: number;
}
export const notificationsService = {
  list: (page: number) =>
    getApiData<NotificationPage>(
      apiClient.get('/notifications', { params: { page, limit: 10 } }),
    ),
  markRead: (id: string | null) =>
    getApiData<{ updated: number }>(
      apiClient.patch(
        id ? '/notifications/' + id + '/read' : '/notifications/read-all',
      ),
    ),
};

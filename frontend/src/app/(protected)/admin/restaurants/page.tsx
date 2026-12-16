import { PageHeader } from '@/components/common/page-header';
import { RestaurantList } from '@/features/restaurants/restaurant-list';

export default function AdminRestaurantsPage() {
  return (
    <section className="space-y-6">
      <PageHeader
        title="Quản lý nhà hàng"
        description="Cập nhật thông tin liên hệ và tình trạng hoạt động."
      />
      <RestaurantList manage />
    </section>
  );
}

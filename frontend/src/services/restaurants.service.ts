import { apiClient, getApiData } from '@/lib/api/client';
import type {
  Restaurant,
  RestaurantInput,
  RestaurantListQuery,
  RestaurantListResponse,
} from '@/types/restaurant';

export const restaurantsService = {
  create: (data: RestaurantInput) =>
    getApiData<Restaurant>(apiClient.post('/restaurants', data)),
  update: (id: string, data: RestaurantInput) =>
    getApiData<Restaurant>(apiClient.patch('/restaurants/' + id, data)),
  remove: (id: string) =>
    getApiData<{ message: string }>(apiClient.delete('/restaurants/' + id)),
  list(query: RestaurantListQuery = {}): Promise<RestaurantListResponse> {
    return getApiData(apiClient.get('/restaurants', { params: query }));
  },

  getById(id: string): Promise<Restaurant> {
    return getApiData(apiClient.get(`/restaurants/${id}`));
  },
};

import type { OrderStatus } from '@/types';

export const STATUS_ICONS: Record<OrderStatus, string> = {
  pending: 'schedule',
  confirmed: 'thumb_up',
  processing: 'inventory_2',
  shipped: 'local_shipping',
  delivered: 'home',
  cancelled: 'cancel',
};

export const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: 'orange-9',
  confirmed: 'blue-8',
  processing: 'deep-purple-6',
  shipped: 'teal-7',
  delivered: 'green-8',
  cancelled: 'red-8',
};

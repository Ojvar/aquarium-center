import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { AquariumDesign, CustomerInfo, Order, PriceLine } from '@/types';
import { orderRepository } from '@/services';
import { createOrderNumber } from '@/utils/id';
import { deepClone } from '@/utils/clone';

export const useOrdersStore = defineStore('orders', () => {
  const orders = ref<Order[]>([]);

  async function refresh(): Promise<void> {
    orders.value = await orderRepository.list();
  }

  /** Mock checkout — persists the order locally and returns it. */
  async function submit(
    customer: CustomerInfo,
    design: AquariumDesign,
    lines: PriceLine[],
    total: number,
  ): Promise<Order> {
    const order: Order = {
      id: createOrderNumber(),
      createdAt: new Date().toISOString(),
      status: 'submitted',
      customer: { ...customer },
      design,
      lines: deepClone(lines),
      total,
    };
    await orderRepository.save(order);
    await refresh();
    return order;
  }

  return { orders, refresh, submit };
});

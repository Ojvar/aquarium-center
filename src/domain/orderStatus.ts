import type { OrderStatus } from '@/types';

export const ORDER_FLOW: readonly OrderStatus[] = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
export const ALL_STATUSES: readonly OrderStatus[] = [...ORDER_FLOW, 'cancelled'];

export const TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function isTerminal(status: OrderStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export function customerCanCancel(status: OrderStatus): boolean {
  return status === 'pending';
}

/** Revenue counts every order that wasn't cancelled. */
export function countsAsRevenue(status: OrderStatus): boolean {
  return status !== 'cancelled';
}

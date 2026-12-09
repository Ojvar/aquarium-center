import type { AquariumDesign } from './design';

export interface PriceLine {
  key: string;
  label: string;
  category: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface CustomerInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
}

export type OrderStatus = 'submitted';

export interface Order {
  id: string;
  createdAt: string;
  status: OrderStatus;
  customer: CustomerInfo;
  design: AquariumDesign;
  lines: PriceLine[];
  total: number;
}

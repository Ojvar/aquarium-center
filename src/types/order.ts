import type { CurrencySnapshot } from '@/domain/currency';
import type { TankConfig } from './design';

export interface PriceLine {
  key: string;
  label: string;
  category: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface Address {
  fullName: string;
  phone: string;
  line1: string;
  city: string;
  postalCode: string;
  country: string;
}

export type CartLine =
  | { id: string; kind: 'product'; productId: string; quantity: number }
  | { id: string; kind: 'tank'; tank: TankConfig; quantity: number };

/** Price-snapshotted order line. */
export interface OrderLine {
  key: string;
  kind: 'product' | 'tank';
  productId: string | null;
  sku: string;
  name: string;
  listPrice: number;
  unitPrice: number;
  quantity: number;
  total: number;
  tank?: TankConfig | undefined;
}

export interface StatusEvent {
  status: OrderStatus;
  at: string;
  byName: string;
  note?: string | undefined;
}

export interface InternalNote {
  id: string;
  at: string;
  byName: string;
  text: string;
}

export type PaymentMethodId = 'cod' | 'card';

export interface PaymentInfo {
  method: PaymentMethodId;
  status: 'pending' | 'paid' | 'refunded';
  reference: string;
}

export interface Order {
  id: string;
  number: string;
  userId: string;
  customerName: string;
  email: string;
  address: Address;
  lines: OrderLine[];
  /** All amounts below are in the base currency (USD). */
  subtotal: number;
  discountTotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  history: StatusEvent[];
  /** Admin-only. Stripped from customer API responses. */
  notes: InternalNote[];
  payment: PaymentInfo;
  customerNote: string;
  /** Currency and exchange rate the customer was charged in (absent on legacy orders = USD). */
  currency?: CurrencySnapshot | undefined;
  createdAt: string;
  updatedAt: string;
}

export interface CartTotals {
  subtotal: number;
  discountTotal: number;
  shipping: number;
  total: number;
  itemCount: number;
}

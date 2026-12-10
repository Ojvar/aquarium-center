import type { CurrencyCode } from '@/domain/currency';
import type { PaymentMethodId } from '@/types';

export interface CardDetails {
  number: string;
  expiry: string; // MM/YY
  cvc: string;
  name: string;
}

export interface PaymentRequest {
  amount: number;
  /** Amount in the charged currency (already converted and rounded). */
  currency: CurrencyCode;
  orderNumber: string;
  card?: CardDetails | undefined;
}

export interface PaymentResult {
  status: 'paid' | 'pending' | 'declined';
  reference: string;
}

/**
 * Payment extension point. Implement this interface for Stripe, PayPal, a local
 * PSP, etc. and register it in PAYMENT_PROVIDERS — checkout and the order
 * service only depend on this contract.
 */
export interface PaymentProvider {
  id: PaymentMethodId;
  requiresCard: boolean;
  pay(request: PaymentRequest): Promise<PaymentResult>;
}

export function luhnValid(number: string): boolean {
  const digits = number.replace(/\D/g, '');
  if (digits.length < 12 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

/** Returns field → i18n key for invalid card fields. */
export function validateCard(card: CardDetails, now = new Date()): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!card.name.trim()) errors.name = 'validation.required';
  if (!luhnValid(card.number)) errors.number = 'validation.cardNumber';
  const m = /^(\d{2})\/(\d{2})$/.exec(card.expiry.trim());
  const month = m ? Number(m[1]) : 0;
  const year = m ? 2000 + Number(m[2]) : 0;
  const expired = year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1);
  if (!m || month < 1 || month > 12 || expired) errors.expiry = 'validation.cardExpiry';
  if (!/^\d{3,4}$/.test(card.cvc)) errors.cvc = 'validation.cardCvc';
  return errors;
}

const reference = (prefix: string): string => prefix + '-' + Math.random().toString(36).slice(2, 10).toUpperCase();

export const cashOnDeliveryProvider: PaymentProvider = {
  id: 'cod',
  requiresCard: false,
  pay: () => Promise.resolve({ status: 'pending', reference: reference('COD') }),
};

/** Demo card processor: any Luhn-valid card succeeds except 4000 0000 0000 0002 (declined). */
export const mockCardProvider: PaymentProvider = {
  id: 'card',
  requiresCard: true,
  pay: (req) => {
    const digits = req.card?.number.replace(/\D/g, '') ?? '';
    if (!req.card || Object.keys(validateCard(req.card)).length) return Promise.resolve({ status: 'declined', reference: '' });
    if (digits === '4000000000000002') return Promise.resolve({ status: 'declined', reference: '' });
    return Promise.resolve({ status: 'paid', reference: reference('MOCK') });
  },
};

export const PAYMENT_PROVIDERS: Record<PaymentMethodId, PaymentProvider> = {
  cod: cashOnDeliveryProvider,
  card: mockCardProvider,
};

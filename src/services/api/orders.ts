import type { Address, CartLine, CatalogItem, InternalNote, Order, OrderLine, OrderStatus, PaymentMethodId } from '@/types';
import { applyStock, checkStock, isLowStock } from '@/domain/inventory';
import { canTransition, countsAsRevenue, customerCanCancel } from '@/domain/orderStatus';
import { computeTotals, effectivePrice, roundMoney, tankPrice } from '@/domain/pricing';
import { isEmail, maxLength, validateAddress } from '@/domain/validation';
import { BASE_CURRENCY, convertFromBase, isCurrencyCode, type CurrencyCode } from '@/domain/currency';
import { createId, createOrderNumber } from '@/utils/id';
import type { CardDetails } from '../payment';
import { PAYMENT_PROVIDERS, validateCard } from '../payment';
import type { ApiContext } from './context';
import { ApiError } from './errors';
import { readCurrencySettings } from './settings';

export interface PlaceOrderInput {
  lines: CartLine[];
  email: string;
  address: Address;
  paymentMethod: PaymentMethodId;
  card?: CardDetails | undefined;
  customerNote: string;
  /** Display currency chosen by the customer; the rate is taken from server-side settings. Defaults to USD. */
  currency?: CurrencyCode | undefined;
}

export interface OrderQuery {
  search?: string | undefined;
  status?: OrderStatus | 'all' | undefined;
}

export interface BestSeller {
  productId: string;
  name: string;
  quantity: number;
  revenue: number;
}

export interface DashboardStats {
  orderCount: number;
  revenue: number;
  averageOrder: number;
  openOrders: number;
  customerCount: number;
  byStatus: Record<OrderStatus, number>;
  recent: Order[];
  bestSellers: BestSeller[];
  lowStock: CatalogItem[];
  revenueByDay: Array<{ day: string; revenue: number }>;
}

/** Server-side resolution of cart lines with current catalog prices (client prices are never trusted). */
export function resolveLines(lines: readonly CartLine[], lookup: (id: string) => CatalogItem | undefined): OrderLine[] {
  const out: OrderLine[] = [];
  for (const line of lines) {
    const quantity = Math.floor(line.quantity);
    if (!(quantity >= 1 && quantity <= 999)) throw new ApiError('validation', { quantity: 'validation.quantity' });
    if (line.kind === 'tank') {
      const price = tankPrice(line.tank);
      out.push({
        key: line.id,
        kind: 'tank',
        productId: null,
        sku: `TANK-${line.tank.width}x${line.tank.height}x${line.tank.depth}-${line.tank.style}`.toUpperCase(),
        name: `Custom aquarium ${line.tank.width}×${line.tank.height}×${line.tank.depth} cm`,
        listPrice: price,
        unitPrice: price,
        quantity,
        total: roundMoney(price * quantity),
        tank: { ...line.tank },
      });
      continue;
    }
    const p = lookup(line.productId);
    if (!p) throw new ApiError('out_of_stock', {}, [{ productId: line.productId, requested: quantity, available: 0, reason: 'missing' }]);
    const unit = effectivePrice(p);
    out.push({
      key: line.id,
      kind: 'product',
      productId: p.id,
      sku: p.sku,
      name: p.name,
      listPrice: p.price,
      unitPrice: unit,
      quantity,
      total: roundMoney(unit * quantity),
    });
  }
  return out;
}

export function createOrdersApi(ctx: ApiContext) {
  const { db } = ctx;
  const stripNotes = (o: Order): Order => ({ ...o, notes: [] });
  const lookup = (id: string): CatalogItem | undefined => db.products.get(id);

  function setStatus(order: Order, to: OrderStatus, byName: string, note?: string): Order {
    if (!canTransition(order.status, to)) throw new ApiError('invalid_transition');
    const at = ctx.iso();
    if (to === 'cancelled') {
      db.products.replace(applyStock(db.products.all(), order.lines, 1));
    }
    const payment =
      to === 'cancelled' && order.payment.status === 'paid'
        ? { ...order.payment, status: 'refunded' as const }
        : to === 'delivered' && order.payment.method === 'cod'
          ? { ...order.payment, status: 'paid' as const }
          : order.payment;
    const next: Order = {
      ...order,
      status: to,
      payment,
      updatedAt: at,
      history: [...order.history, { status: to, at, byName, note: note?.trim() || undefined }],
    };
    return db.orders.put(next);
  }

  return {
    async place(input: PlaceOrderInput): Promise<Order> {
      const user = ctx.requireUser();
      if (!input.lines.length) throw new ApiError('empty_cart');
      const errors: Record<string, string> = {};
      for (const [k, v] of Object.entries(validateAddress(input.address))) errors['address.' + k] = v;
      const emailOk = isEmail(input.email);
      if (emailOk !== true) errors.email = emailOk;
      const noteOk = maxLength(500)(input.customerNote);
      if (noteOk !== true) errors.customerNote = noteOk;
      const provider = PAYMENT_PROVIDERS[input.paymentMethod];
      if (provider.requiresCard) {
        if (!input.card) errors['card.number'] = 'validation.required';
        else for (const [k, v] of Object.entries(validateCard(input.card, ctx.now()))) errors['card.' + k] = v;
      }
      const settings = readCurrencySettings(ctx);
      const code = input.currency ?? BASE_CURRENCY;
      if (!isCurrencyCode(code) || !settings.enabled.includes(code)) errors.currency = 'validation.currencyEnabled';
      if (Object.keys(errors).length) throw new ApiError('validation', errors);
      const currency = { code, rate: settings.rates[code] };

      const lines = resolveLines(input.lines, lookup);
      const issues = checkStock(lines, lookup);
      if (issues.length) throw new ApiError('out_of_stock', {}, issues);
      const totals = computeTotals(lines);
      const number = createOrderNumber();
      const result = await provider.pay({ amount: convertFromBase(totals.total, currency.code, currency.rate), currency: currency.code, orderNumber: number, card: input.card });
      if (result.status === 'declined') throw new ApiError('payment_failed');

      // Re-check and commit stock atomically (single-threaded in the browser).
      const again = checkStock(lines, lookup);
      if (again.length) throw new ApiError('out_of_stock', {}, again);
      db.products.replace(applyStock(db.products.all(), lines, -1));

      const at = ctx.iso();
      const order: Order = {
        id: createId('o_'),
        number,
        userId: user.id,
        customerName: input.address.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        address: { ...input.address },
        lines,
        subtotal: totals.subtotal,
        discountTotal: totals.discountTotal,
        shipping: totals.shipping,
        total: totals.total,
        status: 'pending',
        history: [{ status: 'pending', at, byName: user.name }],
        notes: [],
        payment: { method: input.paymentMethod, status: result.status === 'paid' ? 'paid' : 'pending', reference: result.reference },
        customerNote: input.customerNote.trim(),
        currency,
        createdAt: at,
        updatedAt: at,
      };
      db.orders.put(order);
      return stripNotes(order);
    },

    mine(): Promise<Order[]> {
      const user = ctx.requireUser();
      return Promise.resolve(
        db.orders
          .all()
          .filter((o) => o.userId === user.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map(stripNotes),
      );
    },

    getMine(id: string): Promise<Order> {
      const user = ctx.requireUser();
      const o = db.orders.get(id);
      if (!o || o.userId !== user.id) throw new ApiError('not_found');
      return Promise.resolve(stripNotes(o));
    },

    cancelMine(id: string): Promise<Order> {
      const user = ctx.requireUser();
      const o = db.orders.get(id);
      if (!o || o.userId !== user.id) throw new ApiError('not_found');
      if (!customerCanCancel(o.status)) throw new ApiError('invalid_transition');
      return Promise.resolve(stripNotes(setStatus(o, 'cancelled', user.name)));
    },

    // ── Admin ──
    list(query: OrderQuery = {}): Promise<Order[]> {
      ctx.requireAdmin();
      const q = (query.search ?? '').trim().toLowerCase();
      return Promise.resolve(
        db.orders
          .all()
          .filter((o) => !query.status || query.status === 'all' || o.status === query.status)
          .filter(
            (o) =>
              !q ||
              o.number.toLowerCase().includes(q) ||
              o.customerName.toLowerCase().includes(q) ||
              o.email.includes(q) ||
              o.lines.some((l) => l.name.toLowerCase().includes(q)),
          )
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
    },

    get(id: string): Promise<Order> {
      ctx.requireAdmin();
      const o = db.orders.get(id);
      if (!o) throw new ApiError('not_found');
      return Promise.resolve(o);
    },

    updateStatus(id: string, to: OrderStatus, note?: string): Promise<Order> {
      const admin = ctx.requireAdmin();
      const o = db.orders.get(id);
      if (!o) throw new ApiError('not_found');
      return Promise.resolve(setStatus(o, to, admin.name, note));
    },

    addNote(id: string, text: string): Promise<Order> {
      const admin = ctx.requireAdmin();
      const o = db.orders.get(id);
      if (!o) throw new ApiError('not_found');
      const t = text.trim();
      if (!t) throw new ApiError('validation', { note: 'validation.required' });
      if (t.length > 1000) throw new ApiError('validation', { note: 'validation.tooLong' });
      const note: InternalNote = { id: createId('n_'), at: ctx.iso(), byName: admin.name, text: t };
      return Promise.resolve(db.orders.put({ ...o, notes: [...o.notes, note], updatedAt: note.at }));
    },

    dashboard(): Promise<DashboardStats> {
      ctx.requireAdmin();
      const orders = db.orders.all().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const valid = orders.filter((o) => countsAsRevenue(o.status));
      const revenue = roundMoney(valid.reduce((s, o) => s + o.total, 0));
      const byStatus: Record<OrderStatus, number> = { pending: 0, confirmed: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 };
      for (const o of orders) byStatus[o.status] += 1;
      const sellers = new Map<string, BestSeller>();
      for (const o of valid)
        for (const l of o.lines) {
          if (!l.productId) continue;
          const s = sellers.get(l.productId) ?? { productId: l.productId, name: l.name, quantity: 0, revenue: 0 };
          s.quantity += l.quantity;
          s.revenue = roundMoney(s.revenue + l.total);
          sellers.set(l.productId, s);
        }
      const days: Array<{ day: string; revenue: number }> = [];
      const today = ctx.now();
      for (let i = 13; i >= 0; i--) {
        const d = new Date(today.getTime() - i * 864e5).toISOString().slice(0, 10);
        days.push({ day: d, revenue: roundMoney(valid.filter((o) => o.createdAt.slice(0, 10) === d).reduce((s, o) => s + o.total, 0)) });
      }
      return Promise.resolve({
        orderCount: orders.length,
        revenue,
        averageOrder: valid.length ? roundMoney(revenue / valid.length) : 0,
        openOrders: byStatus.pending + byStatus.confirmed + byStatus.processing + byStatus.shipped,
        customerCount: db.users.all().filter((u) => u.role === 'customer').length,
        byStatus,
        recent: orders.slice(0, 6),
        bestSellers: [...sellers.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5),
        lowStock: db.products.all().filter(isLowStock).sort((a, b) => a.stock - b.stock),
        revenueByDay: days,
      });
    },
  };
}

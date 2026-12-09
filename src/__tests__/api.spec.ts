import { beforeAll, describe, expect, it } from 'vitest';
import type { Address, CartLine } from '@/types';
import { createApi, type Api } from '@/services/api';
import { MemoryStorage } from '@/services/storage';
import { DEMO_ACCOUNTS } from '@/services/seed';
import { effectivePrice } from '@/domain/pricing';

const address: Address = { fullName: 'Test User', phone: '+49 151 1234567', line1: 'Main St 1', city: 'Berlin', postalCode: '10115', country: 'Germany' };
const card = { number: '4242 4242 4242 4242', expiry: '12/30', cvc: '123', name: 'Test User' };
const line = (productId: string, quantity: number): CartLine => ({ id: productId, kind: 'product', productId, quantity });

let api: Api;

async function loginAs(kind: 'admin' | 'customer'): Promise<void> {
  const acc = DEMO_ACCOUNTS[kind];
  await api.auth.login(acc.email, acc.password);
}

async function stockOf(id: string): Promise<number> {
  return (await api.products.get(id)).stock;
}

beforeAll(async () => {
  api = createApi(new MemoryStorage(), () => new Date('2026-12-09T12:00:00Z'));
  await api.init();
});

describe('auth & authorization', () => {
  it('rejects bad credentials and validates registration', async () => {
    await expect(api.auth.login(DEMO_ACCOUNTS.admin.email, 'wrong')).rejects.toMatchObject({ code: 'invalid_credentials' });
    await expect(api.auth.register({ name: '', email: 'bad', password: 'short' })).rejects.toMatchObject({
      code: 'validation',
      fields: { name: 'validation.required', email: 'validation.email', password: 'validation.password' },
    });
    await expect(api.auth.register({ name: 'X', email: DEMO_ACCOUNTS.customer.email, password: 'Secret123' })).rejects.toMatchObject({ code: 'email_taken' });
  });

  it('stores hashed passwords and protects admin endpoints', async () => {
    const u = await api.auth.register({ name: 'New Person', email: 'new@example.com', password: 'Secret123' });
    expect(u.role).toBe('customer');
    expect(JSON.stringify(u)).not.toContain('Secret123');
    await expect(api.products.listAll()).rejects.toMatchObject({ code: 'forbidden' });
    await expect(api.orders.list()).rejects.toMatchObject({ code: 'forbidden' });
    await expect(api.gallery.review('g_c4', 'approved')).rejects.toMatchObject({ code: 'forbidden' });
    await api.auth.logout();
    await expect(api.orders.mine()).rejects.toMatchObject({ code: 'unauthenticated' });
    await expect(api.wishlist.toggle('rock-seiryu')).rejects.toMatchObject({ code: 'unauthenticated' });
  });
});

describe('orders & inventory', () => {
  it('snapshots prices, decrements stock and blocks overselling', async () => {
    await loginAs('customer');
    const before = await stockOf('rock-dragon');
    const p = await api.products.get('rock-dragon');
    const order = await api.orders.place({ lines: [line('rock-dragon', 2)], email: 'demo@aquarium.demo', address, paymentMethod: 'card', card, customerNote: '' });
    expect(order.status).toBe('pending');
    expect(order.payment.status).toBe('paid');
    expect(order.lines[0]?.unitPrice).toBe(effectivePrice(p));
    expect(await stockOf('rock-dragon')).toBe(before - 2);
    await expect(
      api.orders.place({ lines: [line('rock-dragon', before + 5)], email: 'demo@aquarium.demo', address, paymentMethod: 'cod', customerNote: '' }),
    ).rejects.toMatchObject({ code: 'out_of_stock' });
    await expect(
      api.orders.place({ lines: [line('decor-shipwreck', 1)], email: 'demo@aquarium.demo', address, paymentMethod: 'cod', customerNote: '' }),
    ).rejects.toMatchObject({ code: 'out_of_stock' });
    await expect(
      api.orders.place({ lines: [line('rock-dragon', 1)], email: 'demo@aquarium.demo', address, paymentMethod: 'card', card: { ...card, number: '4000 0000 0000 0002' }, customerNote: '' }),
    ).rejects.toMatchObject({ code: 'payment_failed' });
  });

  it('enforces status transitions, restores stock on cancel and hides internal notes', async () => {
    await loginAs('customer');
    const before = await stockOf('eq-heater');
    const order = await api.orders.place({ lines: [line('eq-heater', 1)], email: 'demo@aquarium.demo', address, paymentMethod: 'cod', customerNote: 'Ring twice' });
    await loginAs('admin');
    await expect(api.orders.updateStatus(order.id, 'shipped')).rejects.toMatchObject({ code: 'invalid_transition' });
    await api.orders.updateStatus(order.id, 'confirmed', 'Payment on delivery');
    await api.orders.addNote(order.id, 'VIP customer');
    await loginAs('customer');
    const seen = await api.orders.getMine(order.id);
    expect(seen.status).toBe('confirmed');
    expect(seen.history.map((h) => h.status)).toEqual(['pending', 'confirmed']);
    expect(seen.notes).toEqual([]);
    await expect(api.orders.cancelMine(order.id)).rejects.toMatchObject({ code: 'invalid_transition' });
    await loginAs('admin');
    await api.orders.updateStatus(order.id, 'cancelled');
    expect(await stockOf('eq-heater')).toBe(before);
    await expect(api.orders.updateStatus(order.id, 'confirmed')).rejects.toMatchObject({ code: 'invalid_transition' });
    const stats = await api.orders.dashboard();
    expect(stats.orderCount).toBeGreaterThan(8);
    expect(stats.lowStock.every((p) => p.stock <= 5)).toBe(true);
  });

  it('lets admins edit products and validates input', async () => {
    await loginAs('admin');
    const p = await api.products.get('rock-seiryu');
    await expect(api.products.save({ ...p, price: -1, color: 'red' })).rejects.toMatchObject({ code: 'validation', fields: { price: 'validation.range', color: 'validation.color' } });
    const saved = await api.products.save({ ...p, discountPercent: 25 });
    expect(saved.discountPercent).toBe(25);
    await api.products.setEnabled('rock-seiryu', false);
    await api.auth.logout();
    expect((await api.products.list()).some((x) => x.id === 'rock-seiryu')).toBe(false);
    await expect(api.products.get('rock-seiryu')).rejects.toMatchObject({ code: 'not_found' });
  });
});

describe('gallery moderation', () => {
  it('publishes community designs only after approval', async () => {
    await loginAs('customer');
    const official = await api.gallery.listPublic('official');
    const entry = await api.gallery.submit({ design: official[0]!.design, title: 'My remix', description: '' });
    expect(entry.status).toBe('pending');
    expect((await api.gallery.listPublic('community')).some((e) => e.id === entry.id)).toBe(false);
    await api.gallery.toggleLike(official[0]!.id);
    await loginAs('admin');
    await api.gallery.review(entry.id, 'approved');
    await api.gallery.setFeatured(entry.id, true);
    await api.auth.logout();
    const community = await api.gallery.listPublic('community');
    expect(community.find((e) => e.id === entry.id)?.featured).toBe(true);
  });
});

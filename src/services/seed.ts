import type { AquariumDesign, CartLine, CatalogItem, GalleryEntry, Order, OrderStatus, StoredUser } from '@/types';
import { SEED_CATALOG } from '@/data/catalog';
import { THEMES } from '@/data/themes';
import { BACKGROUND_PRESETS, DEFAULT_TANK, LIGHTING_PRESETS, TANK_PRESETS, WATER_PRESETS } from '@/data/presets';
import { ORDER_FLOW } from '@/domain/orderStatus';
import { computeTotals } from '@/domain/pricing';
import { hashPassword } from '@/domain/password';
import { generateRandomDesign } from '@/domain/randomDesign';
import { placeThemeItems, themeTank } from '@/domain/themeDesign';
import type { Db } from './api/context';
import { resolveLines } from './api/orders';

export const SEED_VERSION = 'v2.1';

export const DEMO_ACCOUNTS = {
  admin: { email: 'admin@aquarium.demo', password: 'Admin#2026', name: 'Aria Admin' },
  customer: { email: 'demo@aquarium.demo', password: 'Demo#2026', name: 'Hossein Demo' },
} as const;

function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lighting(presetId: string, waterId: string): AquariumDesign['lighting'] {
  const l = LIGHTING_PRESETS.find((x) => x.id === presetId) ?? LIGHTING_PRESETS[0]!;
  const w = WATER_PRESETS.find((x) => x.id === waterId) ?? WATER_PRESETS[0]!;
  return { presetId: l.id, color: l.color, intensity: l.intensity, ambient: l.ambient, waterColor: w.color, waterOpacity: w.opacity, waterPresetId: w.id };
}

function background(id: string): AquariumDesign['background'] {
  const b = BACKGROUND_PRESETS.find((x) => x.id === id) ?? BACKGROUND_PRESETS[0]!;
  return { presetId: b.id, topColor: b.topColor, bottomColor: b.bottomColor, enabled: b.enabled };
}

export async function seedDatabase(db: Db, now: Date = new Date()): Promise<void> {
  const lookup = (id: string): CatalogItem | undefined => SEED_CATALOG.find((p) => p.id === id);
  const iso = (daysAgo: number, hour = 10): string => {
    const d = new Date(now.getTime() - daysAgo * 864e5);
    d.setUTCHours(hour, 15, 0, 0);
    return d.toISOString();
  };

  // ── Users ──
  const mk = async (id: string, email: string, password: string, name: string, role: StoredUser['role'], daysAgo: number): Promise<StoredUser> => {
    const { hash, salt } = await hashPassword(password);
    return {
      id,
      email,
      name,
      role,
      phone: '+49 30 1234567',
      address: { fullName: name, phone: '+49 30 1234567', line1: 'Seestraße 12', city: 'Berlin', postalCode: '10115', country: 'Germany' },
      createdAt: iso(daysAgo),
      passwordHash: hash,
      salt,
    };
  };
  const users = await Promise.all([
    mk('u_admin', DEMO_ACCOUNTS.admin.email, DEMO_ACCOUNTS.admin.password, DEMO_ACCOUNTS.admin.name, 'admin', 120),
    mk('u_demo', DEMO_ACCOUNTS.customer.email, DEMO_ACCOUNTS.customer.password, DEMO_ACCOUNTS.customer.name, 'customer', 60),
    mk('u_sara', 'sara@aquarium.demo', 'Sara#2026', 'Sara Karimi', 'customer', 45),
    mk('u_omid', 'omid@aquarium.demo', 'Omid#2026', 'Omid Rahimi', 'customer', 30),
    mk('u_lena', 'lena@aquarium.demo', 'Lena#2026', 'Lena Schulz', 'customer', 20),
  ]);
  db.users.replace(users);
  db.products.replace(structuredClone(SEED_CATALOG));

  // ── Gallery ──
  const design = (id: string, name: string, tank: AquariumDesign['tank'], bg: string, light: string, water: string, items: AquariumDesign['items'], ownerId: string, daysAgo: number): AquariumDesign => ({
    id,
    name,
    createdAt: iso(daysAgo),
    updatedAt: iso(daysAgo),
    tank,
    background: background(bg),
    lighting: lighting(light, water),
    items,
    ownerId,
  });
  const officialTitles: Record<string, [string, string]> = {
    nature: ['Forest Stream', 'A rimless nature aquascape with driftwood, ferns and a school of neon tetras.'],
    dutch: ['Dutch Garden', 'Terraced streets of stem plants in red and green — a classic Dutch layout.'],
    reef: ['Coral Kingdom', 'A vibrant reef with SPS and LPS corals, clownfish and a blue tang.'],
    minimal: ['Zen Stone', 'Two Seiryu stones, a lawn of Monte Carlo and a single betta. Less is more.'],
    jungle: ['Amazon Twilight', 'Blackwater jungle with tall vallisneria and majestic angelfish.'],
  };
  const gallery: GalleryEntry[] = THEMES.map((theme, i) => {
    const preset = TANK_PRESETS.find((p) => p.id === (theme.id === 'reef' ? 'reef' : theme.id === 'minimal' ? 'starter' : 'community'))!;
    const tank = themeTank(theme, { ...DEFAULT_TANK, presetId: preset.id, width: preset.width, height: preset.height, depth: preset.depth });
    const [title, description] = officialTitles[theme.id] ?? [theme.id, ''];
    return {
      id: 'g_official_' + theme.id,
      kind: 'official',
      status: 'approved',
      featured: i < 3,
      title,
      description,
      design: design('d_official_' + theme.id, title, tank, theme.backgroundPresetId, theme.lightingPresetId, theme.waterPresetId, placeThemeItems(theme.items, tank, lookup), 'u_admin', 40 - i),
      authorId: 'u_admin',
      authorName: DEMO_ACCOUNTS.admin.name,
      likes: ['u_demo', 'u_sara', 'u_omid', 'u_lena'].slice(0, 4 - (i % 3)),
      createdAt: iso(40 - i),
      reviewedAt: iso(40 - i),
      reviewNote: '',
    };
  });
  const community: Array<[string, string, string, string, GalleryEntry['status'], number, string[]]> = [
    ['u_sara', 'Sara Karimi', 'My first planted tank', 'Started with easy plants and a small school of neons. Very happy with it!', 'approved', 12, ['u_demo', 'u_omid']],
    ['u_omid', 'Omid Rahimi', 'Weekend reef project', 'Low-budget reef corner with a pair of clownfish.', 'approved', 9, ['u_sara']],
    ['u_lena', 'Lena Schulz', 'Kids castle tank', 'Built together with my daughter — castle, treasure and lots of colour.', 'approved', 6, ['u_demo', 'u_sara', 'u_omid']],
    ['u_omid', 'Omid Rahimi', 'Blackwater experiment', 'Trying a moody tea-coloured look.', 'pending', 1, []],
  ];
  community.forEach(([authorId, authorName, title, description, status, daysAgo, likes], i) => {
    const r = generateRandomDesign(SEED_CATALOG, rng(100 + i * 7));
    const tank = { ...DEFAULT_TANK, style: r.style, substrate: r.substrate };
    gallery.push({
      id: 'g_c' + (i + 1),
      kind: 'community',
      status,
      featured: i === 2,
      title,
      description,
      design: design('d_c' + (i + 1), title, tank, r.backgroundPresetId, r.lightingPresetId, r.waterPresetId, placeThemeItems(r.items, tank, lookup), authorId, daysAgo),
      authorId,
      authorName,
      likes,
      createdAt: iso(daysAgo),
      reviewedAt: status === 'pending' ? null : iso(daysAgo - 0.5),
      reviewNote: '',
    });
  });
  db.gallery.replace(gallery);

  // ── Orders (historical demo data; seed stock levels already reflect them) ──
  const orderSpecs: Array<[string, number, OrderStatus, Array<[string, number]>, boolean]> = [
    ['u_demo', 13, 'delivered', [['eq-filter', 1], ['eq-heater', 1], ['fish-neon-tetra', 12], ['plant-amazon-sword', 2], ['care-conditioner', 1]], true],
    ['u_sara', 11, 'delivered', [['rock-seiryu', 3], ['plant-monte-carlo', 4], ['eq-led-light', 1]], false],
    ['u_omid', 9, 'shipped', [['fish-clownfish', 2], ['coral-anemone', 1], ['care-reef-salt', 1], ['food-marine', 1]], false],
    ['u_lena', 6, 'processing', [['decor-castle', 1], ['decor-chest', 1], ['fish-goldfish', 3], ['food-flakes', 2]], true],
    ['u_sara', 4, 'cancelled', [['fish-blue-tang', 1]], false],
    ['u_demo', 3, 'confirmed', [['rock-driftwood', 1], ['plant-java-fern', 3], ['care-fertilizer', 1]], false],
    ['u_omid', 1, 'pending', [['coral-staghorn', 1], ['coral-brain', 1], ['care-test-kit', 1]], true],
    ['u_lena', 0, 'pending', [['fish-neon-tetra', 10], ['food-flakes', 1], ['care-bacteria', 1]], false],
  ];
  const orders: Order[] = orderSpecs.map(([userId, daysAgo, status, items, withTank], i) => {
    const user = users.find((u) => u.id === userId)!;
    const cart: CartLine[] = items.map(([productId, quantity], k) => ({ id: 'l' + k, kind: 'product', productId, quantity }));
    if (withTank) cart.unshift({ id: 'tank', kind: 'tank', quantity: 1, tank: { ...DEFAULT_TANK } });
    const lines = resolveLines(cart, lookup);
    const totals = computeTotals(lines);
    const steps = status === 'cancelled' ? (['pending', 'cancelled'] as OrderStatus[]) : ORDER_FLOW.slice(0, ORDER_FLOW.indexOf(status) + 1);
    const history = steps.map((s, k) => ({ status: s, at: iso(Math.max(daysAgo - k * 0.8, 0), 9 + k), byName: k === 0 ? user.name : DEMO_ACCOUNTS.admin.name }));
    const card = i % 2 === 0;
    return {
      id: 'o_seed' + (i + 1),
      number: 'AQ-' + (7310 + i * 37).toString(36).toUpperCase().padStart(6, 'K'),
      userId,
      customerName: user.name,
      email: user.email,
      address: user.address!,
      lines,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      shipping: totals.shipping,
      total: totals.total,
      status,
      history,
      notes: i === 2 ? [{ id: 'n1', at: iso(daysAgo - 1), byName: DEMO_ACCOUNTS.admin.name, text: 'Live animals — ship with heat pack.' }] : [],
      payment: { method: card ? 'card' : 'cod', status: card ? (status === 'cancelled' ? 'refunded' : 'paid') : status === 'delivered' ? 'paid' : 'pending', reference: (card ? 'MOCK-' : 'COD-') + (9000 + i) },
      customerNote: '',
      createdAt: iso(daysAgo),
      updatedAt: history[history.length - 1]!.at,
    };
  });
  db.orders.replace(orders);
  db.designs.replace([]);
  db.wishlists.replace([{ id: 'u_demo', productIds: ['eq-led-light', 'coral-brain', 'rock-driftwood'] }]);
  db.setMeta('seedVersion', SEED_VERSION);
}

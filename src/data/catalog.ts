import type { CatalogItem, CategoryMeta, LocalizedText } from '@/types';

export const CATEGORIES: CategoryMeta[] = [
  { id: 'rock', icon: 'landscape', builder: true },
  { id: 'plant', icon: 'grass', builder: true },
  { id: 'coral', icon: 'spa', builder: true },
  { id: 'fish', icon: 'set_meal', builder: true },
  { id: 'decoration', icon: 'castle', builder: true },
  { id: 'equipment', icon: 'settings_input_component', builder: true },
  { id: 'food', icon: 'restaurant', builder: false },
  { id: 'care', icon: 'science', builder: false },
];

type Defaults = 'sku' | 'discountPercent' | 'stock' | 'enabled' | 'buildable' | 'water' | 'tags' | 'specs' | 'images' | 'createdAt' | 'popularity' | 'animation' | 'placement';
type Input = Omit<CatalogItem, Defaults | 'nameI18n'> & Partial<Pick<CatalogItem, Defaults>> & { i18n?: [fa: string, ar: string, de: string] };

let n = 0;
function item(input: Input): CatalogItem {
  const { i18n, ...rest } = input;
  n += 1;
  const nameI18n: LocalizedText | undefined = i18n ? { fa: i18n[0], ar: i18n[1], de: i18n[2] } : undefined;
  const s = rest.defaultSize;
  const buildable = rest.buildable ?? true;
  return {
    sku: 'AQ-' + rest.id.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 18),
    discountPercent: 0,
    stock: 24,
    enabled: true,
    buildable,
    water: 'fresh',
    tags: [],
    images: [],
    createdAt: new Date(Date.UTC(2026, 6, 1 + n)).toISOString(),
    popularity: 50,
    animation: 'none',
    placement: 'substrate',
    ...rest,
    specs: {
      ...(buildable ? { dimensions: `${s.x} × ${s.y} × ${s.z} cm` } : {}),
      ...rest.specs,
    },
    nameI18n,
  };
}

/**
 * Seed catalog (the single source for the store and the builder).
 * At runtime the catalog lives in the data layer and is editable in the admin panel.
 */
export const SEED_CATALOG: CatalogItem[] = [
  // ── Rocks & wood ─────────────────────────────────────────
  item({ id: 'rock-seiryu', name: 'Seiryu Stone', i18n: ['سنگ سیریو', 'حجر سيريو', 'Seiryu-Stein'], category: 'rock', description: 'Blue-grey ridged stone with crisp white veins — the classic Iwagumi centrepiece.', price: 18.5, shape: 'rock', color: '#7b8794', defaultSize: { x: 16, y: 12, z: 12 }, tags: ['iwagumi', 'hardscape'], popularity: 88, specs: { origin: 'China', weight: '≈ 1.8 kg' } }),
  item({ id: 'rock-dragon', name: 'Dragon Stone', i18n: ['سنگ اژدها', 'حجر التنين', 'Drachenstein'], category: 'rock', description: 'Warm, porous ohko stone with deep crevices that plants love to root in.', price: 22, discountPercent: 15, shape: 'rock', color: '#9c7c5a', defaultSize: { x: 14, y: 15, z: 11 }, tags: ['hardscape'], popularity: 76, specs: { origin: 'Indonesia', weight: '≈ 1.5 kg' } }),
  item({ id: 'rock-lava', name: 'Lava Rock Pile', i18n: ['توده سنگ آتشفشانی', 'كومة صخور بركانية', 'Lavagestein-Set'], category: 'rock', description: 'A cluster of lightweight, dark lava rocks — great biological filtration surface.', price: 12, shape: 'stone-pile', color: '#3d3a3a', defaultSize: { x: 18, y: 8, z: 14 }, water: 'both', popularity: 40, specs: { weight: '≈ 900 g' } }),
  item({ id: 'rock-driftwood', name: 'Spider Driftwood', i18n: ['چوب ریشه عنکبوتی', 'خشب طافٍ عنكبوتي', 'Spinnenwurzel'], category: 'rock', description: 'Twisting, pre-soaked branches for a wild nature look.', price: 27, shape: 'driftwood', color: '#6b4f36', defaultSize: { x: 30, y: 20, z: 16 }, tags: ['nature', 'hardscape'], popularity: 81, stock: 4, specs: { origin: 'Netherlands' } }),
  item({ id: 'rock-live', name: 'Live Rock', i18n: ['سنگ زنده', 'صخرة حية', 'Lebendgestein'], category: 'rock', description: 'Cured reef rock teeming with beneficial bacteria and coralline algae.', price: 34, shape: 'rock', color: '#c9a27e', defaultSize: { x: 18, y: 12, z: 14 }, water: 'salt', tags: ['reef'], popularity: 70, specs: { origin: 'Fiji', weight: '≈ 2 kg' } }),

  // ── Plants ──────────────────────────────────────────────
  item({ id: 'plant-amazon-sword', name: 'Amazon Sword', i18n: ['شمشیری آمازون', 'سيف الأمازون', 'Amazonas-Schwertpflanze'], category: 'plant', description: 'Broad-leaved background plant, hardy and fast growing.', price: 9.9, shape: 'leafy-plant', color: '#2f9e44', accentColor: '#69db7c', defaultSize: { x: 16, y: 24, z: 16 }, animation: 'sway', tags: ['background', 'easy'], popularity: 84, specs: { careLevel: 'Easy', lighting: 'Low – medium' } }),
  item({ id: 'plant-rotala', name: 'Rotala Rotundifolia', i18n: ['روتالا', 'روتالا', 'Rundblättrige Rotala'], category: 'plant', description: 'Fast-growing stem plant with pink tips under strong light.', price: 7.5, shape: 'stem-plant', color: '#37b24d', accentColor: '#f783ac', defaultSize: { x: 10, y: 28, z: 10 }, animation: 'sway', tags: ['dutch', 'stem'], popularity: 66, specs: { careLevel: 'Medium', lighting: 'Medium – high' } }),
  item({ id: 'plant-ludwigia', name: 'Red Ludwigia', i18n: ['لودویجیا قرمز', 'لودفيجيا حمراء', 'Rote Ludwigie'], category: 'plant', description: 'Deep red stem plant — a striking colour accent for Dutch layouts.', price: 8.5, shape: 'stem-plant', color: '#a61e4d', accentColor: '#f03e3e', defaultSize: { x: 10, y: 26, z: 10 }, animation: 'sway', tags: ['dutch', 'stem', 'red'], popularity: 58, specs: { careLevel: 'Medium', lighting: 'High' } }),
  item({ id: 'plant-java-fern', name: 'Java Fern', i18n: ['سرخس جاوه', 'سرخس جاوة', 'Javafarn'], category: 'plant', description: 'Nearly indestructible epiphyte — tie it to rock or wood.', price: 8.9, shape: 'leafy-plant', color: '#2b8a3e', accentColor: '#40c057', defaultSize: { x: 14, y: 18, z: 12 }, animation: 'sway', tags: ['easy', 'jungle'], popularity: 79, specs: { careLevel: 'Easy', lighting: 'Low' } }),
  item({ id: 'plant-monte-carlo', name: 'Monte Carlo Carpet', i18n: ['فرش مونته کارلو', 'سجادة مونت كارلو', 'Monte-Carlo-Teppich'], category: 'plant', description: 'Low, dense carpeting plant for a lush foreground lawn.', price: 11, shape: 'carpet', color: '#51cf66', defaultSize: { x: 20, y: 3, z: 14 }, tags: ['carpet', 'iwagumi'], popularity: 72, specs: { careLevel: 'Medium', lighting: 'Medium – high' } }),
  item({ id: 'plant-hairgrass', name: 'Dwarf Hairgrass', i18n: ['علف مویی کوتوله', 'عشب الشعر القزم', 'Zwerg-Nadelsimse'], category: 'plant', description: 'Fine grass blades that form a meadow-like carpet.', price: 9.5, shape: 'grass', color: '#69db7c', defaultSize: { x: 12, y: 8, z: 10 }, animation: 'sway', tags: ['carpet', 'nature'], popularity: 63, specs: { careLevel: 'Medium', lighting: 'Medium' } }),
  item({ id: 'plant-vallisneria', name: 'Vallisneria', i18n: ['والیسنریا', 'فاليسنيريا', 'Vallisneria'], category: 'plant', description: 'Tall ribbon-like grass that dances in the current.', price: 6.5, shape: 'grass', color: '#40c057', defaultSize: { x: 10, y: 34, z: 8 }, animation: 'sway', tags: ['background', 'jungle'], popularity: 61, specs: { careLevel: 'Easy', lighting: 'Low – medium' } }),
  item({ id: 'plant-moss-ball', name: 'Marimo Moss Ball', i18n: ['توپ خزه ماریمو', 'كرة طحالب ماريمو', 'Marimo-Mooskugel'], category: 'plant', description: 'Velvety algae sphere — practically indestructible.', price: 5, shape: 'moss-ball', color: '#2b8a3e', defaultSize: { x: 5, y: 5, z: 5 }, tags: ['easy'], popularity: 55, stock: 3, specs: { careLevel: 'Easy' } }),

  // ── Corals ──────────────────────────────────────────────
  item({ id: 'coral-staghorn', name: 'Staghorn Coral', i18n: ['مرجان شاخ گوزنی', 'مرجان قرن الوعل', 'Geweihkoralle'], category: 'coral', description: 'Branching SPS coral in vivid purple.', price: 39, shape: 'branch-coral', color: '#b197fc', accentColor: '#e5dbff', defaultSize: { x: 16, y: 16, z: 14 }, water: 'salt', tags: ['reef', 'sps'], popularity: 68, specs: { careLevel: 'Advanced', lighting: 'High', temperature: '24–27 °C' } }),
  item({ id: 'coral-brain', name: 'Brain Coral', i18n: ['مرجان مغزی', 'مرجان الدماغ', 'Hirnkoralle'], category: 'coral', description: 'Rounded LPS coral with maze-like grooves.', price: 45, shape: 'brain-coral', color: '#ffa94d', accentColor: '#ffe066', defaultSize: { x: 12, y: 8, z: 12 }, water: 'salt', tags: ['reef', 'lps'], popularity: 64, specs: { careLevel: 'Medium', lighting: 'Medium', temperature: '24–27 °C' } }),
  item({ id: 'coral-sea-fan', name: 'Sea Fan', i18n: ['بادبزن دریایی', 'مروحة البحر', 'Seefächer'], category: 'coral', description: 'Delicate gorgonian fan in deep red.', price: 29, shape: 'fan-coral', color: '#e03131', defaultSize: { x: 18, y: 20, z: 3 }, animation: 'sway', water: 'salt', tags: ['reef'], popularity: 49, specs: { careLevel: 'Medium', lighting: 'Medium' } }),
  item({ id: 'coral-anemone', name: 'Bubble-tip Anemone', i18n: ['شقایق نوک‌حبابی', 'شقائق النعمان الفقاعية', 'Blasenanemone'], category: 'coral', description: 'Clownfish favourite with flowing tentacles.', price: 49, discountPercent: 10, shape: 'anemone', color: '#f06595', accentColor: '#ffdeeb', defaultSize: { x: 12, y: 9, z: 12 }, animation: 'sway', water: 'salt', tags: ['reef'], popularity: 74, stock: 2, specs: { careLevel: 'Advanced', lighting: 'High' } }),
  item({ id: 'coral-toadstool', name: 'Toadstool Leather Coral', i18n: ['مرجان چرمی قارچی', 'مرجان الفطر الجلدي', 'Pilzlederkoralle'], category: 'coral', description: 'Hardy soft coral whose polyps sway like a meadow.', price: 32, shape: 'anemone', color: '#d8f5a2', accentColor: '#94d82d', defaultSize: { x: 12, y: 8, z: 12 }, animation: 'sway', water: 'salt', tags: ['reef', 'soft', 'easy'], popularity: 52, specs: { careLevel: 'Easy', lighting: 'Medium' } }),

  // ── Fish ────────────────────────────────────────────────
  item({ id: 'fish-clownfish', name: 'Clownfish', i18n: ['دلقک ماهی', 'سمكة المهرج', 'Clownfisch'], category: 'fish', description: 'Captive-bred orange reef fish with white bands.', price: 24, shape: 'fish', color: '#ff7b00', accentColor: '#ffffff', defaultSize: { x: 8, y: 4, z: 2.4 }, placement: 'water', animation: 'swim', water: 'salt', tags: ['striped', 'reef'], popularity: 95, specs: { temperature: '24–27 °C', careLevel: 'Easy', adultSize: '8 cm' } }),
  item({ id: 'fish-blue-tang', name: 'Blue Tang', i18n: ['تنگ آبی', 'سمكة التانغ الزرقاء', 'Paletten-Doktorfisch'], category: 'fish', description: 'Royal-blue surgeonfish with a yellow tail.', price: 59, shape: 'fish', color: '#1c7ed6', accentColor: '#ffd43b', defaultSize: { x: 12, y: 7, z: 2.6 }, placement: 'water', animation: 'swim', water: 'salt', tags: ['reef'], popularity: 83, stock: 3, specs: { temperature: '24–26 °C', careLevel: 'Medium', adultSize: '25 cm' } }),
  item({ id: 'fish-royal-gramma', name: 'Royal Gramma', i18n: ['گرامای سلطنتی', 'غراما ملكي', 'Königs-Feenbarsch'], category: 'fish', description: 'Purple-to-yellow jewel of the reef, peaceful and hardy.', price: 29, shape: 'fish', color: '#be4bdb', accentColor: '#fcc419', defaultSize: { x: 7, y: 3, z: 1.8 }, placement: 'water', animation: 'swim', water: 'salt', tags: ['reef'], popularity: 57, specs: { temperature: '24–27 °C', careLevel: 'Easy', adultSize: '8 cm' } }),
  item({ id: 'fish-neon-tetra', name: 'Neon Tetra', i18n: ['نئون تترا', 'نيون تترا', 'Neonsalmler'], category: 'fish', description: 'Tiny schooling fish with an electric-blue stripe — buy 6 or more.', price: 3.5, shape: 'fish', color: '#4dabf7', accentColor: '#fa5252', defaultSize: { x: 4, y: 1.4, z: 0.9 }, placement: 'water', animation: 'swim', tags: ['schooling', 'nature'], popularity: 92, stock: 120, specs: { temperature: '22–26 °C', careLevel: 'Easy', adultSize: '4 cm' } }),
  item({ id: 'fish-guppy', name: 'Fancy Guppy', i18n: ['گوپی فانتزی', 'غوبي فاخر', 'Guppy'], category: 'fish', description: 'Colourful livebearer with a flowing tail.', price: 4.5, shape: 'fish', color: '#9775fa', accentColor: '#ff922b', defaultSize: { x: 4.5, y: 2, z: 1 }, placement: 'water', animation: 'swim', tags: ['easy'], popularity: 80, stock: 60, specs: { temperature: '22–28 °C', careLevel: 'Easy', adultSize: '5 cm' } }),
  item({ id: 'fish-betta', name: 'Betta Splendens', i18n: ['ماهی جنگجو', 'سمكة البيتا', 'Kampffisch'], category: 'fish', description: 'Majestic solo fish with sapphire fins. Keep one male per tank.', price: 12, shape: 'fish', color: '#c92a2a', accentColor: '#5c7cfa', defaultSize: { x: 6, y: 3.5, z: 1.4 }, placement: 'water', animation: 'swim', tags: ['solo'], popularity: 77, stock: 9, specs: { temperature: '24–28 °C', careLevel: 'Easy', adultSize: '6 cm' } }),
  item({ id: 'fish-angelfish', name: 'Angelfish', i18n: ['ماهی آنجل', 'سمكة الملاك', 'Skalar'], category: 'fish', description: 'Elegant tall-finned cichlid for planted community tanks.', price: 14, shape: 'angelfish', color: '#e9ecef', accentColor: '#343a40', defaultSize: { x: 10, y: 13, z: 1.6 }, placement: 'water', animation: 'swim', tags: ['jungle'], popularity: 73, specs: { temperature: '24–28 °C', careLevel: 'Medium', adultSize: '15 cm' } }),
  item({ id: 'fish-goldfish', name: 'Fancy Goldfish', i18n: ['ماهی قرمز فانتزی', 'سمكة ذهبية فاخرة', 'Schleierschwanz'], category: 'fish', description: 'Round-bodied coldwater goldfish with a flowing tail.', price: 9, shape: 'fish', color: '#fab005', accentColor: '#ff922b', defaultSize: { x: 10, y: 6, z: 4.5 }, placement: 'water', animation: 'swim', tags: ['coldwater'], popularity: 69, specs: { temperature: '18–22 °C', careLevel: 'Easy', adultSize: '15 cm' } }),

  // ── Decorations ────────────────────────────────────────
  item({ id: 'decor-castle', name: 'Sunken Castle', i18n: ['قلعه غرق‌شده', 'قلعة غارقة', 'Versunkene Burg'], category: 'decoration', description: 'Fairy-tale castle with swim-through towers. Aquarium-safe resin.', price: 32, shape: 'castle', color: '#ced4da', accentColor: '#c92a2a', defaultSize: { x: 18, y: 22, z: 14 }, water: 'both', tags: ['kids'], popularity: 60, specs: { material: 'Resin' } }),
  item({ id: 'decor-chest', name: 'Treasure Chest', i18n: ['صندوق گنج', 'صندوق الكنز', 'Schatztruhe'], category: 'decoration', description: 'Half-open chest spilling golden coins.', price: 15, shape: 'chest', color: '#8d5524', accentColor: '#fcc419', defaultSize: { x: 12, y: 9, z: 8 }, water: 'both', tags: ['kids'], popularity: 47, specs: { material: 'Resin' } }),
  item({ id: 'decor-shipwreck', name: 'Shipwreck', i18n: ['کشتی غرق‌شده', 'حطام سفينة', 'Schiffswrack'], category: 'decoration', description: 'A tilted wooden wreck — perfect hiding spots.', price: 38, shape: 'shipwreck', color: '#7a5230', accentColor: '#e9ecef', defaultSize: { x: 34, y: 20, z: 12 }, water: 'both', popularity: 51, stock: 0, specs: { material: 'Resin' } }),
  item({ id: 'decor-ruins', name: 'Greek Ruins', i18n: ['ویرانه‌های یونانی', 'أطلال يونانية', 'Griechische Ruinen'], category: 'decoration', description: 'Broken marble columns for an ancient vibe.', price: 21, shape: 'ruins', color: '#e9ecef', defaultSize: { x: 20, y: 16, z: 12 }, water: 'both', popularity: 44, specs: { material: 'Resin' } }),

  // ── Equipment ──────────────────────────────────────────
  item({ id: 'eq-filter', name: 'Internal Filter 600', i18n: ['فیلتر داخلی ۶۰۰', 'فلتر داخلي 600', 'Innenfilter 600'], category: 'equipment', description: 'Quiet 3-stage internal filter for tanks up to 200 L.', price: 79, shape: 'filter', color: '#212529', accentColor: '#868e96', defaultSize: { x: 8, y: 24, z: 6 }, water: 'both', tags: ['essential'], popularity: 87, specs: { flow: '600 L/h', power: '7 W', volume: '≤ 200 L' } }),
  item({ id: 'eq-heater', name: 'Heater 100W', i18n: ['بخاری ۱۰۰ وات', 'سخان 100 واط', 'Heizstab 100 W'], category: 'equipment', description: 'Adjustable submersible heater with auto shut-off.', price: 29, shape: 'heater', color: '#dee2e6', accentColor: '#fa5252', defaultSize: { x: 3, y: 26, z: 3 }, water: 'both', tags: ['essential'], popularity: 82, specs: { power: '100 W', temperature: '18–32 °C' } }),
  item({ id: 'eq-led-light', name: 'LED Light Bar Pro', i18n: ['نور LED حرفه‌ای', 'إضاءة LED احترافية', 'LED-Leuchte Pro'], category: 'equipment', description: 'Full-spectrum LED with sunrise/sunset that sits on the rim.', price: 89, discountPercent: 20, shape: 'led-light', color: '#343a40', accentColor: '#e7f5ff', defaultSize: { x: 56, y: 2.5, z: 10 }, placement: 'top', water: 'both', tags: ['essential'], popularity: 90, specs: { power: '36 W', lighting: '6500 K' } }),
  item({ id: 'eq-air-stone', name: 'Air Stone', i18n: ['سنگ هوا', 'حجر الهواء', 'Ausströmerstein'], category: 'equipment', description: 'Disc diffuser for fine oxygen bubbles.', price: 8, shape: 'air-stone', color: '#adb5bd', defaultSize: { x: 6, y: 1.5, z: 6 }, water: 'both', popularity: 46, specs: { material: 'Ceramic' } }),
  item({ id: 'eq-thermometer', name: 'Thermometer', i18n: ['دماسنج', 'ميزان حرارة', 'Thermometer'], category: 'equipment', description: 'Glass stick-on thermometer.', price: 6, shape: 'thermometer', color: '#f1f3f5', accentColor: '#e03131', defaultSize: { x: 1.4, y: 14, z: 1.4 }, water: 'both', popularity: 43, specs: { temperature: '0–40 °C' } }),

  // ── Store-only (no 3D placement) ───────────────────────
  item({ id: 'food-flakes', name: 'Tropical Flake Food', i18n: ['غذای پولکی استوایی', 'طعام رقائق استوائي', 'Tropisches Flockenfutter'], category: 'food', description: 'Complete daily diet with spirulina for all tropical fish.', price: 7.9, buildable: false, shape: 'jar', color: '#f08c00', accentColor: '#1971c2', defaultSize: { x: 7, y: 11, z: 7 }, tags: ['essential', 'daily'], popularity: 91, stock: 80, specs: { contents: '250 ml / 50 g' } }),
  item({ id: 'food-marine', name: 'Marine Pellets', i18n: ['گرانول دریایی', 'حبيبات بحرية', 'Meerwasser-Granulat'], category: 'food', description: 'Slow-sinking pellets rich in krill and garlic for marine fish.', price: 11.5, buildable: false, shape: 'jar', color: '#1c7ed6', accentColor: '#ff6b6b', defaultSize: { x: 7, y: 11, z: 7 }, water: 'salt', tags: ['essential'], popularity: 62, stock: 40, specs: { contents: '250 ml / 120 g' } }),
  item({ id: 'food-bloodworms', name: 'Frozen Bloodworms', i18n: ['کرم خونی منجمد', 'ديدان الدم المجمدة', 'Rote Mückenlarven (Frost)'], category: 'food', description: 'Protein-packed treat cubes. Keep frozen.', price: 6.5, buildable: false, shape: 'kit-box', color: '#c92a2a', accentColor: '#ffffff', defaultSize: { x: 12, y: 9, z: 3 }, water: 'both', popularity: 48, stock: 5, specs: { contents: '100 g (20 cubes)' } }),
  item({ id: 'care-conditioner', name: 'Water Conditioner', i18n: ['تصفیه‌کننده آب', 'مكيف المياه', 'Wasseraufbereiter'], category: 'care', description: 'Removes chlorine and heavy metals instantly — safe for fish & plants.', price: 9.9, buildable: false, shape: 'bottle', color: '#1098ad', accentColor: '#e3fafc', defaultSize: { x: 6, y: 16, z: 6 }, water: 'both', tags: ['essential'], popularity: 94, stock: 70, specs: { contents: '250 ml', volume: '≤ 1000 L' } }),
  item({ id: 'care-bacteria', name: 'Bacteria Starter', i18n: ['باکتری استارتر', 'بكتيريا البدء', 'Filterbakterien'], category: 'care', description: 'Live nitrifying bacteria to cycle new tanks in days, not weeks.', price: 14.9, buildable: false, shape: 'bottle', color: '#f59f00', accentColor: '#fff9db', defaultSize: { x: 6, y: 16, z: 6 }, water: 'both', tags: ['essential', 'setup'], popularity: 78, stock: 35, specs: { contents: '250 ml' } }),
  item({ id: 'care-fertilizer', name: 'Liquid Plant Fertilizer', i18n: ['کود مایع گیاه', 'سماد نباتي سائل', 'Pflanzen-Flüssigdünger'], category: 'care', description: 'All-in-one micro and macro nutrients for lush plant growth.', price: 12.5, buildable: false, shape: 'bottle', color: '#2f9e44', accentColor: '#ebfbee', defaultSize: { x: 6, y: 16, z: 6 }, tags: ['plants'], popularity: 59, stock: 28, specs: { contents: '500 ml' } }),
  item({ id: 'care-test-kit', name: 'Master Test Kit', i18n: ['کیت تست کامل', 'مجموعة اختبار شاملة', 'Wassertest-Set'], category: 'care', description: 'Measures pH, ammonia, nitrite and nitrate — 800 tests.', price: 34.9, discountPercent: 12, buildable: false, shape: 'kit-box', color: '#1864ab', accentColor: '#ffd43b', defaultSize: { x: 16, y: 11, z: 6 }, water: 'both', tags: ['essential', 'setup'], popularity: 75, stock: 4, specs: { contents: '4 tests × 200' } }),
  item({ id: 'care-reef-salt', name: 'Reef Salt Mix', i18n: ['نمک ریف', 'ملح الشعاب', 'Riffsalz'], category: 'care', description: 'Lab-grade sea salt with balanced calcium and magnesium.', price: 39, buildable: false, shape: 'bag', color: '#e7f5ff', accentColor: '#1971c2', defaultSize: { x: 14, y: 20, z: 8 }, water: 'salt', tags: ['reef', 'setup'], popularity: 54, stock: 18, specs: { contents: '10 kg', volume: '300 L' } }),
  item({ id: 'care-fish-net', name: 'Fine Mesh Fish Net', i18n: ['تور ماهی', 'شبكة سمك', 'Kescher'], category: 'care', description: 'Soft, fine mesh that is gentle on fins.', price: 4.9, buildable: false, shape: 'net', color: '#212529', accentColor: '#4dabf7', defaultSize: { x: 10, y: 24, z: 3 }, water: 'both', popularity: 41, stock: 50, specs: { dimensions: '10 × 8 cm' } }),
];

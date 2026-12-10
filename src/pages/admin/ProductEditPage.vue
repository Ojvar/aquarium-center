<template>
  <StateView :loading="loading" :error="notFound ? t('errors.productNotFound') : false">
    <q-form v-if="form" greedy @submit="save">
      <div class="row items-center q-mb-md q-gutter-sm">
        <q-btn flat round icon="arrow_back" class="flip-rtl" :to="{ name: 'admin-products' }" :aria-label="t('common.back')" />
        <div>
          <h1 class="aq-page-title">{{ isNew ? t('admin.products.new') : t('admin.products.edit') }}</h1>
          <div v-if="!isNew" class="aq-subtitle">{{ form.sku }}</div>
        </div>
        <q-space />
        <q-toggle v-model="form.enabled" color="positive" :label="form.enabled ? t('admin.products.enabled') : t('admin.products.disabled')" />
        <q-btn type="submit" unelevated rounded no-caps color="primary" icon="save" :loading="saving" :label="t('common.save')" data-test="product-save" />
      </div>

      <div class="row q-col-gutter-lg">
        <div class="col-12 col-lg-8 column q-gutter-y-lg">
          <section class="aq-card q-pa-lg">
            <div class="section-h">{{ t('admin.products.basics') }}</div>
            <div class="row q-col-gutter-md">
              <q-input v-model="form.name" class="col-12 col-sm-8" outlined :label="t('admin.products.name')" maxlength="80" counter :rules="[rule(isRequired)]" :error="!!errors.name" :error-message="errors.name" data-test="product-name" />
              <q-input v-model="form.sku" class="col-12 col-sm-4" outlined :label="t('admin.products.sku')" maxlength="24" :rules="[rule(isRequired)]" :error="!!errors.sku" :error-message="errors.sku" />
              <q-select v-model="form.category" class="col-12 col-sm-6" outlined emit-value map-options :options="categoryOptions" :label="t('admin.products.category')" @update:model-value="onCategory" />
              <q-select v-model="form.water" class="col-12 col-sm-6" outlined emit-value map-options :options="waterOptions" :label="t('product.water')" />
              <q-input v-model="form.description" class="col-12" outlined type="textarea" autogrow maxlength="600" counter :label="t('admin.products.description')" :error="!!errors.description" :error-message="errors.description" />
            </div>
            <q-expansion-item dense icon="translate" :label="t('admin.products.translations')" class="q-mt-sm">
              <div class="row q-col-gutter-md q-pt-sm">
                <q-input v-for="l in otherLocales" :key="l.id" v-model="names[l.id]" class="col-12 col-sm-4" outlined dense :dir="l.dir" :label="t('admin.products.nameIn', { lang: l.label })" maxlength="80" />
              </div>
            </q-expansion-item>
          </section>

          <section class="aq-card q-pa-lg">
            <div class="section-h">{{ t('admin.products.pricing') }}</div>
            <div class="row q-col-gutter-md">
              <q-input v-model.number="form.price" class="col-12 col-sm-4" outlined type="number" step="0.01" min="0" :label="t('admin.products.price')" :hint="t('admin.products.priceHint')" :rules="[(v: number) => (v >= 0 && v <= 100000) || t('validation.range')]" :error="!!errors.price" :error-message="errors.price" data-test="product-price" />
              <q-input v-model.number="form.discountPercent" class="col-12 col-sm-4" outlined type="number" min="0" max="90" suffix="%" :label="t('admin.products.discount')" :rules="[(v: number) => (Number.isInteger(v) && v >= 0 && v <= 90) || t('validation.range')]" data-test="product-discount" />
              <q-input v-model.number="form.stock" class="col-12 col-sm-4" outlined type="number" min="0" :label="t('admin.products.stock')" :rules="[(v: number) => (Number.isInteger(v) && v >= 0) || t('validation.integer')]" data-test="product-stock" />
            </div>
            <div class="text-muted">{{ t('admin.products.finalPrice') }}: <PriceDisplay :price="form.price || 0" :discount="form.discountPercent || 0" size="sm" /></div>
          </section>

          <section class="aq-card q-pa-lg">
            <div class="section-h">{{ t('admin.products.tagsSpecs') }}</div>
            <q-select v-model="form.tags" outlined multiple use-chips use-input new-value-mode="add-unique" hide-dropdown-icon input-debounce="0" :options="tagOptions" :label="t('admin.products.tags')" :hint="t('admin.products.tagsHint')" :error="!!errors.tags" :error-message="errors.tags" @filter="filterTags" />
            <div class="text-subtitle2 q-mt-lg q-mb-sm">{{ t('product.specs') }}</div>
            <div v-for="(s, i) in specs" :key="i" class="row q-col-gutter-sm items-center q-mb-xs">
              <q-input v-model="s.key" class="col-5" dense outlined maxlength="30" :label="t('admin.products.specKey')" />
              <q-input v-model="s.value" class="col" dense outlined maxlength="80" :label="t('admin.products.specValue')" />
              <div class="col-auto"><q-btn flat round dense icon="close" :aria-label="t('common.remove')" @click="specs.splice(i, 1)" /></div>
            </div>
            <q-btn flat no-caps color="primary" icon="add" :label="t('admin.products.addSpec')" :disable="specs.length >= 12" @click="specs.push({ key: '', value: '' })" />
          </section>

          <section class="aq-card q-pa-lg">
            <div class="section-h">{{ t('admin.products.builder3d') }}</div>
            <q-toggle v-model="form.buildable" :label="t('admin.products.buildable')" class="q-mb-sm" />
            <div class="row q-col-gutter-md">
              <q-select v-model="form.shape" class="col-12 col-sm-4" outlined :options="shapes" :label="t('admin.products.shape')" />
              <q-select v-model="form.placement" class="col-12 col-sm-4" outlined emit-value map-options :options="placementOptions" :label="t('admin.products.placement')" />
              <q-select v-model="form.animation" class="col-12 col-sm-4" outlined emit-value map-options :options="animationOptions" :label="t('admin.products.animation')" />
              <q-input v-model="form.color" class="col-6 col-sm-4" outlined :label="t('admin.products.color')" :rules="[(v: string) => HEX.test(v) || t('validation.color')]">
                <template #append><input v-model="form.color" type="color" class="swatch" :aria-label="t('admin.products.color')" /></template>
              </q-input>
              <q-input v-model="accent" class="col-6 col-sm-4" outlined :label="t('admin.products.accent')" :rules="[(v: string) => !v || HEX.test(v) || t('validation.color')]">
                <template #append><input :value="accent || form.color" type="color" class="swatch" @input="accent = ($event.target as HTMLInputElement).value" :aria-label="t('admin.products.accent')" /></template>
              </q-input>
              <q-input v-model="form.modelUrl" class="col-12 col-sm-4" outlined :label="t('admin.products.modelUrl')" placeholder="models/rock.glb" :error="!!errors.modelUrl" :error-message="errors.modelUrl" />
              <q-input v-for="axis in (['x', 'y', 'z'] as const)" :key="axis" v-model.number="form.defaultSize[axis]" class="col-4" outlined type="number" min="1" max="300" suffix="cm" :label="t('admin.products.size.' + axis)" :rules="[(v: number) => (v > 0 && v <= 300) || t('validation.range')]" />
            </div>
          </section>
        </div>

        <div class="col-12 col-lg-4 side-col">
          <section class="aq-card q-pa-lg">
            <div class="section-h">{{ t('admin.products.preview') }}</div>
            <div class="studio preview-box rounded-borders">
              <img v-if="preview" :src="preview" :alt="form.name" />
              <q-spinner v-else-if="rendering" color="primary" size="36px" class="absolute-center" />
            </div>
            <q-btn flat no-caps color="primary" icon="refresh" class="q-mt-sm" :label="t('admin.products.rerender')" :loading="rendering" @click="renderPreview" />
          </section>
          <section class="aq-card q-pa-lg">
            <div class="section-h">{{ t('admin.products.images') }}</div>
            <div class="text-caption text-muted q-mb-sm">{{ t('admin.products.imagesHint', { n: MAX_IMAGES, kb: Math.round(MAX_IMAGE_BYTES / 1000) }) }}</div>
            <div class="images">
              <div v-for="(img, i) in form.images" :key="i" class="img-tile">
                <img :src="img" alt="" />
                <q-btn round dense size="sm" color="negative" icon="close" class="remove" :aria-label="t('common.remove')" @click="form.images.splice(i, 1)" />
                <q-badge v-if="i === 0" color="primary" class="main-badge" :label="t('admin.products.main')" />
              </div>
              <label v-if="form.images.length < MAX_IMAGES" class="img-tile upload">
                <q-icon name="add_photo_alternate" size="28px" color="primary" />
                <input type="file" accept="image/png,image/jpeg,image/webp" class="hidden-input" data-test="image-upload" @change="onFile" />
              </label>
            </div>
            <div v-if="errors.images" class="text-negative text-caption q-mt-xs">{{ errors.images }}</div>
          </section>
        </div>
      </div>
    </q-form>
  </StateView>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import type { CatalogItem, ItemCategory, LocalizedText } from '@/types';
import PriceDisplay from '@/components/shop/PriceDisplay.vue';
import StateView from '@/components/common/StateView.vue';
import { CATEGORIES } from '@/data/catalog';
import { LOCALES } from '@/i18n';
import { isRequired } from '@/domain/validation';
import { isApiError, useApi } from '@/services';
import { MAX_IMAGE_BYTES, MAX_IMAGES } from '@/services/api/products';
import { useCatalogStore } from '@/stores/catalog';
import { useFeedback, useRules } from '@/composables/useFeedback';
import { deepClone } from '@/utils/clone';
import { fileToDataUrl } from '@/utils/image';

const props = defineProps<{ id?: string | undefined }>();
const { t } = useI18n();
const router = useRouter();
const api = useApi();
const catalog = useCatalogStore();
const { fail, ok } = useFeedback();
const rule = useRules();
const HEX = /^#[0-9a-f]{6}$/i;

const form = ref<CatalogItem | null>(null);
const accent = ref('');
const names = reactive<Record<'fa' | 'ar' | 'de', string>>({ fa: '', ar: '', de: '' });
const specs = ref<Array<{ key: string; value: string }>>([]);
const errors = ref<Record<string, string>>({});
const loading = ref(true);
const notFound = ref(false);
const saving = ref(false);
const preview = ref<string | null>(null);
const rendering = ref(false);
const shapes = ref<string[]>([]);
const allTags = ref<string[]>([]);
const tagOptions = ref<string[]>([]);

const isNew = computed(() => !props.id);
const otherLocales = LOCALES.filter((l): l is (typeof LOCALES)[number] & { id: 'fa' | 'ar' | 'de' } => l.id !== 'en');
const categoryOptions = computed(() => CATEGORIES.map((c) => ({ value: c.id, label: t('categories.' + c.id) })));
const waterOptions = computed(() => (['fresh', 'salt', 'both'] as const).map((w) => ({ value: w, label: t('water.' + w) })));
const placementOptions = computed(() => (['substrate', 'water', 'top'] as const).map((v) => ({ value: v, label: t('admin.products.placements.' + v) })));
const animationOptions = computed(() => (['none', 'swim', 'sway'] as const).map((v) => ({ value: v, label: t('admin.products.animations.' + v) })));

function blank(): CatalogItem {
  return {
    id: '',
    sku: '',
    name: '',
    category: 'food',
    description: '',
    price: 9.9,
    discountPercent: 0,
    stock: 10,
    enabled: true,
    buildable: false,
    water: 'fresh',
    tags: [],
    specs: {},
    images: [],
    createdAt: '',
    popularity: 10,
    shape: 'jar',
    color: '#4dabf7',
    accentColor: '#ffd43b',
    defaultSize: { x: 8, y: 10, z: 8 },
    placement: 'substrate',
    animation: 'none',
  };
}

function onCategory(c: ItemCategory): void {
  if (!form.value) return;
  const meta = CATEGORIES.find((x) => x.id === c);
  if (meta && isNew.value) form.value.buildable = meta.builder;
}

function filterTags(val: string, update: (fn: () => void) => void): void {
  update(() => {
    const v = val.toLowerCase();
    tagOptions.value = allTags.value.filter((tg) => tg.includes(v));
  });
}

function assemble(): CatalogItem | null {
  if (!form.value) return null;
  const nameI18n: LocalizedText = {};
  for (const l of otherLocales) if (names[l.id].trim()) nameI18n[l.id] = names[l.id].trim();
  const specRecord: Record<string, string> = {};
  for (const s of specs.value) if (s.key.trim() && s.value.trim()) specRecord[s.key.trim()] = s.value.trim();
  const { accentColor: _drop, modelUrl, ...rest } = form.value;
  void _drop;
  return {
    ...rest,
    ...(accent.value ? { accentColor: accent.value } : {}),
    ...(modelUrl?.trim() ? { modelUrl: modelUrl.trim() } : {}),
    nameI18n,
    specs: specRecord,
    price: Number(form.value.price),
    discountPercent: Number(form.value.discountPercent),
    stock: Number(form.value.stock),
  };
}

let previewTimer: ReturnType<typeof setTimeout> | undefined;
async function renderPreview(): Promise<void> {
  const p = assemble();
  if (!p || !HEX.test(p.color)) return;
  rendering.value = true;
  try {
    preview.value = await catalog.renderPreview({ ...p, id: p.id || 'preview' });
  } finally {
    rendering.value = false;
  }
}

watch(
  () => (form.value ? [form.value.shape, form.value.color, accent.value, form.value.defaultSize.x, form.value.defaultSize.y, form.value.defaultSize.z] : []),
  () => {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => void renderPreview(), 400);
  },
);

async function onFile(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || !form.value) return;
  try {
    const url = await fileToDataUrl(file, MAX_IMAGE_BYTES);
    form.value.images.push(url);
    delete errors.value.images;
  } catch (err) {
    const code = err instanceof Error ? err.message : 'image_decode';
    errors.value = { ...errors.value, images: t('validation.' + (code === 'image_type' ? 'imageType' : code === 'image_size' ? 'imageTooLarge' : 'imageDecode')) };
  }
}

async function save(): Promise<void> {
  const p = assemble();
  if (!p) return;
  saving.value = true;
  errors.value = {};
  try {
    const saved = await api.products.save(p);
    await catalog.load(true);
    void catalog.ensureThumbnails();
    ok(t('admin.products.saved'));
    if (isNew.value) await router.replace({ name: 'admin-product-edit', params: { id: saved.id } });
  } catch (e) {
    if (isApiError(e) && e.code === 'validation') errors.value = Object.fromEntries(Object.entries(e.fields).map(([k, v]) => [k, t(v)]));
    fail(e);
  } finally {
    saving.value = false;
  }
}

async function load(): Promise<void> {
  loading.value = true;
  notFound.value = false;
  try {
    const [{ shapeKeys }, tagList] = await Promise.all([import('@/three/objects/registry'), api.products.tags()]);
    shapes.value = shapeKeys();
    allTags.value = tagList.map((x) => x.tag);
    const p = props.id ? await api.products.get(props.id) : blank();
    form.value = deepClone(p);
    accent.value = p.accentColor ?? '';
    for (const l of otherLocales) names[l.id] = p.nameI18n?.[l.id] ?? '';
    specs.value = Object.entries(p.specs).map(([key, value]) => ({ key, value }));
    void renderPreview();
  } catch {
    notFound.value = true;
  } finally {
    loading.value = false;
  }
}

watch(() => props.id, load);
onMounted(load);
</script>

<style scoped>
.section-h {
  font-weight: 700;
  font-size: 1.02rem;
  margin-bottom: 14px;
}
.side-col > section + section {
  margin-top: 24px;
}
.preview-box {
  position: relative;
  aspect-ratio: 1 / 1;
  border-radius: 14px;
}
.preview-box img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 8%;
  z-index: 1;
}
.images {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.img-tile {
  position: relative;
  aspect-ratio: 1 / 1;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--aq-border);
}
.img-tile img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.img-tile .remove {
  position: absolute;
  top: 4px;
  inset-inline-end: 4px;
}
.main-badge {
  position: absolute;
  bottom: 4px;
  inset-inline-start: 4px;
}
.upload {
  display: flex;
  align-items: center;
  justify-content: center;
  border-style: dashed;
  cursor: pointer;
  background: #f7fbfd;
}
.hidden-input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}
.swatch {
  width: 28px;
  height: 28px;
  border: 0;
  padding: 0;
  background: none;
  cursor: pointer;
}
</style>

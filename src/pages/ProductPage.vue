<template>
  <q-page class="aq-page">
    <StateView :loading="loading" :error="notFound ? t('errors.productNotFound') : false" :retry="load">
      <template v-if="product">
        <q-breadcrumbs class="q-mb-md text-muted" active-color="primary">
          <q-breadcrumbs-el :label="t('nav.shop')" :to="{ name: 'shop' }" />
          <q-breadcrumbs-el :label="t('categories.' + product.category)" :to="{ name: 'shop', query: { cat: product.category } }" />
          <q-breadcrumbs-el :label="name" />
        </q-breadcrumbs>
        <div class="row q-col-gutter-xl">
          <div class="col-12 col-md-6">
            <div class="aq-card q-pa-sm">
              <ProductImage :product="product" :index="imageIndex" ratio="1 / 1" />
            </div>
            <div v-if="product.images.length > 1" class="row q-gutter-sm q-mt-sm">
              <button v-for="(img, i) in product.images" :key="i" class="thumb-btn" :class="{ active: i === imageIndex }" :aria-label="t('product.image', { n: i + 1 })" @click="imageIndex = i">
                <img :src="img" alt="" />
              </button>
            </div>
          </div>
          <div class="col-12 col-md-6">
            <div class="text-caption text-muted text-uppercase">{{ t('categories.' + product.category) }} · {{ product.sku }}</div>
            <h1 class="product-title" data-test="product-title">{{ name }}</h1>
            <PriceDisplay :price="product.price" :discount="product.discountPercent" size="lg" />
            <div class="q-mt-sm"><StockBadge :stock="product.stock" /></div>
            <p class="description q-mt-md">{{ description }}</p>

            <div class="row items-center q-gutter-md q-mt-md">
              <QtyStepper v-model="qty" :max="Math.max(1, Math.min(product.stock, 99))" />
              <q-btn unelevated rounded no-caps size="lg" color="primary" icon="add_shopping_cart" :label="t('shop.addToCart')" :disable="product.stock <= 0" data-test="pdp-add" @click="addToCart(product, qty)" />
              <q-btn round outline :color="wished ? 'negative' : 'grey-7'" :icon="wished ? 'favorite' : 'favorite_border'" :aria-label="t('wishlist.toggle')" data-test="pdp-wish" @click="toggleWishlist(product)" />
            </div>
            <q-btn v-if="product.buildable" flat no-caps color="secondary" icon="view_in_ar" class="q-mt-md" :label="t('product.tryInBuilder')" :to="{ name: 'builder', query: { add: product.id } }" />

            <div class="perks q-mt-lg">
              <div><q-icon name="local_shipping" color="primary" /> {{ t('product.perkShipping', { amount: formatPrice(FREE_SHIPPING_THRESHOLD) }) }}</div>
              <div><q-icon name="pets" color="primary" /> {{ t('product.perkLive') }}</div>
              <div><q-icon name="support_agent" color="primary" /> {{ t('product.perkSupport') }}</div>
            </div>

            <q-separator class="q-my-lg" />
            <div class="text-subtitle1 text-weight-bold q-mb-sm">{{ t('product.specs') }}</div>
            <q-markup-table flat bordered dense class="specs">
              <tbody>
                <tr>
                  <td class="text-muted">{{ t('product.water') }}</td>
                  <td>{{ t('water.' + product.water) }}</td>
                </tr>
                <tr v-for="(v, k) in product.specs" :key="k">
                  <td class="text-muted">{{ specLabel(String(k)) }}</td>
                  <td>{{ v }}</td>
                </tr>
              </tbody>
            </q-markup-table>
            <div v-if="product.tags.length" class="q-mt-md">
              <q-chip v-for="tag in product.tags" :key="tag" dense outline color="primary" clickable @click="goTag(tag)">#{{ tag }}</q-chip>
            </div>
          </div>
        </div>

        <section v-if="related.length" class="q-mt-xl">
          <h2 class="text-h6 text-weight-bold">{{ t('product.related') }}</h2>
          <div class="product-grid">
            <ProductCard v-for="p in related" :key="p.id" :product="p" />
          </div>
        </section>
      </template>
    </StateView>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import type { CatalogItem } from '@/types';
import ProductImage from '@/components/shop/ProductImage.vue';
import PriceDisplay from '@/components/shop/PriceDisplay.vue';
import StockBadge from '@/components/shop/StockBadge.vue';
import ProductCard from '@/components/shop/ProductCard.vue';
import QtyStepper from '@/components/common/QtyStepper.vue';
import StateView from '@/components/common/StateView.vue';
import { useApi } from '@/services';
import { useCatalogStore } from '@/stores/catalog';
import { useWishlistStore } from '@/stores/wishlist';
import { useShopActions } from '@/composables/useShopActions';
import { FREE_SHIPPING_THRESHOLD } from '@/domain/pricing';
import { formatPrice, productDescription, productName } from '@/utils/format';

const props = defineProps<{ id: string }>();
const i18n = useI18n();
const { t } = i18n;
const router = useRouter();
const api = useApi();
const catalog = useCatalogStore();
const wishlist = useWishlistStore();
const { addToCart, toggleWishlist } = useShopActions();

const product = ref<CatalogItem | null>(null);
const loading = ref(true);
const notFound = ref(false);
const qty = ref(1);
const imageIndex = ref(0);

const name = computed(() => (product.value ? productName(product.value) : ''));
const description = computed(() => (product.value ? productDescription(product.value) : ''));
const wished = computed(() => (product.value ? wishlist.has(product.value.id) : false));
const related = computed(() => {
  const p = product.value;
  if (!p) return [];
  return catalog.items.filter((x) => x.id !== p.id && (x.category === p.category || x.tags.some((tg) => p.tags.includes(tg)))).slice(0, 4);
});

function specLabel(key: string): string {
  return i18n.te('specs.' + key) ? t('specs.' + key) : key;
}

function goTag(tag: string): void {
  void router.push({ name: 'shop', query: { q: tag } });
}

async function load(): Promise<void> {
  loading.value = true;
  notFound.value = false;
  qty.value = 1;
  imageIndex.value = 0;
  try {
    product.value = await api.products.get(props.id);
  } catch {
    product.value = null;
    notFound.value = true;
  } finally {
    loading.value = false;
  }
}

watch(() => props.id, load);
onMounted(() => {
  void load();
  void catalog.ensureThumbnails();
});
</script>

<style scoped>
.product-title {
  font-size: clamp(1.6rem, 3vw, 2.2rem);
  font-weight: 800;
  margin: 6px 0 10px;
  line-height: 1.15;
}
.description {
  font-size: 1.02rem;
  line-height: 1.65;
  color: #34495e;
}
.perks {
  display: grid;
  gap: 8px;
  font-size: 0.9rem;
}
.perks .q-icon {
  margin-inline-end: 6px;
}
.thumb-btn {
  width: 64px;
  height: 64px;
  border-radius: 10px;
  overflow: hidden;
  border: 2px solid transparent;
  padding: 0;
  cursor: pointer;
  background: #fff;
}
.thumb-btn.active {
  border-color: var(--aq-turquoise);
}
.thumb-btn img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.specs td:first-child {
  width: 40%;
}
.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}
@media (max-width: 599px) {
  .product-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
}
</style>

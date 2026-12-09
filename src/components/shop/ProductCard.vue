<template>
  <q-card flat class="product-card aq-card column no-wrap" :data-test="'product-' + product.id">
    <router-link :to="{ name: 'product', params: { id: product.id } }" class="image-link" :aria-label="name">
      <ProductImage :product="product">
        <div class="badges">
          <q-badge v-if="product.discountPercent > 0" color="negative" :label="'−' + formatPercent(product.discountPercent)" />
          <q-badge v-if="product.buildable" color="secondary" class="q-ml-xs">
            <q-icon name="view_in_ar" size="12px" class="q-mr-xs" />3D
          </q-badge>
        </div>
      </ProductImage>
    </router-link>
    <q-btn
      round
      flat
      dense
      class="wish-btn"
      :icon="wished ? 'favorite' : 'favorite_border'"
      :color="wished ? 'negative' : 'grey-7'"
      :aria-label="t('wishlist.toggle')"
      @click="toggleWish"
    />
    <div class="q-pa-md column col">
      <div class="text-caption text-muted">{{ t('categories.' + product.category) }}</div>
      <router-link :to="{ name: 'product', params: { id: product.id } }" class="title ellipsis-2-lines">{{ name }}</router-link>
      <q-space />
      <div class="row items-center justify-between q-mt-sm no-wrap">
        <PriceDisplay :price="product.price" :discount="product.discountPercent" size="sm" :show-badge="false" />
        <q-btn
          round
          unelevated
          dense
          color="primary"
          icon="add_shopping_cart"
          :disable="product.stock <= 0"
          :aria-label="t('shop.addToCart')"
          data-test="add-to-cart"
          @click="add"
        />
      </div>
      <StockBadge :stock="product.stock" class="q-mt-xs" />
    </div>
  </q-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { CatalogItem } from '@/types';
import ProductImage from './ProductImage.vue';
import PriceDisplay from './PriceDisplay.vue';
import StockBadge from './StockBadge.vue';
import { useShopActions } from '@/composables/useShopActions';
import { useWishlistStore } from '@/stores/wishlist';
import { formatPercent, productName } from '@/utils/format';

const props = defineProps<{ product: CatalogItem }>();
const { t } = useI18n();
const wishlist = useWishlistStore();
const { addToCart, toggleWishlist } = useShopActions();
const name = computed(() => productName(props.product));
const wished = computed(() => wishlist.has(props.product.id));

function add(): void {
  addToCart(props.product, 1);
}
function toggleWish(): void {
  void toggleWishlist(props.product);
}
</script>

<style scoped>
.product-card {
  position: relative;
  height: 100%;
  overflow: hidden;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease;
}
.product-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--aq-shadow-lg);
}
.image-link {
  display: block;
  padding: 8px 8px 0;
}
.badges {
  position: absolute;
  top: 10px;
  inset-inline-start: 10px;
  z-index: 2;
}
.wish-btn {
  position: absolute;
  top: 12px;
  inset-inline-end: 12px;
  background: rgba(255, 255, 255, 0.9);
  z-index: 3;
}
.title {
  color: var(--aq-text);
  font-weight: 600;
  text-decoration: none;
  line-height: 1.3;
  min-height: 2.6em;
}
.title:hover {
  color: var(--aq-turquoise);
}
</style>

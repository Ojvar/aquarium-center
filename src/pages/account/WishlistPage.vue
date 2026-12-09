<template>
  <StateView :empty="!items.length" empty-icon="favorite_border" :empty-title="t('wishlist.empty')" :empty-text="t('wishlist.emptyHint')">
    <div class="grid">
      <ProductCard v-for="p in items" :key="p.id" :product="p" />
    </div>
    <template #empty-action>
      <q-btn unelevated rounded no-caps color="primary" icon="storefront" :label="t('home.ctaShop')" :to="{ name: 'shop' }" />
    </template>
  </StateView>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import type { CatalogItem } from '@/types';
import ProductCard from '@/components/shop/ProductCard.vue';
import StateView from '@/components/common/StateView.vue';
import { useCatalogStore } from '@/stores/catalog';
import { useWishlistStore } from '@/stores/wishlist';

const { t } = useI18n();
const catalog = useCatalogStore();
const wishlist = useWishlistStore();
const items = computed(() => wishlist.ids.map((id) => catalog.get(id)).filter((p): p is CatalogItem => !!p));

onMounted(() => {
  void wishlist.refresh();
  void catalog.ensureThumbnails();
});
</script>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 16px;
}
@media (max-width: 599px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
}
</style>

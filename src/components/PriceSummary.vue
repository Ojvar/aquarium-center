<template>
  <div>
    <div class="section-title q-mb-sm">{{ t('builder.summary.title') }}</div>
    <q-list separator class="summary-list">
      <q-item v-for="line in design.priceLines" :key="line.key" class="q-px-none">
        <q-item-section>
          <q-item-label class="text-weight-medium">{{ line.label }}</q-item-label>
          <q-item-label caption>{{ line.category === 'tank' ? t('builder.summary.tank') : t('categories.' + line.category) }} · {{ t('builder.summary.each', { price: formatPrice(line.unitPrice) }) }}</q-item-label>
        </q-item-section>
        <q-item-section side class="row no-wrap items-center">
          <div v-if="line.key !== 'tank'" class="row no-wrap items-center qty">
            <q-btn flat round dense size="xs" icon="remove" :aria-label="t('cart.decrease')" @click="decrement(line.key)" />
            <span class="q-px-xs tabular">{{ formatNumber(line.quantity) }}</span>
            <q-btn flat round dense size="xs" icon="add" :aria-label="t('cart.increase')" @click="design.addItem(line.key)" />
          </div>
          <div class="price-tag">{{ formatPrice(line.total) }}</div>
        </q-item-section>
      </q-item>
    </q-list>

    <div class="total row items-center justify-between q-mt-md">
      <span class="text-subtitle1">{{ t('builder.summary.designTotal') }}</span>
      <span class="text-h6 price-tag text-primary" data-test="design-total">{{ formatPrice(design.total) }}</span>
    </div>

    <div v-if="design.recommendations.length" class="q-mt-lg">
      <div class="section-title q-mb-xs">{{ t('builder.summary.recommended') }}</div>
      <div class="text-caption text-muted q-mb-sm">{{ t('builder.summary.recommendedHint') }}</div>
      <q-list dense>
        <q-item v-for="r in design.recommendations" :key="r.product.id" class="q-px-none rec">
          <q-item-section avatar>
            <q-avatar rounded size="40px" class="rec-img">
              <img v-if="catalog.imageOf(r.product)" :src="catalog.imageOf(r.product)!" alt="" />
            </q-avatar>
          </q-item-section>
          <q-item-section>
            <q-item-label lines="1">{{ productName(r.product) }}</q-item-label>
            <q-item-label caption>
              <q-badge v-if="r.essential" color="accent" text-color="dark" class="q-mr-xs">{{ t('builder.summary.essential') }}</q-badge>{{ t('recommend.' + r.reason) }}
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <div class="column items-end">
              <span class="price-tag text-caption">{{ formatPrice(effectivePrice(r.product)) }}</span>
              <q-btn flat dense round size="sm" color="primary" :icon="r.product.buildable ? 'add_circle' : 'add_shopping_cart'" :aria-label="t('shop.addToCart')" @click="addRec(r.product)" />
            </div>
          </q-item-section>
        </q-item>
      </q-list>
    </div>

    <div class="setup q-mt-md q-pa-sm">
      <div class="row items-center justify-between">
        <span><q-icon name="calculate" class="q-mr-xs" />{{ t('builder.summary.setupCost') }}</span>
        <span class="text-weight-bold price-tag" data-test="setup-cost">{{ formatPrice(design.setupCost) }}</span>
      </div>
      <div class="text-caption text-muted">{{ t('builder.summary.setupHint') }}</div>
    </div>

    <div class="column q-gutter-sm q-mt-md">
      <q-btn unelevated no-caps color="primary" text-color="dark" icon="add_shopping_cart" :label="t('builder.addToCart')" data-test="design-to-cart" @click="addToCart" />
      <q-btn outline no-caps color="primary" icon="save" :label="t('builder.save')" @click="save" />
      <q-btn flat no-caps color="grey-4" icon="upload" :label="t('builder.submitGallery')" @click="submitToGallery" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { CatalogItem } from '@/types';
import { useDesignStore } from '@/stores/design';
import { useCatalogStore } from '@/stores/catalog';
import { useDesignActions } from '@/composables/useDesignActions';
import { useShopActions } from '@/composables/useShopActions';
import { effectivePrice } from '@/domain/pricing';
import { formatNumber, formatPrice, productName } from '@/utils/format';

const { t } = useI18n();
const design = useDesignStore();
const catalog = useCatalogStore();
const { save, addToCart, submitToGallery } = useDesignActions();
const shop = useShopActions();

function decrement(catalogId: string): void {
  const last = [...design.items].reverse().find((i) => i.catalogId === catalogId);
  if (last) design.removeItem(last.id);
}

/** Buildable products go into the tank; consumables go straight to the cart. */
function addRec(p: CatalogItem): void {
  if (p.buildable) design.addItem(p.id);
  else shop.addToCart(p, 1);
}
</script>

<style scoped>
.qty {
  border: 1px solid rgba(144, 224, 239, 0.18);
  border-radius: 999px;
  margin-bottom: 2px;
}
.total {
  border-top: 1px dashed rgba(144, 224, 239, 0.25);
  padding-top: 10px;
}
.rec-img {
  background: radial-gradient(circle, #ffffff 0%, #dde9f0 100%);
}
.rec-img img {
  object-fit: contain;
  padding: 3px;
}
.setup {
  border-radius: 10px;
  background: rgba(61, 219, 217, 0.08);
  border: 1px solid rgba(61, 219, 217, 0.2);
}
</style>

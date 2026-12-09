<template>
  <q-page class="aq-page">
    <h1 class="aq-page-title q-mb-lg">{{ t('cart.title') }}</h1>
    <StateView :empty="cart.lines.length === 0" empty-icon="shopping_bag" :empty-title="t('cart.empty')" :empty-text="t('cart.emptyHint')">
      <div class="row q-col-gutter-lg">
        <div class="col-12 col-md-8">
          <q-banner v-if="cart.issues.length" rounded class="bg-orange-1 text-orange-10 q-mb-md" data-test="stock-warning">
            <template #avatar><q-icon name="inventory_2" /></template>
            <div class="text-weight-bold">{{ t('cart.stockProblem') }}</div>
            <div v-for="i in cart.issues" :key="i.productId" class="text-caption">
              {{ issueText(i) }}
            </div>
          </q-banner>
          <div class="aq-card">
            <div v-for="v in cart.views" :key="v.line.id" class="cart-line row items-center no-wrap q-pa-md" :data-test="'cart-line-' + (v.product?.id ?? 'tank')">
              <router-link v-if="v.product" :to="{ name: 'product', params: { id: v.product.id } }" class="line-img">
                <ProductImage :product="v.product" />
              </router-link>
              <div v-else class="line-img tank-img flex flex-center"><q-icon name="crop_square" size="34px" color="primary" /></div>
              <div class="col q-px-md">
                <div class="text-weight-bold ellipsis-2-lines">{{ v.product ? productName(v.product) : tankName(v.line) }}</div>
                <div class="text-caption text-muted">{{ v.product ? t('categories.' + v.product.category) : t('cart.customTank') }}</div>
                <div class="row items-center q-gutter-sm q-mt-xs">
                  <PriceDisplay :price="v.listPrice" :discount="v.product?.discountPercent ?? 0" size="sm" :show-badge="false" />
                  <StockBadge v-if="v.product" :stock="v.product.stock" />
                </div>
                <div v-if="!v.product && v.line.kind === 'product'" class="text-negative text-caption">{{ t('cart.unavailable') }}</div>
              </div>
              <div class="column items-end q-gutter-xs">
                <QtyStepper :model-value="v.line.quantity" :max="v.product ? Math.max(1, Math.min(v.product.stock, 99)) : 5" @update:model-value="(q) => cart.setQuantity(v.line.id, q)" />
                <div class="text-weight-bold tabular">{{ formatPrice(v.total) }}</div>
                <q-btn flat dense no-caps size="sm" color="grey-7" icon="delete_outline" :label="t('common.remove')" @click="cart.remove(v.line.id)" />
              </div>
            </div>
          </div>
          <div class="row q-mt-md q-gutter-sm">
            <q-btn flat no-caps color="primary" icon="arrow_back" class="flip-rtl" :label="t('cart.continue')" :to="{ name: 'shop' }" />
            <q-space />
            <q-btn flat no-caps color="grey-7" icon="remove_shopping_cart" :label="t('cart.clear')" @click="confirmClear" />
          </div>
        </div>
        <div class="col-12 col-md-4">
          <CartSummary :totals="cart.totals">
            <q-btn unelevated rounded no-caps size="lg" color="primary" class="full-width" icon="lock" :label="t('cart.checkout')" :disable="cart.issues.length > 0" :to="{ name: 'checkout' }" data-test="go-checkout" />
            <div class="row justify-center q-gutter-sm q-mt-md text-muted text-caption">
              <span><q-icon name="payments" /> {{ t('payment.cod') }}</span>
              <span><q-icon name="credit_card" /> {{ t('payment.card') }}</span>
            </div>
          </CartSummary>
        </div>
      </div>
      <template #empty-action>
        <div class="row q-gutter-sm justify-center">
          <q-btn unelevated rounded no-caps color="primary" icon="storefront" :label="t('home.ctaShop')" :to="{ name: 'shop' }" />
          <q-btn outline rounded no-caps color="primary" icon="view_in_ar" :label="t('home.ctaBuild')" :to="{ name: 'builder' }" />
        </div>
      </template>
    </StateView>
  </q-page>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import type { CartLine } from '@/types';
import type { StockIssue } from '@/domain/inventory';
import ProductImage from '@/components/shop/ProductImage.vue';
import PriceDisplay from '@/components/shop/PriceDisplay.vue';
import StockBadge from '@/components/shop/StockBadge.vue';
import CartSummary from '@/components/shop/CartSummary.vue';
import QtyStepper from '@/components/common/QtyStepper.vue';
import StateView from '@/components/common/StateView.vue';
import { useCartStore } from '@/stores/cart';
import { useCatalogStore } from '@/stores/catalog';
import { formatPrice, productName } from '@/utils/format';

const $q = useQuasar();
const { t } = useI18n();
const cart = useCartStore();
const catalog = useCatalogStore();

function tankName(line: CartLine): string {
  if (line.kind !== 'tank') return '';
  const tk = line.tank;
  return t('cart.tankLine', { w: tk.width, h: tk.height, d: tk.depth, style: t('tankStyles.' + tk.style) });
}

function issueText(i: StockIssue): string {
  const p = catalog.get(i.productId);
  const name = p ? productName(p) : i.productId;
  return t('stockIssue.' + i.reason, { name, n: i.available });
}

function confirmClear(): void {
  $q.dialog({ title: t('cart.clear'), message: t('cart.clearConfirm'), cancel: { flat: true, label: t('common.cancel') }, ok: { label: t('cart.clear'), color: 'negative', unelevated: true } }).onOk(() => cart.clear());
}

onMounted(() => {
  void catalog.load(true).then(() => catalog.ensureThumbnails());
});
</script>

<style scoped>
.cart-line + .cart-line {
  border-top: 1px solid var(--aq-border);
}
.line-img {
  width: 84px;
  flex: 0 0 84px;
  display: block;
}
.tank-img {
  height: 84px;
  border-radius: 14px;
  background: var(--aq-foam);
}
@media (max-width: 599px) {
  .line-img {
    width: 64px;
    flex-basis: 64px;
  }
  .tank-img {
    height: 64px;
  }
}
</style>

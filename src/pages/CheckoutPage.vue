<template>
  <q-page class="aq-page">
    <h1 class="aq-page-title q-mb-lg">{{ t('checkout.title') }}</h1>
    <StateView :empty="cart.lines.length === 0" empty-icon="shopping_bag" :empty-title="t('cart.empty')">
      <q-form ref="form" class="row q-col-gutter-lg" greedy @submit="placeOrder">
        <div class="col-12 col-md-8 column q-gutter-y-lg">
          <section class="aq-card q-pa-lg">
            <div class="step-title"><span class="num">1</span>{{ t('checkout.contact') }}</div>
            <q-input v-model="email" outlined type="email" :label="t('auth.email')" autocomplete="email" maxlength="120" :rules="[rule(isEmail)]" lazy-rules data-test="co-email" />
          </section>
          <section class="aq-card q-pa-lg">
            <div class="step-title"><span class="num">2</span>{{ t('checkout.shippingAddress') }}</div>
            <AddressForm v-model="address" />
            <q-checkbox v-model="saveAddress" :label="t('checkout.saveAddress')" />
          </section>
          <section class="aq-card q-pa-lg">
            <div class="step-title"><span class="num">3</span>{{ t('checkout.payment') }}</div>
            <div class="pay-options">
              <label v-for="m in methods" :key="m.id" class="pay-option" :class="{ active: method === m.id }" :data-test="'pay-' + m.id">
                <q-radio v-model="method" :val="m.id" />
                <q-icon :name="m.icon" size="26px" color="primary" class="q-mx-sm" />
                <div>
                  <div class="text-weight-bold">{{ t('payment.' + m.id) }}</div>
                  <div class="text-caption text-muted">{{ t('payment.' + m.id + 'Hint') }}</div>
                </div>
              </label>
            </div>
            <div v-if="method === 'card'" class="row q-col-gutter-md q-mt-sm">
              <q-input v-model="card.name" class="col-12" outlined :label="t('payment.cardName')" autocomplete="cc-name" maxlength="60" :error="!!cardErrors.name" :error-message="cardErrors.name" data-test="card-name" />
              <q-input v-model="card.number" class="col-12" outlined :label="t('payment.cardNumber')" autocomplete="cc-number" inputmode="numeric" mask="#### #### #### ####" :error="!!cardErrors.number" :error-message="cardErrors.number" data-test="card-number">
                <template #append><q-icon name="credit_card" /></template>
              </q-input>
              <q-input v-model="card.expiry" class="col-6" outlined :label="t('payment.cardExpiry')" autocomplete="cc-exp" mask="##/##" placeholder="MM/YY" :error="!!cardErrors.expiry" :error-message="cardErrors.expiry" data-test="card-expiry" />
              <q-input v-model="card.cvc" class="col-6" outlined :label="t('payment.cardCvc')" autocomplete="cc-csc" mask="####" inputmode="numeric" :error="!!cardErrors.cvc" :error-message="cardErrors.cvc" data-test="card-cvc" />
              <div class="col-12 text-caption text-muted"><q-icon name="info" /> {{ t('payment.testCards') }}</div>
            </div>
          </section>
          <section class="aq-card q-pa-lg">
            <div class="step-title"><span class="num">4</span>{{ t('checkout.note') }}</div>
            <q-input v-model="note" outlined autogrow type="textarea" maxlength="500" counter :label="t('checkout.notePlaceholder')" />
          </section>
        </div>
        <div class="col-12 col-md-4">
          <div class="sticky">
            <CartSummary :totals="cart.totals">
              <q-list dense class="q-mb-md">
                <q-item v-for="v in cart.views" :key="v.line.id" class="q-px-none">
                  <q-item-section>
                    <q-item-label lines="1">{{ v.product ? productName(v.product) : t('cart.customTank') }}</q-item-label>
                    <q-item-label caption>× {{ formatNumber(v.line.quantity) }}</q-item-label>
                  </q-item-section>
                  <q-item-section side class="tabular">{{ formatPrice(v.total) }}</q-item-section>
                </q-item>
              </q-list>
              <q-banner v-if="cart.issues.length" rounded dense class="bg-orange-1 text-orange-10 q-mb-md">{{ t('cart.stockProblem') }}</q-banner>
              <q-btn type="submit" unelevated rounded no-caps size="lg" color="primary" class="full-width" icon="lock" :loading="placing" :disable="cart.issues.length > 0" :label="t('checkout.place', { amount: formatPrice(cart.totals.total) })" data-test="place-order" />
              <div class="text-caption text-muted q-mt-sm text-center">{{ t('checkout.demoNote') }}</div>
            </CartSummary>
          </div>
        </div>
      </q-form>
    </StateView>
  </q-page>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import type { Address, PaymentMethodId } from '@/types';
import AddressForm from '@/components/account/AddressForm.vue';
import CartSummary from '@/components/shop/CartSummary.vue';
import StateView from '@/components/common/StateView.vue';
import { useApi, isApiError } from '@/services';
import { validateCard, type CardDetails } from '@/services/payment';
import { isEmail } from '@/domain/validation';
import { useAuthStore } from '@/stores/auth';
import { useCartStore } from '@/stores/cart';
import { useCatalogStore } from '@/stores/catalog';
import { useFeedback, useRules } from '@/composables/useFeedback';
import { activeCurrency, formatNumber, formatPrice, productName } from '@/utils/format';

const { t } = useI18n();
const router = useRouter();
const api = useApi();
const auth = useAuthStore();
const cart = useCartStore();
const catalog = useCatalogStore();
const { fail, ok } = useFeedback();
const rule = useRules();

const user = auth.user;
const email = ref(user?.email ?? '');
const address = ref<Address>(
  user?.address ? { ...user.address } : { fullName: user?.name ?? '', phone: user?.phone ?? '', line1: '', city: '', postalCode: '', country: '' },
);
const saveAddress = ref(!user?.address);
const method = ref<PaymentMethodId>('cod');
const card = reactive<CardDetails>({ name: user?.name ?? '', number: '', expiry: '', cvc: '' });
const cardErrors = ref<Record<string, string>>({});
const note = ref('');
const placing = ref(false);

const methods: Array<{ id: PaymentMethodId; icon: string }> = [
  { id: 'cod', icon: 'payments' },
  { id: 'card', icon: 'credit_card' },
];

async function placeOrder(): Promise<void> {
  cardErrors.value = {};
  if (method.value === 'card') {
    const errs = validateCard(card);
    if (Object.keys(errs).length) {
      cardErrors.value = Object.fromEntries(Object.entries(errs).map(([k, v]) => [k, t(v)]));
      return;
    }
  }
  placing.value = true;
  try {
    const order = await api.orders.place({
      lines: cart.lines,
      email: email.value.trim(),
      address: address.value,
      paymentMethod: method.value,
      ...(method.value === 'card' ? { card: { ...card } } : {}),
      customerNote: note.value.trim(),
      currency: activeCurrency.value,
    });
    if (saveAddress.value && auth.user) {
      await auth.updateProfile({ name: auth.user.name, phone: address.value.phone, address: { ...address.value } });
    }
    cart.clear();
    await catalog.load(true);
    ok(t('checkout.success', { number: order.number }));
    await router.replace({ name: 'account-order', params: { id: order.id }, query: { placed: '1' } });
  } catch (e) {
    if (isApiError(e) && e.code === 'out_of_stock') await catalog.load(true);
    fail(e);
  } finally {
    placing.value = false;
  }
}
</script>

<style scoped>
.step-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  font-size: 1.05rem;
  margin-bottom: 16px;
}
.num {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--aq-foam);
  color: var(--aq-turquoise);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
}
.pay-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
@media (max-width: 599px) {
  .pay-options {
    grid-template-columns: 1fr;
  }
}
.pay-option {
  display: flex;
  align-items: center;
  border: 1.5px solid var(--aq-border);
  border-radius: 14px;
  padding: 12px;
  cursor: pointer;
}
.pay-option.active {
  border-color: var(--aq-turquoise);
  background: #f2fcfd;
}
.sticky {
  position: sticky;
  top: 84px;
}
</style>

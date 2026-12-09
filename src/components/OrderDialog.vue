<template>
  <q-dialog
    :model-value="modelValue"
    :maximized="$q.screen.lt.sm"
    persistent
    transition-show="slide-up"
    transition-hide="slide-down"
    @update:model-value="(v) => emit('update:modelValue', v)"
    @before-show="onShow"
  >
    <q-card class="order-card column no-wrap">
      <q-card-section class="row items-center q-pb-sm">
        <q-icon
          :name="order ? 'task_alt' : 'shopping_cart_checkout'"
          color="primary"
          size="24px"
          class="q-mr-sm"
        />
        <div class="text-h6">{{ order ? 'Order confirmed' : 'Review & order' }}</div>
        <q-space />
        <q-btn flat round dense icon="close" aria-label="Close" @click="close" />
      </q-card-section>
      <q-separator />

      <!-- Confirmation -->
      <q-card-section v-if="order" class="col scroll text-center q-pa-lg">
        <q-icon name="check_circle" color="positive" size="64px" />
        <div class="text-h5 q-mt-sm">Thank you, {{ order.customer.name.split(' ')[0] }}!</div>
        <div class="text-muted q-mt-xs">Your aquarium order has been received.</div>
        <div>
          <div class="order-id q-my-lg">
            <div class="text-caption text-muted">Order number</div>
            <div class="text-h4 text-primary text-weight-bold">{{ order.id }}</div>
            <q-btn
              flat
              dense
              no-caps
              size="sm"
              icon="content_copy"
              label="Copy"
              @click="copyId(order.id)"
            />
          </div>
        </div>
        <img
          v-if="order.design.thumbnail"
          :src="order.design.thumbnail"
          alt="Design preview"
          class="preview"
        />
        <div class="q-mt-md">
          <span class="text-muted">{{ order.lines.length }} lines · total</span>
          <span class="text-h6 price-tag q-ml-sm">{{ formatPrice(order.total) }}</span>
        </div>
        <div class="text-caption text-muted q-mt-sm">
          A confirmation would be sent to {{ order.customer.email }} (demo — stored locally only).
        </div>
      </q-card-section>

      <!-- Form -->
      <q-form v-else class="col column no-wrap" @submit.prevent="submit">
        <q-card-section class="col scroll">
          <div class="row q-col-gutter-lg">
            <div class="col-12 col-md-6">
              <img v-if="thumbnail" :src="thumbnail" alt="Design preview" class="preview q-mb-md" />
              <div class="text-subtitle2">{{ design.name }}</div>
              <div class="text-caption text-muted q-mb-sm">{{ design.tankLabel }}</div>
              <PriceSummary compact />
            </div>
            <div class="col-12 col-md-6">
              <div class="section-title q-mb-sm">Contact & delivery</div>
              <div class="column q-gutter-sm">
                <q-input
                  v-model="customer.name"
                  outlined
                  dense
                  label="Full name *"
                  :rules="[required]"
                  lazy-rules
                  autocomplete="name"
                />
                <q-input
                  v-model="customer.email"
                  outlined
                  dense
                  type="email"
                  label="Email *"
                  :rules="[required, email]"
                  lazy-rules
                  autocomplete="email"
                />
                <q-input
                  v-model="customer.phone"
                  outlined
                  dense
                  type="tel"
                  label="Phone *"
                  :rules="[required, phone]"
                  lazy-rules
                  autocomplete="tel"
                />
                <q-input
                  v-model="customer.address"
                  outlined
                  dense
                  autogrow
                  label="Delivery address *"
                  :rules="[required]"
                  lazy-rules
                  autocomplete="street-address"
                />
                <q-input
                  v-model="customer.notes"
                  outlined
                  dense
                  autogrow
                  label="Notes (optional)"
                />
              </div>
            </div>
          </div>
        </q-card-section>
        <q-separator />
        <q-card-actions align="right" class="q-pa-md">
          <div class="q-mr-auto">
            <div class="text-caption text-muted">Total</div>
            <div class="text-h6 price-tag text-primary">{{ formatPrice(design.total) }}</div>
          </div>
          <q-btn flat no-caps label="Cancel" @click="close" />
          <q-btn
            type="submit"
            unelevated
            no-caps
            color="primary"
            text-color="dark"
            icon="send"
            label="Submit order"
            :loading="submitting"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { copyToClipboard, useQuasar } from 'quasar';
import type { CustomerInfo, Order } from '@/types';
import PriceSummary from './PriceSummary.vue';
import { useDesignStore } from '@/stores/design';
import { useOrdersStore } from '@/stores/orders';
import { useSceneBridge } from '@/composables/useSceneBridge';
import { formatPrice } from '@/utils/format';

defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const $q = useQuasar();
const design = useDesignStore();
const orders = useOrdersStore();
const { captureThumbnail } = useSceneBridge();

const CUSTOMER_KEY = 'aquarium-builder:customer';
const customer = reactive<CustomerInfo>({ name: '', email: '', phone: '', address: '', notes: '' });
const order = ref<Order | null>(null);
const thumbnail = ref<string | undefined>();
const submitting = ref(false);

const required = (v: string): true | string => (v && v.trim().length > 0) || 'Required';
const email = (v: string): true | string =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Enter a valid email';
const phone = (v: string): true | string =>
  /^[+\d][\d\s()-]{5,}$/.test(v) || 'Enter a valid phone number';

function onShow(): void {
  order.value = null;
  thumbnail.value = captureThumbnail();
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? 'null');
    if (saved && typeof saved === 'object') {
      const s = saved as Partial<CustomerInfo>;
      customer.name = s.name ?? '';
      customer.email = s.email ?? '';
      customer.phone = s.phone ?? '';
      customer.address = s.address ?? '';
    }
  } catch {
    /* ignore */
  }
}

async function submit(): Promise<void> {
  if (design.items.length === 0) {
    $q.notify({ type: 'warning', message: 'Add at least one item to your aquarium first.' });
    return;
  }
  submitting.value = true;
  try {
    // Simulated network latency for the mock API
    await new Promise<void>((resolve) => setTimeout(resolve, 600));
    order.value = await orders.submit(
      { ...customer },
      design.toDesign(thumbnail.value),
      design.priceLines,
      design.total,
    );
    localStorage.setItem(
      CUSTOMER_KEY,
      JSON.stringify({
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
      }),
    );
    customer.notes = '';
  } catch (err) {
    console.error(err);
    $q.notify({ type: 'negative', message: 'Could not submit the order. Please try again.' });
  } finally {
    submitting.value = false;
  }
}

function copyId(id: string): void {
  void copyToClipboard(id).then(() => $q.notify({ message: 'Order number copied', timeout: 1000 }));
}

function close(): void {
  emit('update:modelValue', false);
}
</script>

<style scoped>
.order-card {
  width: 900px;
  max-width: 96vw;
  max-height: 92vh;
  background: #0b1724;
}
.preview {
  display: block;
  margin: 0 auto;
  width: 100%;
  max-width: 420px;
  border-radius: 12px;
  border: 1px solid rgba(144, 224, 239, 0.15);
}
.order-id {
  display: inline-block;
  padding: 12px 28px;
  border-radius: 14px;
  background: rgba(34, 184, 207, 0.08);
  border: 1px dashed rgba(34, 184, 207, 0.5);
}
</style>

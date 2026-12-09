<template>
  <div>
    <div class="section-title q-mb-sm">Price summary</div>
    <q-list v-if="!compact" separator class="summary-list">
      <q-item v-for="line in design.priceLines" :key="line.key" class="q-px-none">
        <q-item-section>
          <q-item-label class="text-weight-medium">{{ line.label }}</q-item-label>
          <q-item-label caption
            >{{ line.category }} · {{ formatPrice(line.unitPrice) }} each</q-item-label
          >
        </q-item-section>
        <q-item-section side class="row no-wrap items-center">
          <div v-if="line.key !== 'tank'" class="row no-wrap items-center qty">
            <q-btn
              flat
              round
              dense
              size="xs"
              icon="remove"
              aria-label="Remove one"
              @click="decrement(line.key)"
            />
            <span class="q-px-xs">{{ line.quantity }}</span>
            <q-btn
              flat
              round
              dense
              size="xs"
              icon="add"
              aria-label="Add one"
              @click="design.addItem(line.key)"
            />
          </div>
          <div class="price-tag text-white">{{ formatPrice(line.total) }}</div>
        </q-item-section>
      </q-item>
    </q-list>
    <q-markup-table v-else flat dense dark class="bg-transparent">
      <tbody>
        <tr v-for="line in design.priceLines" :key="line.key">
          <td class="text-left ellipsis" style="max-width: 220px">{{ line.label }}</td>
          <td class="text-right">×{{ line.quantity }}</td>
          <td class="text-right price-tag">{{ formatPrice(line.total) }}</td>
        </tr>
      </tbody>
    </q-markup-table>

    <div class="total row items-center justify-between q-mt-md">
      <span class="text-subtitle1">Total</span>
      <span class="text-h6 price-tag text-primary">{{ formatPrice(design.total) }}</span>
    </div>
    <div class="text-caption text-muted">
      {{ design.items.length }} items · prices incl. VAT, mock data
    </div>

    <div v-if="!compact" class="column q-gutter-sm q-mt-md">
      <q-btn
        unelevated
        no-caps
        color="primary"
        text-color="dark"
        icon="shopping_cart_checkout"
        label="Place order"
        @click="ui.orderDialog = true"
      />
      <q-btn outline no-caps color="primary" icon="save" label="Save design" @click="save" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDesignStore } from '@/stores/design';
import { useUiStore } from '@/stores/ui';
import { useDesignActions } from '@/composables/useDesignActions';
import { formatPrice } from '@/utils/format';

withDefaults(defineProps<{ compact?: boolean }>(), { compact: false });

const design = useDesignStore();
const ui = useUiStore();
const { save } = useDesignActions();

function decrement(catalogId: string): void {
  const last = [...design.items].reverse().find((i) => i.catalogId === catalogId);
  if (last) design.removeItem(last.id);
}
</script>

<style scoped>
.qty {
  border: 1px solid rgba(144, 224, 239, 0.18);
  border-radius: 999px;
  margin-bottom: 2px;
  font-variant-numeric: tabular-nums;
}
.total {
  border-top: 1px dashed rgba(144, 224, 239, 0.25);
  padding-top: 10px;
}
</style>

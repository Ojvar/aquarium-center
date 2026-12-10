<template>
  <q-btn flat dense no-caps :round="compact" icon="payments" :label="compact ? undefined : currency.active" :aria-label="t('currency.change')" data-test="currency-switch">
    <q-tooltip>{{ t('currency.label') }}: {{ currency.active }}</q-tooltip>
    <q-menu anchor="bottom end" self="top end">
      <q-list style="min-width: 220px">
        <q-item-label header>{{ t('currency.label') }}</q-item-label>
        <q-item
          v-for="c in currency.enabled"
          :key="c"
          v-close-popup
          clickable
          :active="c === currency.active"
          active-class="text-primary"
          :data-test="'currency-' + c"
          @click="currency.select(c)"
        >
          <q-item-section avatar>
            <q-avatar size="30px" color="grey-2" text-color="secondary" class="text-caption text-weight-bold">{{ c }}</q-avatar>
          </q-item-section>
          <q-item-section>{{ t('currency.names.' + c) }}</q-item-section>
          <q-item-section v-if="c === currency.active" side><q-icon name="check" color="primary" /></q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { useCurrencyStore } from '@/stores/currency';

withDefaults(defineProps<{ compact?: boolean }>(), { compact: true });

const { t } = useI18n();
const currency = useCurrencyStore();
</script>

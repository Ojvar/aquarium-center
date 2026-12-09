<template>
  <div v-if="loading" class="state q-pa-xl text-center" role="status" aria-live="polite">
    <q-spinner-dots color="primary" size="42px" />
    <div class="text-muted q-mt-sm">{{ t('common.loading') }}</div>
  </div>
  <div v-else-if="error" class="state q-pa-xl text-center" role="alert">
    <q-icon name="cloud_off" size="48px" color="negative" />
    <div class="text-subtitle1 q-mt-sm">{{ t('errors.loadFailed') }}</div>
    <div class="text-muted">{{ typeof error === 'string' ? error : t('errors.tryAgain') }}</div>
    <q-btn v-if="retry" class="q-mt-md" outline rounded no-caps color="primary" icon="refresh" :label="t('common.retry')" @click="retry()" />
  </div>
  <div v-else-if="empty" class="state q-pa-xl text-center">
    <q-icon :name="emptyIcon" size="52px" color="grey-5" />
    <div class="text-subtitle1 q-mt-sm">{{ emptyTitle ?? t('common.empty') }}</div>
    <div v-if="emptyText" class="text-muted">{{ emptyText }}</div>
    <div class="q-mt-md"><slot name="empty-action" /></div>
  </div>
  <slot v-else />
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

withDefaults(
  defineProps<{
    loading?: boolean;
    error?: boolean | string;
    empty?: boolean;
    emptyIcon?: string;
    emptyTitle?: string | undefined;
    emptyText?: string | undefined;
    retry?: (() => unknown) | undefined;
  }>(),
  { loading: false, error: false, empty: false, emptyIcon: 'inbox', emptyTitle: undefined, emptyText: undefined, retry: undefined },
);
const { t } = useI18n();
</script>

<style scoped>
.state {
  max-width: 520px;
  margin: 0 auto;
}
</style>

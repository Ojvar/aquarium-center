<template>
  <router-view />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useMeta } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';

const { t } = useI18n();
const route = useRoute();
const title = computed(() => {
  const key = route.meta.titleKey;
  return key ? `${t(key)} · ${t('app.name')}` : `${t('app.name')} — ${t('app.tagline')}`;
});
useMeta(() => ({ title: title.value }));
</script>

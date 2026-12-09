<template>
  <router-link :to="{ name: 'home' }" class="brand row items-center no-wrap" :class="{ light }" :aria-label="t('app.name')">
    <span class="mark">
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
        <defs>
          <linearGradient id="aqg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#3ddbd9" />
            <stop offset="1" stop-color="#0f9fb0" />
          </linearGradient>
        </defs>
        <rect x="3" y="6" width="26" height="20" rx="5" fill="url(#aqg)" />
        <path d="M6 13c3-2 5 2 8 0s5 2 8 0 4 1 4 1v8a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#0b2545" opacity=".35" />
        <path d="M12 17c2-2.5 5-2.5 7 0-2 2.5-5 2.5-7 0zm7 0 3-2v4z" fill="#fff" />
      </svg>
    </span>
    <span class="name">{{ t('app.brandA') }}<b>{{ t('app.brandB') }}</b></span>
  </router-link>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

withDefaults(defineProps<{ light?: boolean }>(), { light: false });
const { t } = useI18n();
</script>

<style scoped>
.brand {
  text-decoration: none;
  color: var(--aq-navy);
  gap: 8px;
}
.brand.light {
  color: #fff;
}
.name {
  font-size: 1.12rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  white-space: nowrap;
}
.name b {
  color: var(--aq-turquoise);
  font-weight: 800;
}
.light .name b {
  color: var(--aq-aqua);
}
</style>

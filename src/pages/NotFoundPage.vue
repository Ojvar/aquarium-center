<template>
  <q-page class="flex flex-center q-pa-xl text-center">
    <div>
      <div class="code">404</div>
      <h1 class="text-h5 text-weight-bold">{{ t('errors.notFoundTitle') }}</h1>
      <p class="text-muted">{{ t('errors.notFoundText') }}</p>
      <q-btn unelevated rounded no-caps color="primary" icon="home" :label="t('nav.home')" :to="{ name: 'home' }" />
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>

<style scoped>
.code {
  font-size: 6rem;
  font-weight: 800;
  background: linear-gradient(135deg, #3ddbd9, #0b2545);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  line-height: 1;
}
</style>

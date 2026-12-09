<template>
  <q-btn
    flat
    :dense="dense"
    no-caps
    :round="compact"
    icon="translate"
    :label="compact ? undefined : current.label"
    :aria-label="t('nav.language')"
    data-test="lang-switch"
  >
    <q-menu anchor="bottom end" self="top end">
      <q-list style="min-width: 160px">
        <q-item
          v-for="l in LOCALES"
          :key="l.id"
          v-close-popup
          clickable
          :active="l.id === locale"
          active-class="text-primary"
          :data-test="'lang-' + l.id"
          @click="choose(l.id)"
        >
          <q-item-section avatar>
            <q-avatar size="26px" color="grey-2" text-color="secondary" class="text-caption text-weight-bold">{{ l.short }}</q-avatar>
          </q-item-section>
          <q-item-section>{{ l.label }}</q-item-section>
          <q-item-section v-if="l.id === locale" side><q-icon name="check" color="primary" /></q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Locale } from '@/types';
import { LOCALES, setLocale } from '@/i18n';

withDefaults(defineProps<{ compact?: boolean; dense?: boolean }>(), { compact: false, dense: true });

const { t, locale } = useI18n();
const current = computed(() => LOCALES.find((l) => l.id === locale.value) ?? LOCALES[0]!);

function choose(id: Locale): void {
  void setLocale(id);
}
</script>

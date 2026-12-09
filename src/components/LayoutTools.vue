<template>
  <div>
    <div class="section-title q-mb-sm">{{ t('builder.themes.title') }}</div>
    <div class="themes">
      <button v-for="th in THEMES" :key="th.id" type="button" class="theme" :class="'theme-' + th.id" :data-test="'theme-' + th.id" @click="applyTheme(th.id)">
        <q-icon :name="th.icon" size="22px" />
        <span>{{ t('themes.' + th.id + '.name') }}</span>
      </button>
    </div>
    <div class="row q-gutter-sm q-mt-md">
      <q-btn unelevated no-caps color="secondary" icon="casino" :label="t('builder.themes.random')" data-test="random-design" @click="randomize" />
      <q-btn outline no-caps color="primary" icon="compare" :label="t('builder.compare.button')" :disable="!ui.beforeImage" data-test="compare" @click="ui.compareDialog = true" />
    </div>
    <div class="row q-gutter-sm q-mt-sm">
      <q-btn flat dense no-caps color="grey-4" icon="photo_camera" :label="t('builder.compare.mark')" @click="markBefore(); ok(t('builder.compare.marked'))" />
    </div>

    <div class="section-title q-mt-lg q-mb-sm">{{ t('builder.layout.title') }}</div>
    <div class="row q-gutter-sm">
      <q-btn outline no-caps color="primary" icon="auto_awesome_mosaic" :label="t('builder.layout.arrange')" :disable="!design.items.length" @click="design.autoArrange()" />
      <q-btn outline no-caps color="negative" icon="layers_clear" :label="t('builder.layout.clear')" :disable="!design.items.length" @click="clear" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { THEMES } from '@/data/themes';
import { useDesignStore } from '@/stores/design';
import { useUiStore } from '@/stores/ui';
import { useDesignActions } from '@/composables/useDesignActions';
import { useFeedback } from '@/composables/useFeedback';

const $q = useQuasar();
const { t } = useI18n();
const design = useDesignStore();
const ui = useUiStore();
const { markBefore } = useDesignActions();
const { ok } = useFeedback();

function confirm(title: string, message: string, onOk: () => void): void {
  if (!design.items.length) {
    onOk();
    return;
  }
  $q.dialog({ title, message, cancel: { flat: true, label: t('common.cancel') }, dark: true, ok: { color: 'primary', unelevated: true, label: t('common.apply') } }).onOk(onOk);
}

/** Capture "before", apply, then open the comparison once the scene has re-rendered. */
function withBeforeAfter(apply: () => void): void {
  markBefore();
  apply();
  setTimeout(() => {
    if (ui.beforeImage) ui.compareDialog = true;
  }, 700);
}

function applyTheme(id: string): void {
  confirm(t('builder.themes.applyTitle', { name: t('themes.' + id + '.name') }), t('builder.themes.applyText'), () => withBeforeAfter(() => design.applyTheme(id)));
}

function randomize(): void {
  withBeforeAfter(() => design.randomize());
}

function clear(): void {
  confirm(t('builder.layout.clearTitle'), t('builder.layout.clearText'), () => design.clearItems());
}
</script>

<style scoped>
.themes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
  gap: 8px;
}
.theme {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 4px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  transition: transform 0.15s;
}
.theme:hover {
  transform: translateY(-2px);
}
.theme-nature {
  background: linear-gradient(145deg, #2f9e44, #0b4f3c);
}
.theme-dutch {
  background: linear-gradient(145deg, #e8590c, #7c2d12);
}
.theme-reef {
  background: linear-gradient(145deg, #1c7ed6, #0b2545);
}
.theme-minimal {
  background: linear-gradient(145deg, #868e96, #343a40);
}
.theme-jungle {
  background: linear-gradient(145deg, #5c940d, #2b3a0e);
}
</style>

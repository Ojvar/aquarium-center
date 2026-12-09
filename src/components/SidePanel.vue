<template>
  <div class="column no-wrap fit">
    <div class="row items-center q-pl-sm q-pr-xs">
      <q-tabs
        v-model="ui.sideTab"
        dense
        no-caps
        class="col"
        active-color="primary"
        indicator-color="primary"
        align="justify"
      >
        <q-tab name="item" icon="touch_app" :label="t('builder.tabs.item')" />
        <q-tab name="tank" icon="tune" :label="t('builder.tabs.aquarium')" data-test="tab-aquarium" />
        <q-tab name="summary" icon="receipt_long" :label="t('builder.tabs.summary')" data-test="tab-summary" />
      </q-tabs>
      <q-btn
        class="lt-lg"
        flat
        round
        dense
        icon="close"
        :aria-label="t('common.close')"
        @click="ui.rightDrawer = false"
      />
    </div>
    <q-separator />
    <q-scroll-area class="col">
      <q-tab-panels v-model="ui.sideTab" animated class="bg-transparent">
        <q-tab-panel name="item" class="q-pa-md">
          <PropertiesPanel />
        </q-tab-panel>
        <q-tab-panel name="tank" class="q-pa-md">
          <LayoutTools />
          <q-separator class="q-my-lg" />
          <TankSettings />
        </q-tab-panel>
        <q-tab-panel name="summary" class="q-pa-md">
          <PriceSummary />
        </q-tab-panel>
      </q-tab-panels>
    </q-scroll-area>
  </div>
</template>

<script setup lang="ts">
import { watch } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import PropertiesPanel from './PropertiesPanel.vue';
import TankSettings from './TankSettings.vue';
import LayoutTools from './LayoutTools.vue';
import PriceSummary from './PriceSummary.vue';
import { useUiStore } from '@/stores/ui';
import { useDesignStore } from '@/stores/design';

const $q = useQuasar();
const { t } = useI18n();
const ui = useUiStore();
const design = useDesignStore();

// On desktop, jump to the Item tab whenever something gets selected.
watch(
  () => design.selectedId,
  (id) => {
    if (id && $q.screen.gt.md) ui.sideTab = 'item';
  },
);
</script>

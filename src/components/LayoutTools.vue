<template>
  <div>
    <div class="section-title q-mb-sm">Layout</div>
    <div class="column q-gutter-sm">
      <q-card
        v-for="t in LAYOUT_TEMPLATES"
        :key="t.id"
        flat
        class="template-card cursor-pointer"
        @click="apply(t.id, t.name)"
      >
        <q-card-section class="row items-center no-wrap q-pa-sm">
          <q-avatar size="36px" color="secondary" text-color="white" :icon="t.icon" />
          <div class="col q-ml-sm">
            <div class="text-weight-medium">{{ t.name }}</div>
            <div class="text-caption text-muted">
              {{ t.description }} · {{ t.items.length }} items
            </div>
          </div>
          <q-icon name="chevron_right" class="text-muted" />
        </q-card-section>
      </q-card>
    </div>
    <div class="row q-gutter-sm q-mt-md">
      <q-btn
        outline
        no-caps
        color="primary"
        icon="auto_awesome_mosaic"
        label="Auto-arrange"
        :disable="!design.items.length"
        @click="design.autoArrange()"
      />
      <q-btn
        outline
        no-caps
        color="negative"
        icon="layers_clear"
        label="Clear tank"
        :disable="!design.items.length"
        @click="clear"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import { useDesignStore } from '@/stores/design';
import { LAYOUT_TEMPLATES } from '@/data/templates';

const $q = useQuasar();
const design = useDesignStore();

function confirm(title: string, message: string, onOk: () => void): void {
  if (!design.items.length) {
    onOk();
    return;
  }
  $q.dialog({
    title,
    message,
    cancel: true,
    dark: true,
    ok: { color: 'primary', unelevated: true },
  }).onOk(onOk);
}

function apply(id: string, name: string): void {
  confirm(`Apply “${name}”?`, 'This replaces the items currently in the tank.', () =>
    design.applyTemplate(id),
  );
}

function clear(): void {
  confirm('Clear the tank?', 'All placed items will be removed.', () => design.clearItems());
}
</script>

<style scoped>
.template-card {
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(144, 224, 239, 0.1);
  border-radius: 12px;
}
.template-card:hover {
  border-color: rgba(99, 230, 190, 0.45);
}
</style>

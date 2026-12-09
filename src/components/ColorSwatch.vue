<template>
  <q-btn
    round
    unelevated
    size="sm"
    class="swatch"
    :style="{ background: modelValue }"
    :aria-label="label ?? 'Pick colour'"
  >
    <q-popup-proxy cover transition-show="scale" transition-hide="scale">
      <q-color
        :model-value="modelValue"
        no-header-tabs
        default-view="palette"
        format-model="hex"
        dark
        @update:model-value="onPick"
      />
    </q-popup-proxy>
    <q-tooltip v-if="label">{{ label }}</q-tooltip>
  </q-btn>
</template>

<script setup lang="ts">
defineProps<{ modelValue: string; label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

function onPick(value: string | null): void {
  if (value) emit('update:modelValue', value);
}
</script>

<style scoped>
.swatch {
  border: 2px solid rgba(255, 255, 255, 0.35);
  width: 30px;
  height: 30px;
}
</style>

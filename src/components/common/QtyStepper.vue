<template>
  <div class="qty row no-wrap items-center" role="group" :aria-label="t('cart.quantity')">
    <q-btn flat dense round icon="remove" size="sm" :disable="modelValue <= min" :aria-label="t('cart.decrease')" @click="set(modelValue - 1)" />
    <input
      class="qty-input tabular"
      type="number"
      inputmode="numeric"
      :min="min"
      :max="max"
      :value="modelValue"
      :aria-label="t('cart.quantity')"
      @change="onInput"
    />
    <q-btn flat dense round icon="add" size="sm" :disable="modelValue >= max" :aria-label="t('cart.increase')" @click="set(modelValue + 1)" />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const props = withDefaults(defineProps<{ modelValue: number; min?: number; max?: number }>(), { min: 1, max: 99 });
const emit = defineEmits<{ 'update:modelValue': [value: number] }>();
const { t } = useI18n();

function set(v: number): void {
  const q = Math.max(props.min, Math.min(props.max, Math.floor(v) || props.min));
  emit('update:modelValue', q);
}

function onInput(e: Event): void {
  const el = e.target as HTMLInputElement;
  set(Number(el.value));
  el.value = String(Math.max(props.min, Math.min(props.max, Math.floor(Number(el.value)) || props.min)));
}
</script>

<style scoped>
.qty {
  border: 1px solid var(--aq-border);
  border-radius: 999px;
  padding: 2px;
  background: #fff;
  width: fit-content;
}
.qty-input {
  width: 40px;
  border: 0;
  text-align: center;
  font-weight: 600;
  background: transparent;
  color: inherit;
  -moz-appearance: textfield;
  appearance: textfield;
}
.qty-input::-webkit-outer-spin-button,
.qty-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
</style>

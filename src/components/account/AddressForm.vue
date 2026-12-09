<template>
  <div class="row q-col-gutter-md">
    <q-input v-model="model.fullName" class="col-12 col-sm-6" outlined :label="t('address.fullName')" autocomplete="name" maxlength="80" :rules="[rule(isRequired)]" lazy-rules data-test="addr-name" />
    <q-input v-model="model.phone" class="col-12 col-sm-6" outlined :label="t('address.phone')" autocomplete="tel" type="tel" maxlength="20" :rules="[rule(isPhone)]" lazy-rules data-test="addr-phone" />
    <q-input v-model="model.line1" class="col-12" outlined :label="t('address.line1')" autocomplete="street-address" maxlength="120" :rules="[rule(isRequired)]" lazy-rules data-test="addr-line1" />
    <q-input v-model="model.city" class="col-12 col-sm-4" outlined :label="t('address.city')" autocomplete="address-level2" maxlength="60" :rules="[rule(isRequired)]" lazy-rules data-test="addr-city" />
    <q-input v-model="model.postalCode" class="col-12 col-sm-4" outlined :label="t('address.postalCode')" autocomplete="postal-code" maxlength="10" :rules="[rule(isPostalCode)]" lazy-rules data-test="addr-postal" />
    <q-input v-model="model.country" class="col-12 col-sm-4" outlined :label="t('address.country')" autocomplete="country-name" maxlength="60" :rules="[rule(isRequired)]" lazy-rules data-test="addr-country" />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { Address } from '@/types';
import { isPhone, isPostalCode, isRequired } from '@/domain/validation';
import { useRules } from '@/composables/useFeedback';

const model = defineModel<Address>({ required: true });
const { t } = useI18n();
const rule = useRules();
</script>

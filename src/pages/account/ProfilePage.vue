<template>
  <div class="row q-col-gutter-lg">
    <div class="col-12 col-md-7">
      <q-form greedy class="aq-card q-pa-lg" @submit="saveProfile">
        <div class="text-h6 text-weight-bold q-mb-md">{{ t('account.profile') }}</div>
        <div class="row q-col-gutter-md">
          <q-input v-model="name" class="col-12 col-sm-6" outlined :label="t('auth.name')" maxlength="80" :rules="[rule(isRequired)]" lazy-rules data-test="profile-name" />
          <q-input :model-value="auth.user?.email" class="col-12 col-sm-6" outlined readonly :label="t('auth.email')" />
          <q-input v-model="phone" class="col-12 col-sm-6" outlined :label="t('address.phone')" maxlength="20" :rules="[(v: string) => !v || rule(isPhone)(v)]" lazy-rules />
          <q-input :model-value="t('roles.' + (auth.user?.role ?? 'customer'))" class="col-12 col-sm-6" outlined readonly :label="t('account.role')" />
        </div>
        <q-toggle v-model="withAddress" :label="t('account.defaultAddress')" class="q-my-sm" />
        <AddressForm v-if="withAddress" v-model="address" />
        <div class="row justify-end q-mt-md">
          <q-btn type="submit" unelevated rounded no-caps color="primary" icon="save" :loading="saving" :label="t('common.save')" data-test="profile-save" />
        </div>
      </q-form>
    </div>
    <div class="col-12 col-md-5">
      <q-form ref="pwForm" greedy class="aq-card q-pa-lg" @submit="changePassword">
        <div class="text-h6 text-weight-bold q-mb-md">{{ t('account.changePassword') }}</div>
        <q-input v-model="current" outlined type="password" :label="t('account.currentPassword')" autocomplete="current-password" maxlength="128" :rules="[rule(isRequired)]" lazy-rules />
        <q-input v-model="next" outlined type="password" :label="t('account.newPassword')" autocomplete="new-password" maxlength="128" :rules="[rule(isStrongPassword)]" lazy-rules />
        <div class="row justify-end">
          <q-btn type="submit" outline rounded no-caps color="primary" icon="key" :loading="changing" :label="t('account.updatePassword')" />
        </div>
      </q-form>
      <q-banner rounded class="bg-blue-1 text-blue-10 q-mt-md">
        <template #avatar><q-icon name="shield" /></template>
        {{ t('account.securityNote') }}
      </q-banner>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { QForm } from 'quasar';
import type { Address } from '@/types';
import AddressForm from '@/components/account/AddressForm.vue';
import { isPhone, isRequired, isStrongPassword } from '@/domain/validation';
import { useApi } from '@/services';
import { useAuthStore } from '@/stores/auth';
import { useFeedback, useRules } from '@/composables/useFeedback';

const { t } = useI18n();
const api = useApi();
const auth = useAuthStore();
const { fail, ok } = useFeedback();
const rule = useRules();

const u = auth.user;
const name = ref(u?.name ?? '');
const phone = ref(u?.phone ?? '');
const withAddress = ref(!!u?.address);
const address = ref<Address>(u?.address ? { ...u.address } : { fullName: u?.name ?? '', phone: u?.phone ?? '', line1: '', city: '', postalCode: '', country: '' });
const saving = ref(false);
const current = ref('');
const next = ref('');
const changing = ref(false);
const pwForm = ref<QForm | null>(null);

async function saveProfile(): Promise<void> {
  saving.value = true;
  try {
    await auth.updateProfile({ name: name.value.trim(), phone: phone.value.trim(), address: withAddress.value ? { ...address.value } : null });
    ok(t('account.saved'));
  } catch (e) {
    fail(e);
  } finally {
    saving.value = false;
  }
}

async function changePassword(): Promise<void> {
  changing.value = true;
  try {
    await api.auth.changePassword(current.value, next.value);
    current.value = '';
    next.value = '';
    pwForm.value?.resetValidation();
    ok(t('account.passwordChanged'));
  } catch (e) {
    fail(e);
  } finally {
    changing.value = false;
  }
}
</script>

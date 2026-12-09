<template>
  <q-page class="auth-page flex flex-center q-pa-md">
    <div class="aq-card auth-card q-pa-lg">
      <div class="text-center q-mb-lg">
        <q-icon name="waves" size="40px" color="primary" />
        <h1 class="text-h5 text-weight-bold q-mt-sm q-mb-xs">{{ t('auth.loginTitle') }}</h1>
        <div class="text-muted">{{ t('auth.loginSubtitle') }}</div>
      </div>
      <q-form greedy class="column q-gutter-y-sm" @submit="submit">
        <q-input v-model="email" outlined type="email" :label="t('auth.email')" autocomplete="email" maxlength="120" :rules="[rule(isEmail)]" lazy-rules data-test="login-email" />
        <q-input v-model="password" outlined :type="show ? 'text' : 'password'" :label="t('auth.password')" autocomplete="current-password" maxlength="128" :rules="[rule(isRequired)]" lazy-rules data-test="login-password">
          <template #append><q-icon :name="show ? 'visibility_off' : 'visibility'" class="cursor-pointer" @click="show = !show" /></template>
        </q-input>
        <q-banner v-if="errorText" dense rounded class="bg-red-1 text-negative" role="alert">{{ errorText }}</q-banner>
        <q-btn type="submit" unelevated rounded no-caps size="lg" color="primary" :loading="busy" :label="t('auth.login')" data-test="login-submit" />
      </q-form>
      <div class="text-center q-mt-md">
        {{ t('auth.noAccount') }}
        <router-link :to="{ name: 'register', query: route.query }">{{ t('auth.register') }}</router-link>
      </div>
      <q-separator class="q-my-lg" />
      <div class="text-caption text-muted q-mb-sm">{{ t('auth.demoAccounts') }}</div>
      <div class="row q-gutter-sm">
        <q-btn outline rounded no-caps dense color="secondary" icon="admin_panel_settings" class="col" :label="t('auth.demoAdmin')" data-test="demo-admin" @click="fill('admin')" />
        <q-btn outline rounded no-caps dense color="primary" icon="person" class="col" :label="t('auth.demoCustomer')" data-test="demo-customer" @click="fill('customer')" />
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { isEmail, isRequired } from '@/domain/validation';
import { DEMO_ACCOUNTS } from '@/services/seed';
import { useAuthStore } from '@/stores/auth';
import { useFeedback, useRules } from '@/composables/useFeedback';
import { useSession } from '@/composables/useSession';

const { t } = useI18n();
const route = useRoute();
const auth = useAuthStore();
const { errorMessage } = useFeedback();
const { afterLogin } = useSession();
const rule = useRules();

const email = ref('');
const password = ref('');
const show = ref(false);
const busy = ref(false);
const errorText = ref('');

function fill(kind: 'admin' | 'customer'): void {
  email.value = DEMO_ACCOUNTS[kind].email;
  password.value = DEMO_ACCOUNTS[kind].password;
}

async function submit(): Promise<void> {
  busy.value = true;
  errorText.value = '';
  try {
    await auth.login(email.value.trim(), password.value);
    await afterLogin(route.query.redirect);
  } catch (e) {
    errorText.value = errorMessage(e);
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.auth-page {
  background:
    radial-gradient(900px 400px at 100% 0%, rgba(61, 219, 217, 0.18), transparent 60%),
    radial-gradient(700px 400px at 0% 100%, rgba(15, 159, 176, 0.14), transparent 60%);
}
.auth-card {
  width: 100%;
  max-width: 420px;
}
</style>

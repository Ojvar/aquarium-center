<template>
  <q-page class="auth-page flex flex-center q-pa-md">
    <div class="aq-card auth-card q-pa-lg">
      <div class="text-center q-mb-lg">
        <q-icon name="waves" size="40px" color="primary" />
        <h1 class="text-h5 text-weight-bold q-mt-sm q-mb-xs">{{ t('auth.createAccount') }}</h1>
        <div class="text-muted">{{ t('auth.registerSubtitle') }}</div>
      </div>
      <q-form greedy class="column q-gutter-y-sm" @submit="submit">
        <q-input v-model="name" outlined :label="t('auth.name')" autocomplete="name" maxlength="80" :rules="[rule(isRequired)]" :error="!!fieldErrors.name" :error-message="fieldErrors.name" lazy-rules data-test="reg-name" />
        <q-input v-model="email" outlined type="email" :label="t('auth.email')" autocomplete="email" maxlength="120" :rules="[rule(isEmail)]" :error="!!fieldErrors.email" :error-message="fieldErrors.email" lazy-rules data-test="reg-email" />
        <q-input v-model="password" outlined type="password" :label="t('auth.password')" :hint="t('validation.password')" autocomplete="new-password" maxlength="128" :rules="[rule(isStrongPassword)]" lazy-rules data-test="reg-password" />
        <q-input v-model="confirm" outlined type="password" :label="t('auth.confirmPassword')" autocomplete="new-password" maxlength="128" :rules="[(v: string) => v === password || t('validation.passwordMatch')]" lazy-rules data-test="reg-confirm" />
        <q-banner v-if="errorText" dense rounded class="bg-red-1 text-negative" role="alert">{{ errorText }}</q-banner>
        <q-btn type="submit" unelevated rounded no-caps size="lg" color="primary" :loading="busy" :label="t('auth.register')" data-test="reg-submit" />
      </q-form>
      <div class="text-center q-mt-md">
        {{ t('auth.haveAccount') }}
        <router-link :to="{ name: 'login', query: route.query }">{{ t('auth.login') }}</router-link>
      </div>
      <div class="text-caption text-muted q-mt-md text-center">{{ t('auth.localNote') }}</div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { isEmail, isRequired, isStrongPassword } from '@/domain/validation';
import { isApiError } from '@/services';
import { useAuthStore } from '@/stores/auth';
import { useFeedback, useRules } from '@/composables/useFeedback';
import { useSession } from '@/composables/useSession';

const { t } = useI18n();
const route = useRoute();
const auth = useAuthStore();
const { errorMessage } = useFeedback();
const { afterLogin } = useSession();
const rule = useRules();

const name = ref('');
const email = ref('');
const password = ref('');
const confirm = ref('');
const busy = ref(false);
const errorText = ref('');
const fieldErrors = ref<Record<string, string>>({});

async function submit(): Promise<void> {
  busy.value = true;
  errorText.value = '';
  fieldErrors.value = {};
  try {
    await auth.register({ name: name.value.trim(), email: email.value.trim(), password: password.value });
    await afterLogin(route.query.redirect);
  } catch (e) {
    if (isApiError(e) && e.fields) fieldErrors.value = Object.fromEntries(Object.entries(e.fields).map(([k, v]) => [k, t(v)]));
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
  max-width: 440px;
}
</style>

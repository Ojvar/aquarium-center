<template>
  <q-dialog v-model="open" @before-show="reset">
    <q-card style="width: 480px; max-width: 94vw">
      <q-form greedy @submit="submit">
        <q-card-section>
          <div class="text-h6 text-weight-bold">{{ t('submit.title') }}</div>
          <div class="text-caption text-muted">{{ t('submit.subtitle') }}</div>
        </q-card-section>
        <q-card-section class="q-pt-none column q-gutter-y-sm">
          <q-input v-model="title" outlined :label="t('submit.designTitle')" maxlength="60" counter :rules="[rule(isRequired)]" lazy-rules data-test="submit-title" />
          <q-input v-model="description" outlined type="textarea" autogrow :label="t('submit.description')" maxlength="400" counter data-test="submit-description" />
          <q-banner dense rounded class="bg-blue-1 text-blue-10"><q-icon name="gavel" class="q-mr-xs" />{{ t('submit.moderation') }}</q-banner>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps :label="t('common.cancel')" />
          <q-btn type="submit" unelevated rounded no-caps color="primary" icon="send" :loading="busy" :label="t('submit.send')" data-test="submit-send" />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { AquariumDesign } from '@/types';
import { isRequired } from '@/domain/validation';
import { useApi } from '@/services';
import { useFeedback, useRules } from '@/composables/useFeedback';

const props = defineProps<{ design: AquariumDesign | null }>();
const open = defineModel<boolean>({ required: true });
const emit = defineEmits<{ submitted: [] }>();
const { t } = useI18n();
const api = useApi();
const { fail, ok } = useFeedback();
const rule = useRules();
const title = ref('');
const description = ref('');
const busy = ref(false);

function reset(): void {
  title.value = props.design?.name ?? '';
  description.value = '';
}

async function submit(): Promise<void> {
  if (!props.design) return;
  busy.value = true;
  try {
    await api.gallery.submit({ design: props.design, title: title.value.trim(), description: description.value.trim() });
    ok(t('submit.done'));
    open.value = false;
    emit('submitted');
  } catch (e) {
    fail(e);
  } finally {
    busy.value = false;
  }
}
</script>

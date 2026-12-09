import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { isApiError } from '@/services';

/** Consistent toast/error handling for API calls. */
export function useFeedback() {
  const $q = useQuasar();
  const { t } = useI18n();

  function errorMessage(e: unknown): string {
    if (isApiError(e)) return t('errors.' + e.code);
    return t('errors.generic');
  }

  function fail(e: unknown): void {
    if (!isApiError(e)) console.error(e);
    $q.notify({ type: 'negative', icon: 'error_outline', message: errorMessage(e) });
  }

  function ok(message: string): void {
    $q.notify({ type: 'positive', icon: 'check_circle', message });
  }

  function info(message: string): void {
    $q.notify({ color: 'secondary', icon: 'info', message });
  }

  /** Translate a validation key (validation.*) for a field. */
  function fieldError(fields: Record<string, string> | undefined, key: string): string | undefined {
    const code = fields?.[key];
    return code ? t(code) : undefined;
  }

  return { errorMessage, fail, ok, info, fieldError };
}

/** Quasar rule from a domain validator returning true | 'validation.key'. */
export function useRules() {
  const { t } = useI18n();
  return function rule<T>(validator: (v: T) => true | string) {
    return (v: T): true | string => {
      const r = validator(v);
      return r === true ? true : t(r);
    };
  };
}

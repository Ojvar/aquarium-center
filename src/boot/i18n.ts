import { defineBoot } from '#q-app';
import { i18n, setLocale, storedLocale } from '@/i18n';

export default defineBoot(async ({ app }) => {
  app.use(i18n);
  await setLocale(storedLocale(), false);
});

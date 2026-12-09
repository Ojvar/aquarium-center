import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useDesignStore } from '@/stores/design';
import { useSavedDesignsStore } from '@/stores/savedDesigns';
import { useAuthStore } from '@/stores/auth';
import { useCartStore } from '@/stores/cart';
import { useUiStore } from '@/stores/ui';
import { shareUrl } from '@/utils/share';
import { useSceneBridge } from './useSceneBridge';
import { useFeedback } from './useFeedback';

/** Save / share / cart flows shared by the builder header, summary and dialogs. */
export function useDesignActions() {
  const $q = useQuasar();
  const { t } = useI18n();
  const router = useRouter();
  const design = useDesignStore();
  const saved = useSavedDesignsStore();
  const auth = useAuthStore();
  const cart = useCartStore();
  const ui = useUiStore();
  const { captureThumbnail } = useSceneBridge();
  const { fail, ok, info } = useFeedback();

  async function requireLogin(): Promise<boolean> {
    if (auth.isLoggedIn) return true;
    info(t('builder.loginToSave'));
    await router.push({ name: 'login', query: { redirect: '/builder' } });
    return false;
  }

  async function save(): Promise<void> {
    if (!(await requireLogin())) return;
    try {
      const snapshot = design.toDesign(captureThumbnail());
      const result = await saved.save(snapshot);
      design.id = result.id;
      design.persisted = true;
      ok(t('builder.saved', { name: result.name }));
    } catch (e) {
      fail(e);
    }
  }

  function saveAs(): void {
    $q.dialog({
      title: t('builder.saveAs'),
      prompt: { model: t('designs.copyName', { name: design.name }), type: 'text', isValid: (v: string) => v.trim().length > 0 && v.length <= 60 },
      cancel: { flat: true, label: t('common.cancel') },
      ok: { label: t('common.save'), unelevated: true },
    }).onOk((value: string) => {
      design.forkAsNew(value.trim());
      void save();
    });
  }

  function startNew(): void {
    if (design.items.length === 0) {
      design.newDesign();
      return;
    }
    $q.dialog({
      title: t('builder.newTitle'),
      message: t('builder.newConfirm'),
      cancel: { flat: true, label: t('common.cancel') },
      ok: { label: t('builder.new'), color: 'primary', unelevated: true },
    }).onOk(() => design.newDesign());
  }

  async function share(): Promise<void> {
    const url = shareUrl(design.toDesign());
    try {
      await navigator.clipboard.writeText(url);
      ok(t('share.copied'));
    } catch {
      $q.dialog({ title: t('share.title'), message: t('share.manual'), prompt: { model: url, type: 'text' }, ok: { label: t('common.close'), flat: true } });
    }
  }

  function addToCart(): void {
    const short = cart.addDesign(design.toDesign());
    const actions = [{ label: t('cart.view'), color: 'white', handler: () => void router.push({ name: 'cart' }) }];
    if (short.length) $q.notify({ type: 'warning', message: t('cart.partiallyAdded', { n: short.length }), actions });
    else $q.notify({ type: 'positive', icon: 'shopping_cart', message: t('cart.designAdded'), actions });
  }

  async function submitToGallery(): Promise<void> {
    if (!(await requireLogin())) return;
    if (!design.items.length) {
      info(t('builder.emptyCannotSubmit'));
      return;
    }
    ui.submitDialog = true;
  }

  function markBefore(): void {
    ui.beforeImage = captureThumbnail() ?? null;
  }

  return { save, saveAs, startNew, share, addToCart, submitToGallery, markBefore, captureThumbnail };
}

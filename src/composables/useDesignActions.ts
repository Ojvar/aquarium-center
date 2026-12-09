import { useQuasar } from 'quasar';
import { useDesignStore } from '@/stores/design';
import { useSavedDesignsStore } from '@/stores/savedDesigns';
import { useSceneBridge } from './useSceneBridge';

/** Save / new-design flows shared by the header, summary and dialogs. */
export function useDesignActions() {
  const $q = useQuasar();
  const design = useDesignStore();
  const saved = useSavedDesignsStore();
  const { captureThumbnail } = useSceneBridge();

  async function save(): Promise<void> {
    const snapshot = design.toDesign(captureThumbnail());
    await saved.save(snapshot);
    design.persisted = true;
    $q.notify({ type: 'positive', icon: 'check_circle', message: `Saved “${snapshot.name}”` });
  }

  function saveAs(): void {
    $q.dialog({
      title: 'Save as new design',
      prompt: {
        model: `${design.name} (copy)`,
        type: 'text',
        isValid: (v: string) => v.trim().length > 0,
      },
      cancel: true,
      dark: true,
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
      title: 'Start a new design?',
      message: 'Unsaved changes in the current design will be lost.',
      cancel: true,
      dark: true,
      ok: { label: 'New design', color: 'primary', unelevated: true },
    }).onOk(() => design.newDesign());
  }

  return { save, saveAs, startNew };
}

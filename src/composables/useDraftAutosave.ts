import { watch } from 'vue';
import { useDesignStore } from '@/stores/design';
import { draftStorage } from '@/services';

/**
 * Autosaves the work-in-progress design (debounced). Call `restore()` once the
 * catalog is loaded to bring back the last draft.
 */
export function useDraftAutosave() {
  const design = useDesignStore();

  let timer: ReturnType<typeof setTimeout> | undefined;
  watch(
    () => [design.name, design.tank, design.background, design.lighting, design.items],
    () => {
      clearTimeout(timer);
      timer = setTimeout(() => draftStorage.save(design.toDesign()), 400);
    },
    { deep: true },
  );

  function restore(): void {
    const draft = draftStorage.load();
    if (draft) design.loadDesign(draft, false);
  }

  return { restore };
}

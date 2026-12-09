import { defineStore } from 'pinia';
import { ref } from 'vue';

export type SidePanelTab = 'item' | 'tank' | 'summary';

/** Layout/dialog state shared between the builder header, drawers and panels. */
export const useUiStore = defineStore('ui', () => {
  const leftDrawer = ref(false);
  const rightDrawer = ref(false);
  const sideTab = ref<SidePanelTab>('tank');
  const designsDialog = ref(false);
  const submitDialog = ref(false);
  const compareDialog = ref(false);
  /** "Before" snapshot for the before/after comparison. */
  const beforeImage = ref<string | null>(null);

  function openSide(tab: SidePanelTab): void {
    sideTab.value = tab;
    rightDrawer.value = true;
  }

  return { leftDrawer, rightDrawer, sideTab, designsDialog, submitDialog, compareDialog, beforeImage, openSide };
});

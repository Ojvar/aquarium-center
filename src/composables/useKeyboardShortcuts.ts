import { onBeforeUnmount, onMounted } from 'vue';
import { useDesignStore } from '@/stores/design';

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

/** W/E/R = move/rotate/scale, Del = remove, D = duplicate, Esc = deselect, G = snap. */
export function useKeyboardShortcuts(): void {
  const design = useDesignStore();

  const onKey = (e: KeyboardEvent): void => {
    if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    switch (key) {
      case 'w':
        design.transformMode = 'translate';
        break;
      case 'e':
        design.transformMode = 'rotate';
        break;
      case 'r':
        design.transformMode = 'scale';
        break;
      case 'g':
        design.snap = !design.snap;
        break;
      case 'delete':
      case 'backspace':
        design.removeSelected();
        break;
      case 'd':
        if (design.selectedId) design.duplicateItem(design.selectedId);
        break;
      case 'escape':
        design.select(null);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  onMounted(() => window.addEventListener('keydown', onKey));
  onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
}

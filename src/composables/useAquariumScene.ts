import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Ref, WatchStopHandle } from 'vue';
import { SceneManager } from '@/three/SceneManager';
import { useDesignStore } from '@/stores/design';
import { useCatalogStore } from '@/stores/catalog';
import { useSceneBridge } from './useSceneBridge';

/** Mounts the Three.js engine into `container` and keeps it in sync with the stores. */
export function useAquariumScene(container: Ref<HTMLElement | null>) {
  const design = useDesignStore();
  const catalog = useCatalogStore();
  const { manager } = useSceneBridge();
  const error = ref<string | null>(null);
  const stops: WatchStopHandle[] = [];
  let engine: SceneManager | null = null;

  onMounted(() => {
    if (!container.value) return;
    try {
      engine = new SceneManager(container.value, {
        onSelect: (id) => design.select(id),
        onItemTransform: (id, t) => design.updateTransform(id, t),
        onOverlaps: (ids) => design.setOverlaps(ids),
      });
    } catch (err) {
      console.error(err);
      error.value = 'webgl';
      return;
    }
    const e = engine;
    manager.value = e;

    stops.push(
      watch(
        () => [design.tank, design.background, design.lighting] as const,
        ([tank, background, lighting]) => e.setEnvironment(tank, background, lighting),
        { immediate: true, deep: true },
      ),
      watch(
        () => design.items,
        (items) => e.syncItems(items, (cid) => catalog.get(cid)),
        { immediate: true, deep: true },
      ),
      watch(
        () => design.selectedId,
        (id) => e.select(id),
        { immediate: true },
      ),
      watch(
        () => design.transformMode,
        (mode) => e.setTransformMode(mode),
        { immediate: true },
      ),
      watch(
        () => design.snap,
        (snap) => e.setSnap(snap),
        { immediate: true },
      ),
      watch(
        () => design.animate,
        (on) => e.setAnimationsEnabled(on),
        { immediate: true },
      ),
    );
  });

  onBeforeUnmount(() => {
    stops.forEach((stop) => stop());
    engine?.dispose();
    engine = null;
    manager.value = null;
    design.setOverlaps([]);
  });

  return { error, manager };
}

import { shallowRef } from 'vue';
import type { SceneManager } from '@/three/SceneManager';

/** Single shared handle to the active 3D engine (null when no viewport is mounted). */
const manager = shallowRef<SceneManager | null>(null);

export function useSceneBridge() {
  return {
    manager,
    captureThumbnail: (): string | undefined => manager.value?.captureThumbnail(),
    frameTank: (): void => manager.value?.frameTank(),
  };
}

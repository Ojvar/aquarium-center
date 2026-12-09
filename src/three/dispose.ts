import * as THREE from 'three';

function disposeMaterial(material: THREE.Material): void {
  for (const value of Object.values(material)) {
    if (value instanceof THREE.Texture) value.dispose();
  }
  material.dispose();
}

/** Dispose all geometries, materials and textures under `root`. */
export function disposeObject(root: THREE.Object3D): void {
  root.traverse((node) => {
    if (node.userData.sharedResources === true) return;
    if (
      node instanceof THREE.Mesh ||
      node instanceof THREE.LineSegments ||
      node instanceof THREE.Points
    ) {
      const geometry: THREE.BufferGeometry = node.geometry;
      geometry.dispose();
      const material: THREE.Material | THREE.Material[] = node.material;
      if (Array.isArray(material)) material.forEach(disposeMaterial);
      else disposeMaterial(material);
    }
  });
  root.removeFromParent();
}

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export interface MatOptions {
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  flat?: boolean;
  opacity?: number;
  side?: THREE.Side;
}

export function mat(color: string, o: MatOptions = {}): THREE.MeshStandardMaterial {
  const transparent = o.opacity !== undefined && o.opacity < 1;
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.roughness ?? 0.7,
    metalness: o.metalness ?? 0,
    emissive: o.emissive ?? '#000000',
    emissiveIntensity: o.emissiveIntensity ?? 1,
    flatShading: o.flat ?? false,
    transparent,
    opacity: o.opacity ?? 1,
    depthWrite: !transparent,
    side: o.side ?? THREE.FrontSide,
  });
}

export interface Placement {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
}

export function mesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  p: Placement = {},
): THREE.Mesh {
  const m = new THREE.Mesh(geometry, material);
  if (p.position) m.position.set(...p.position);
  if (p.rotation) m.rotation.set(...p.rotation);
  if (p.scale) m.scale.set(...p.scale);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function group(...children: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  if (children.length) g.add(...children);
  return g;
}

/** Mulberry32 seeded RNG. */
export function seededRandom(seedText: string): () => number {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A lumpy, flat-bottomed rock geometry (radius ~1). */
export function rockGeometry(
  rand: () => number,
  detail = 2,
  roughness = 0.28,
): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(1, detail);
  base.deleteAttribute('normal');
  base.deleteAttribute('uv');
  const g = mergeVertices(base);
  base.dispose();
  const pos = g.getAttribute('position');
  const p1 = rand() * 6;
  const p2 = rand() * 6;
  const p3 = rand() * 6;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * 3.1 + p1) * Math.sin(v.y * 2.7 + p2) * Math.sin(v.z * 3.3 + p3) +
      (rand() - 0.5) * 0.35;
    v.multiplyScalar(1 + n * roughness);
    if (v.y < -0.35) v.y = -0.35 + (v.y + 0.35) * 0.15;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Flat triangle/fin shape in the XY plane. */
export function finGeometry(points: Array<[number, number]>): THREE.BufferGeometry {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ShapeGeometry(shape);
}

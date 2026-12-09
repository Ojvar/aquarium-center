import * as THREE from 'three';
import type { BackgroundConfig, TankConfig } from '@/types';
import { SUBSTRATES, TANK_STYLES } from '@/data/presets';
import { GLASS, substrateTop, waterTop } from '@/utils/tank';
import { disposeObject } from './dispose';
import { seededRandom } from './objects/helpers';

export const STAND_HEIGHT = 55;

function gradientTexture(top: string, bottom: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Builds the tank (glass, frame, water, substrate, backdrop, stand). */
export interface WaterLook {
  color: string;
  opacity: number;
}

export function buildTank(tank: TankConfig, bg: BackgroundConfig, water: WaterLook): THREE.Group {
  const { width: w, height: h, depth: d } = tank;
  const style = TANK_STYLES.find((s) => s.id === tank.style) ?? TANK_STYLES[0]!;
  const g = new THREE.Group();
  g.name = 'tank';

  // Glass
  const glassMat = new THREE.MeshStandardMaterial({
    color: style.glassTint,
    roughness: 0.05,
    metalness: 0.1,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const panel = (pw: number, ph: number, pd: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), glassMat);
    m.position.set(x, y, z);
    m.renderOrder = 2;
    g.add(m);
  };
  panel(w, h, GLASS, 0, h / 2, d / 2 - GLASS / 2);
  panel(w, h, GLASS, 0, h / 2, -d / 2 + GLASS / 2);
  panel(GLASS, h, d - GLASS * 2, -w / 2 + GLASS / 2, h / 2, 0);
  panel(GLASS, h, d - GLASS * 2, w / 2 - GLASS / 2, h / 2, 0);

  // Glass edges (subtle highlight)
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)),
    new THREE.LineBasicMaterial({
      color: style.trim ? '#a5d8ff' : '#e7f5ff',
      transparent: true,
      opacity: style.trim ? 0.35 : 0.6,
    }),
  );
  edges.position.y = h / 2;
  g.add(edges);

  // Black trim, top and bottom
  const trimMat = new THREE.MeshStandardMaterial({
    color: style.trim ?? '#dfe7ee',
    roughness: style.id === 'oak' ? 0.75 : 0.4,
    metalness: style.id === 'oak' ? 0 : 0.3,
  });
  const trim = (y: number, t: number) => {
    const parts: Array<[number, number, number, number, number]> = [
      [w + 0.4, t, 1.2, 0, d / 2],
      [w + 0.4, t, 1.2, 0, -d / 2],
      [1.2, t, d, -w / 2, 0],
      [1.2, t, d, w / 2, 0],
    ];
    for (const [pw, ph, pd, x, z] of parts) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), trimMat);
      m.position.set(x, y, z);
      m.castShadow = true;
      g.add(m);
    }
  };
  if (style.trim) {
    trim(h - 0.6, 1.2);
    trim(0.6, 1.2);
  }

  // Bottom glass plate
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(w, GLASS, d), trimMat);
  bottom.position.y = GLASS / 2;
  bottom.receiveShadow = true;
  g.add(bottom);

  // Substrate with gentle noise on top
  if (tank.substrate !== 'none') {
    const sd = tank.substrateDepth;
    const iw = w - GLASS * 2;
    const id = d - GLASS * 2;
    const geo = new THREE.BoxGeometry(iw, sd, id, Math.ceil(iw / 3), 1, Math.ceil(id / 3));
    const pos = geo.getAttribute('position');
    const rand = seededRandom('sand');
    const p1 = rand() * 10;
    const p2 = rand() * 10;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > sd / 2 - 1e-3) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const edge = Math.abs(x) > iw / 2 - 0.01 || Math.abs(z) > id / 2 - 0.01;
        const n = Math.sin(x * 0.21 + p1) * Math.cos(z * 0.27 + p2) * 0.35;
        pos.setY(i, sd / 2 + (edge ? 0 : n));
      }
    }
    geo.computeVertexNormals();
    const color = SUBSTRATES.find((s) => s.id === tank.substrate)?.color ?? '#e6d3a3';
    const sand = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }),
    );
    sand.position.y = GLASS + sd / 2;
    sand.receiveShadow = true;
    g.add(sand);
  }

  // Water volume
  const wt = waterTop(tank);
  const st = substrateTop(tank);
  const waterMesh = new THREE.Mesh(
    new THREE.BoxGeometry(w - GLASS * 2.2, wt - st, d - GLASS * 2.2),
    new THREE.MeshStandardMaterial({
      color: water.color,
      transparent: true,
      opacity: THREE.MathUtils.clamp(water.opacity, 0.02, 0.5),
      roughness: 0.1,
      depthWrite: false,
    }),
  );
  waterMesh.position.y = st + (wt - st) / 2;
  waterMesh.renderOrder = 1;
  g.add(waterMesh);

  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(w - GLASS * 2, d - GLASS * 2),
    new THREE.MeshStandardMaterial({
      color: water.color,
      transparent: true,
      opacity: THREE.MathUtils.clamp(water.opacity * 2, 0.1, 0.6),
      roughness: 0.05,
      metalness: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = wt;
  surface.renderOrder = 3;
  surface.name = 'water-surface';
  g.add(surface);

  // Backdrop
  if (bg.enabled) {
    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: gradientTexture(bg.topColor, bg.bottomColor) }),
    );
    backdrop.position.set(0, h / 2, -d / 2 - 0.2);
    g.add(backdrop);
  }

  // Stand / cabinet
  const standMat = new THREE.MeshStandardMaterial({
    color: style.cabinet,
    roughness: style.id === 'oak' ? 0.8 : 0.6,
    metalness: style.id === 'oak' ? 0 : 0.15,
  });
  const stand = new THREE.Mesh(new THREE.BoxGeometry(w + 4, STAND_HEIGHT, d + 4), standMat);
  stand.position.y = -STAND_HEIGHT / 2;
  stand.receiveShadow = true;
  stand.castShadow = true;
  g.add(stand);
  const doorMat = new THREE.MeshStandardMaterial({ color: style.door, roughness: 0.5 });
  const knobMat = new THREE.MeshStandardMaterial({ color: '#adb5bd', roughness: 0.3, metalness: 0.8 });
  const doorW = (w + 4) / 2 - 3;
  for (const side of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(doorW, STAND_HEIGHT - 8, 0.6), doorMat);
    door.position.set(side * (doorW / 2 + 1), -STAND_HEIGHT / 2, d / 2 + 2.2);
    g.add(door);
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6, 0.8), knobMat);
    knob.position.set(side * 3, -STAND_HEIGHT / 2, d / 2 + 2.8);
    g.add(knob);
  }

  return g;
}

export function disposeTank(group: THREE.Group): void {
  disposeObject(group);
}

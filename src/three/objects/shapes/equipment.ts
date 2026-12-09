import * as THREE from 'three';
import type { ShapeBuilder } from '../types';
import { group, mat, mesh } from '../helpers';

export const filter: ShapeBuilder = ({ color, accentColor }) => {
  const g = group();
  const body = mat(color, { roughness: 0.4, metalness: 0.2 });
  const grill = mat(accentColor, { roughness: 0.5 });
  const box = new THREE.BoxGeometry(1, 2.6, 0.7);
  box.translate(0, 1.3, 0);
  g.add(mesh(box, body));
  const slot = new THREE.BoxGeometry(0.7, 0.05, 0.02);
  for (let i = 0; i < 10; i++) g.add(mesh(slot, grill, { position: [0, 0.4 + i * 0.12, 0.36] }));
  const tube = new THREE.CylinderGeometry(0.1, 0.1, 0.6, 10);
  tube.rotateX(Math.PI / 2);
  g.add(mesh(tube, grill, { position: [0, 2.35, 0.55] }));
  const cap = new THREE.BoxGeometry(1.05, 0.2, 0.75);
  g.add(mesh(cap, grill, { position: [0, 2.7, 0] }));
  return { object: g };
};

export const heater: ShapeBuilder = ({ color, accentColor }) => {
  const g = group();
  const glass = mat(color, { roughness: 0.05, opacity: 0.45 });
  const coil = mat(accentColor, { roughness: 0.4, emissive: accentColor, emissiveIntensity: 0.6 });
  const black = mat('#1b1b1f', { roughness: 0.5 });
  const tube = new THREE.CapsuleGeometry(0.25, 3.2, 4, 12);
  tube.translate(0, 1.85, 0);
  g.add(mesh(tube, glass));
  const inner = new THREE.CylinderGeometry(0.1, 0.1, 2.6, 8);
  inner.translate(0, 1.7, 0);
  g.add(mesh(inner, coil));
  const capGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.5, 12);
  g.add(mesh(capGeo, black, { position: [0, 3.6, 0] }));
  return { object: g };
};

export const ledLight: ShapeBuilder = ({ color, accentColor }) => {
  const g = group();
  const housing = mat(color, { roughness: 0.3, metalness: 0.6 });
  const led = mat(accentColor, { emissive: accentColor, emissiveIntensity: 2.2, roughness: 0.2 });
  const bar = new THREE.BoxGeometry(10, 0.35, 1.6);
  bar.translate(0, 0.6, 0);
  g.add(mesh(bar, housing));
  const panel = new THREE.BoxGeometry(9.6, 0.05, 1.3);
  g.add(mesh(panel, led, { position: [0, 0.41, 0] }));
  const leg = new THREE.BoxGeometry(0.15, 0.45, 1.8);
  leg.translate(0, 0.225, 0);
  g.add(
    mesh(leg, housing, { position: [-4.7, 0, 0] }),
    mesh(leg, housing, { position: [4.7, 0, 0] }),
  );
  return { object: g };
};

export const airStone: ShapeBuilder = ({ color, rand }) => {
  const disc = new THREE.CylinderGeometry(1, 1.05, 0.35, 24);
  disc.translate(0, 0.175, 0);
  const object = mesh(disc, mat(color, { roughness: 1 }));

  // Bubble column in centimetres (not normalised).
  const overlay = group();
  const bubbleGeo = new THREE.SphereGeometry(0.25, 8, 6);
  const bubbleMat = mat('#e7f5ff', {
    roughness: 0.05,
    opacity: 0.55,
    emissive: '#a5d8ff',
    emissiveIntensity: 0.25,
  });
  const bubbles: Array<{ m: THREE.Mesh; offset: number; drift: number }> = [];
  for (let i = 0; i < 18; i++) {
    const m = mesh(bubbleGeo, bubbleMat);
    m.castShadow = false;
    const s = 0.5 + rand() * 0.9;
    m.scale.setScalar(s);
    overlay.add(m);
    bubbles.push({ m, offset: rand(), drift: rand() * Math.PI * 2 });
  }
  const height = 20;
  return {
    object,
    overlay,
    animateOverlay: (t) => {
      for (const b of bubbles) {
        const k = (t * 0.35 + b.offset) % 1;
        b.m.position.set(
          Math.sin(t * 2 + b.drift) * 0.6 * k,
          1.2 + k * height,
          Math.cos(t * 1.7 + b.drift) * 0.6 * k,
        );
      }
    },
  };
};

export const thermometer: ShapeBuilder = ({ color, accentColor }) => {
  const g = group();
  const glass = new THREE.CapsuleGeometry(0.3, 4, 4, 10);
  glass.translate(0, 2.3, 0);
  g.add(mesh(glass, mat(color, { roughness: 0.05, opacity: 0.5 })));
  const line = new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6);
  line.translate(0, 1.6, 0);
  g.add(mesh(line, mat(accentColor, { emissive: accentColor, emissiveIntensity: 0.4 })));
  const bulb = new THREE.SphereGeometry(0.2, 10, 8);
  g.add(mesh(bulb, mat(accentColor), { position: [0, 0.35, 0] }));
  return { object: g };
};

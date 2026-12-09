import * as THREE from 'three';
import type { ShapeBuilder } from '../types';
import { group, mat, mesh } from '../helpers';

export const castle: ShapeBuilder = ({ color, accentColor }) => {
  const g = group();
  const stone = mat(color, { roughness: 0.9, flat: true });
  const roof = mat(accentColor, { roughness: 0.6 });
  const dark = mat('#1b1b1f', { roughness: 1 });
  const box = (w: number, h: number, d: number) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.translate(0, h / 2, 0);
    return geo;
  };
  g.add(mesh(box(2.2, 1.6, 1.6), stone));
  g.add(mesh(box(1.1, 2.6, 1), stone, { position: [0, 0, -0.1] }));
  // Crenellations
  const cren = box(0.18, 0.2, 0.18);
  for (let i = -2; i <= 2; i++) {
    g.add(mesh(cren, stone, { position: [i * 0.25, 2.6, 0.38] }));
    g.add(mesh(cren, stone, { position: [i * 0.25, 2.6, -0.58] }));
  }
  // Towers
  const towerGeo = new THREE.CylinderGeometry(0.32, 0.36, 2.2, 14);
  towerGeo.translate(0, 1.1, 0);
  const roofGeo = new THREE.ConeGeometry(0.42, 0.8, 14);
  roofGeo.translate(0, 0.4, 0);
  for (const [x, z] of [
    [-1.1, 0.8],
    [1.1, 0.8],
    [-1.1, -0.8],
    [1.1, -0.8],
  ] as const) {
    g.add(mesh(towerGeo, stone, { position: [x, 0, z] }));
    g.add(mesh(roofGeo, roof, { position: [x, 2.2, z] }));
  }
  // Door & windows
  g.add(mesh(box(0.5, 0.8, 0.05), dark, { position: [0, 0, 0.81] }));
  g.add(mesh(box(0.2, 0.3, 0.05), dark, { position: [0, 1.9, 0.41] }));
  return { object: g };
};

export const chest: ShapeBuilder = ({ color, accentColor, rand }) => {
  const g = group();
  const wood = mat(color, { roughness: 0.85 });
  const gold = mat(accentColor, {
    roughness: 0.3,
    metalness: 0.8,
    emissive: accentColor,
    emissiveIntensity: 0.08,
  });
  const body = new THREE.BoxGeometry(2, 1, 1.2);
  body.translate(0, 0.5, 0);
  g.add(mesh(body, wood));
  const bandGeo = new THREE.BoxGeometry(0.12, 1.02, 1.22);
  bandGeo.translate(0, 0.5, 0);
  g.add(
    mesh(bandGeo, gold, { position: [-0.7, 0, 0] }),
    mesh(bandGeo, gold, { position: [0.7, 0, 0] }),
  );
  // Open lid, hinged at the back edge
  const lidPivot = group();
  lidPivot.position.set(0, 1, -0.6);
  lidPivot.rotation.x = -1.1;
  const lid = new THREE.CylinderGeometry(0.6, 0.6, 2, 16, 1, false, 0, Math.PI);
  lid.rotateZ(Math.PI / 2);
  lid.translate(0, 0, 0.6);
  lidPivot.add(mesh(lid, wood));
  g.add(lidPivot);
  // Coins
  const coin = new THREE.CylinderGeometry(0.12, 0.12, 0.03, 12);
  for (let i = 0; i < 26; i++) {
    const inside = i < 14;
    g.add(
      mesh(coin, gold, {
        position: inside
          ? [(rand() - 0.5) * 1.7, 1 + rand() * 0.12, (rand() - 0.5) * 0.9]
          : [(rand() - 0.5) * 2.4, 0.02, 0.7 + rand() * 0.7],
        rotation: [(rand() - 0.5) * 0.6, 0, (rand() - 0.5) * 0.6],
      }),
    );
  }
  return { object: g };
};

export const shipwreck: ShapeBuilder = ({ color, accentColor }) => {
  const g = group();
  const wood = mat(color, { roughness: 0.9, flat: true });
  const sail = mat(accentColor, { roughness: 1, opacity: 0.85, side: THREE.DoubleSide });
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2, 0.9);
  hullShape.lineTo(2.3, 1.1);
  hullShape.quadraticCurveTo(1.8, 0, 1.2, 0);
  hullShape.lineTo(-1.6, 0);
  hullShape.quadraticCurveTo(-2.1, 0.3, -2, 0.9);
  const hull = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1,
    bevelEnabled: true,
    bevelSize: 0.15,
    bevelThickness: 0.2,
    bevelSegments: 2,
  });
  hull.translate(0, 0, -0.5);
  const ship = group();
  ship.add(mesh(hull, wood));
  const mastGeo = new THREE.CylinderGeometry(0.06, 0.08, 2.4, 8);
  mastGeo.translate(0, 1.2, 0);
  ship.add(mesh(mastGeo, wood, { position: [0.2, 1, 0] }));
  const brokenMast = new THREE.CylinderGeometry(0.05, 0.07, 1.1, 8);
  brokenMast.translate(0, 0.55, 0);
  ship.add(mesh(brokenMast, wood, { position: [-1.2, 1, 0], rotation: [0, 0, 0.5] }));
  const sailGeo = new THREE.PlaneGeometry(1.2, 1.1, 4, 4);
  const sp = sailGeo.getAttribute('position');
  for (let i = 0; i < sp.count; i++)
    sp.setZ(i, Math.sin(sp.getX(i) * 2) * 0.1 - Math.abs(sp.getY(i)) * 0.1);
  sailGeo.computeVertexNormals();
  ship.add(mesh(sailGeo, sail, { position: [0.25, 2.2, 0.05], rotation: [0, Math.PI / 2, 0.08] }));
  ship.rotation.z = 0.18;
  ship.rotation.x = 0.12;
  g.add(ship);
  return { object: g };
};

export const ruins: ShapeBuilder = ({ color, rand }) => {
  const g = group();
  const marble = mat(color, { roughness: 0.6 });
  const slab = new THREE.BoxGeometry(3, 0.2, 1.6);
  slab.translate(0, 0.1, 0);
  g.add(mesh(slab, marble, { rotation: [0, 0.05, 0.02] }));
  const heights = [2.2, 1.4, 0.8];
  heights.forEach((h, i) => {
    const col = new THREE.CylinderGeometry(0.22, 0.25, h, 16);
    col.translate(0, h / 2, 0);
    const x = -1 + i * 1;
    g.add(mesh(col, marble, { position: [x, 0.2, -0.3 + rand() * 0.2] }));
    if (i === 0) {
      const cap = new THREE.BoxGeometry(0.65, 0.18, 0.65);
      g.add(mesh(cap, marble, { position: [x, 0.2 + h + 0.09, -0.2] }));
    }
  });
  const fallen = new THREE.CylinderGeometry(0.22, 0.22, 1.6, 16);
  g.add(mesh(fallen, marble, { position: [0.4, 0.42, 0.45], rotation: [0, 0.4, Math.PI / 2] }));
  return { object: g };
};

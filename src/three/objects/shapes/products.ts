import * as THREE from 'three';
import type { ShapeBuilder } from '../types';
import { group, mat, mesh } from '../helpers';

/** Store-only products (food, care). Rendered as product shots in the shop. */

export const jar: ShapeBuilder = ({ color, accentColor }) => {
  const g = group();
  const body = mat(color, { roughness: 0.35, metalness: 0.05 });
  const label = mat(accentColor, { roughness: 0.6 });
  const lid = mat('#20262e', { roughness: 0.4, metalness: 0.3 });
  const can = new THREE.CylinderGeometry(1, 1, 2.2, 40);
  can.translate(0, 1.1, 0);
  g.add(mesh(can, body));
  const band = new THREE.CylinderGeometry(1.01, 1.01, 1.1, 40, 1, true);
  g.add(mesh(band, label, { position: [0, 1.15, 0] }));
  const cap = new THREE.CylinderGeometry(1.04, 1.04, 0.38, 40);
  g.add(mesh(cap, lid, { position: [0, 2.39, 0] }));
  const ring = new THREE.TorusGeometry(1.03, 0.04, 8, 40);
  ring.rotateX(Math.PI / 2);
  g.add(mesh(ring, lid, { position: [0, 2.2, 0] }));
  return { object: g };
};

export const bottle: ShapeBuilder = ({ color, accentColor }) => {
  const g = group();
  const body = mat(color, { roughness: 0.25, metalness: 0.05 });
  const label = mat(accentColor, { roughness: 0.55 });
  const cap = mat('#f1f3f5', { roughness: 0.35 });
  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.95, 0),
    new THREE.Vector2(1, 0.1),
    new THREE.Vector2(1, 2.4),
    new THREE.Vector2(0.9, 2.75),
    new THREE.Vector2(0.45, 3.05),
    new THREE.Vector2(0.38, 3.3),
    new THREE.Vector2(0, 3.3),
  ];
  g.add(mesh(new THREE.LatheGeometry(profile, 40), body));
  const band = new THREE.CylinderGeometry(1.012, 1.012, 1.3, 40, 1, true);
  g.add(mesh(band, label, { position: [0, 1.25, 0] }));
  const top = new THREE.CylinderGeometry(0.44, 0.44, 0.55, 24);
  g.add(mesh(top, cap, { position: [0, 3.5, 0] }));
  return { object: g };
};

export const kitBox: ShapeBuilder = ({ color, accentColor }) => {
  const g = group();
  const box = mat(color, { roughness: 0.6 });
  const stripe = mat(accentColor, { roughness: 0.5 });
  const geo = new THREE.BoxGeometry(2.4, 1.6, 1.2);
  geo.translate(0, 0.8, 0);
  g.add(mesh(geo, box));
  g.add(mesh(new THREE.BoxGeometry(2.42, 0.34, 1.22), stripe, { position: [0, 1.1, 0] }));
  const vial = new THREE.CylinderGeometry(0.14, 0.14, 0.9, 16);
  const vialMat = mat('#e9f7ff', { roughness: 0.1, opacity: 0.75 });
  const capMat = mat(accentColor, { roughness: 0.4 });
  for (let i = 0; i < 3; i++) {
    g.add(mesh(vial, vialMat, { position: [-0.5 + i * 0.5, 2.05, 0.1] }));
    g.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 16), capMat, { position: [-0.5 + i * 0.5, 2.55, 0.1] }));
  }
  return { object: g };
};

export const bag: ShapeBuilder = ({ color, accentColor }) => {
  const g = group();
  const body = mat(color, { roughness: 0.55 });
  const label = mat(accentColor, { roughness: 0.5 });
  const geo = new THREE.BoxGeometry(2, 2.8, 0.9, 6, 8, 3);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = (y + 1.4) / 2.8;
    // Pillow shape: thinner at the top seal, rounded body.
    const bulge = Math.sin(Math.PI * Math.min(1, t * 1.08)) * 0.9 + 0.1;
    pos.setZ(i, pos.getZ(i) * bulge);
    pos.setX(i, pos.getX(i) * (0.94 + 0.06 * bulge));
  }
  geo.computeVertexNormals();
  geo.translate(0, 1.4, 0);
  g.add(mesh(geo, body));
  g.add(mesh(new THREE.BoxGeometry(2.02, 0.18, 0.08), label, { position: [0, 2.72, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(1.3, 0.9), label, { position: [0, 1.3, 0.47] }));
  return { object: g };
};

export const net: ShapeBuilder = ({ color, accentColor }) => {
  const g = group();
  const handle = mat(color, { roughness: 0.35, metalness: 0.3 });
  const mesh2 = mat(accentColor, { roughness: 0.8, opacity: 0.55, side: THREE.DoubleSide });
  const stick = new THREE.CylinderGeometry(0.07, 0.07, 3.4, 12);
  g.add(mesh(stick, handle, { position: [0, 1.7, 0] }));
  const frame = new THREE.TorusGeometry(0.8, 0.06, 8, 36);
  g.add(mesh(frame, handle, { position: [0, 4.2, 0] }));
  const bagGeo = new THREE.ConeGeometry(0.78, 1.1, 24, 1, true);
  bagGeo.rotateX(Math.PI / 2);
  g.add(mesh(bagGeo, mesh2, { position: [0, 4.2, -0.55] }));
  return { object: g };
};

import * as THREE from 'three';
import type { ShapeBuilder } from '../types';
import { group, mat, mesh } from '../helpers';

export const branchCoral: ShapeBuilder = ({ color, accentColor, rand }) => {
  const g = group();
  const m = mat(color, { roughness: 0.55 });
  const tipMat = mat(accentColor, { roughness: 0.4 });
  const tipGeo = new THREE.SphereGeometry(1, 8, 6);

  const branch = (parent: THREE.Object3D, depth: number, radius: number, len: number): void => {
    const geo = new THREE.CylinderGeometry(radius * 0.7, radius, len, 7);
    geo.translate(0, len / 2, 0);
    parent.add(mesh(geo, m));
    const tip = group();
    tip.position.y = len;
    parent.add(tip);
    if (depth === 0) {
      tip.add(mesh(tipGeo, tipMat, { scale: [radius * 0.9, radius * 0.9, radius * 0.9] }));
      return;
    }
    const n = 2 + Math.floor(rand() * 2);
    for (let i = 0; i < n; i++) {
      const pivot = group();
      pivot.rotation.set((rand() - 0.5) * 1.2, rand() * Math.PI * 2, 0.3 + rand() * 0.5);
      tip.add(pivot);
      branch(pivot, depth - 1, radius * 0.72, len * (0.7 + rand() * 0.2));
    }
  };

  for (let i = 0; i < 3; i++) {
    const root = group();
    root.position.set((rand() - 0.5) * 0.6, 0, (rand() - 0.5) * 0.6);
    root.rotation.set((rand() - 0.5) * 0.5, 0, (rand() - 0.5) * 0.5);
    g.add(root);
    branch(root, 3, 0.16, 0.9);
  }
  return { object: g };
};

export const brainCoral: ShapeBuilder = ({ color, accentColor, rand }) => {
  const geo = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = geo.getAttribute('position');
  const v = new THREE.Vector3();
  const f1 = 9 + rand() * 4;
  const f2 = 9 + rand() * 4;
  const colors: number[] = [];
  const c1 = new THREE.Color(color);
  const c2 = new THREE.Color(accentColor);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const groove = Math.sin(v.x * f1 + Math.sin(v.z * 4) * 2) * Math.sin(v.z * f2 + v.y * 3);
    v.multiplyScalar(1 + groove * 0.04);
    pos.setXYZ(i, v.x, v.y * 0.8, v.z);
    c.copy(c1).lerp(c2, (groove + 1) / 2);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const m = mat('#ffffff', { roughness: 0.75 });
  m.vertexColors = true;
  return { object: mesh(geo, m) };
};

export const fanCoral: ShapeBuilder = ({ color, rand }) => {
  const g = group();
  const m = mat(color, { roughness: 0.6 });
  const web = mat(color, { roughness: 0.8, opacity: 0.55, side: THREE.DoubleSide });
  const membrane = new THREE.CircleGeometry(1.8, 32, 0.15, Math.PI - 0.3);
  g.add(mesh(membrane, web, { position: [0, 0.3, 0] }));
  for (let i = 0; i < 9; i++) {
    const a = 0.2 + (i / 8) * (Math.PI - 0.4);
    const len = 1.6 + rand() * 0.4;
    const geo = new THREE.CylinderGeometry(0.02, 0.06, len, 5);
    geo.translate(0, len / 2, 0);
    g.add(mesh(geo, m, { position: [0, 0.3, 0], rotation: [0, 0, a - Math.PI / 2] }));
  }
  const stalk = new THREE.CylinderGeometry(0.06, 0.1, 0.35, 6);
  stalk.translate(0, 0.175, 0);
  g.add(mesh(stalk, m));
  return { object: g };
};

export const anemone: ShapeBuilder = ({ color, accentColor, rand }) => {
  const g = group();
  const base = new THREE.CylinderGeometry(0.7, 0.9, 0.5, 16);
  base.translate(0, 0.25, 0);
  g.add(mesh(base, mat(color, { roughness: 0.5 })));
  const tentacle = new THREE.CapsuleGeometry(0.07, 0.8, 3, 6);
  tentacle.translate(0, 0.45, 0);
  const tipGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const tm = mat(color, { roughness: 0.4 });
  const tipM = mat(accentColor, { roughness: 0.3, emissive: accentColor, emissiveIntensity: 0.15 });
  for (let i = 0; i < 44; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 0.6;
    const pivot = group();
    pivot.position.set(Math.cos(a) * r, 0.45, Math.sin(a) * r);
    pivot.rotation.set(Math.sin(a) * r * 1.2, 0, -Math.cos(a) * r * 1.2);
    pivot.add(mesh(tentacle, tm));
    pivot.add(mesh(tipGeo, tipM, { position: [0, 0.95, 0] }));
    g.add(pivot);
  }
  return { object: g };
};

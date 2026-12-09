import * as THREE from 'three';
import type { ShapeBuilder } from '../types';
import { group, mat, mesh } from '../helpers';

export const leafyPlant: ShapeBuilder = ({ color, accentColor, rand }) => {
  const g = group();
  const leafGeo = new THREE.SphereGeometry(1, 10, 8);
  leafGeo.translate(0, 1, 0);
  const mats = [mat(color, { roughness: 0.6 }), mat(accentColor, { roughness: 0.6 })];
  const count = 11;
  for (let i = 0; i < count; i++) {
    const pivot = group();
    pivot.rotation.y = (i / count) * Math.PI * 2 + rand() * 0.4;
    const len = 0.8 + rand() * 0.6;
    const leaf = mesh(leafGeo, mats[i % 2] ?? mats[0]!, {
      rotation: [0, 0, 0.25 + rand() * 0.55],
      scale: [0.22, len, 0.05],
    });
    pivot.add(leaf);
    g.add(pivot);
  }
  return { object: g };
};

export const stemPlant: ShapeBuilder = ({ color, accentColor, rand }) => {
  const g = group();
  const stemMat = mat(color, { roughness: 0.7 });
  const leafMat = mat(color, { roughness: 0.6 });
  const tipMat = mat(accentColor, { roughness: 0.6 });
  const leafGeo = new THREE.SphereGeometry(0.12, 6, 4);
  for (let s = 0; s < 6; s++) {
    const h = 2.2 + rand() * 1.2;
    const stem = group();
    stem.position.set((rand() - 0.5) * 0.8, 0, (rand() - 0.5) * 0.8);
    stem.rotation.set((rand() - 0.5) * 0.25, 0, (rand() - 0.5) * 0.25);
    const stemGeo = new THREE.CylinderGeometry(0.02, 0.03, h, 5);
    stemGeo.translate(0, h / 2, 0);
    stem.add(mesh(stemGeo, stemMat));
    for (let y = 0.2; y < h; y += 0.18) {
      const tip = y > h * 0.75;
      for (let k = 0; k < 2; k++) {
        const a = y * 7 + k * Math.PI;
        stem.add(
          mesh(leafGeo, tip ? tipMat : leafMat, {
            position: [Math.cos(a) * 0.14, y, Math.sin(a) * 0.14],
            scale: [1.4, 0.35, 0.8],
            rotation: [0, -a, 0],
          }),
        );
      }
    }
    g.add(stem);
  }
  return { object: g };
};

export const carpet: ShapeBuilder = ({ color, rand }) => {
  const g = group();
  const geo = new THREE.SphereGeometry(1, 7, 5);
  const shades = [color, '#69db7c', '#2f9e44'].map((c) => mat(c, { roughness: 0.8 }));
  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand());
    g.add(
      mesh(geo, shades[i % shades.length] ?? shades[0]!, {
        position: [Math.cos(a) * r * 3, 0.15, Math.sin(a) * r * 2],
        scale: [0.45, 0.25 + rand() * 0.2, 0.45],
      }),
    );
  }
  return { object: g };
};

export const grass: ShapeBuilder = ({ color, rand }) => {
  const g = group();
  const m = mat(color, { roughness: 0.6, side: THREE.DoubleSide });
  for (let i = 0; i < 16; i++) {
    const h = 3 + rand() * 2;
    const geo = new THREE.PlaneGeometry(0.16, h, 1, 8);
    geo.translate(0, h / 2, 0);
    const pos = geo.getAttribute('position');
    const bend = (rand() - 0.5) * 0.25;
    for (let v = 0; v < pos.count; v++) {
      const y = pos.getY(v);
      pos.setX(v, pos.getX(v) + bend * y * y * 0.3);
    }
    geo.computeVertexNormals();
    g.add(
      mesh(geo, m, {
        position: [(rand() - 0.5) * 1.2, 0, (rand() - 0.5) * 0.8],
        rotation: [0, rand() * Math.PI, (rand() - 0.5) * 0.2],
      }),
    );
  }
  return { object: g };
};

export const mossBall: ShapeBuilder = ({ color, rand }) => {
  const geo = new THREE.IcosahedronGeometry(1, 4);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + (rand() - 0.5) * 0.06;
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return { object: mesh(geo, mat(color, { roughness: 1, flat: true })) };
};

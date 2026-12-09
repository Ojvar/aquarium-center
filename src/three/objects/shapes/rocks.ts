import * as THREE from 'three';
import type { ShapeBuilder } from '../types';
import { group, mat, mesh, rockGeometry } from '../helpers';

export const rock: ShapeBuilder = ({ color, rand }) => ({
  object: mesh(rockGeometry(rand), mat(color, { roughness: 0.95, flat: true })),
});

export const stonePile: ShapeBuilder = ({ color, rand }) => {
  const g = group();
  const m = mat(color, { roughness: 1, flat: true });
  const spots: Array<[number, number, number, number]> = [
    [-0.9, 0, 0.2, 0.8],
    [0.6, 0, -0.3, 1],
    [0.1, 0, 0.8, 0.6],
    [1.4, 0, 0.6, 0.5],
    [-0.2, 0.5, -0.2, 0.55],
  ];
  for (const [x, y, z, s] of spots) {
    g.add(mesh(rockGeometry(rand, 1), m, { position: [x, y, z], scale: [s, s * 0.8, s] }));
  }
  return { object: g };
};

export const driftwood: ShapeBuilder = ({ color, rand }) => {
  const g = group();
  const m = mat(color, { roughness: 0.9, flat: true });
  const trunk = new THREE.CylinderGeometry(0.18, 0.32, 3, 7);
  g.add(mesh(trunk, m, { position: [0, 0.25, 0], rotation: [0, 0, Math.PI / 2 - 0.15] }));
  for (let i = 0; i < 6; i++) {
    const len = 1 + rand() * 1.4;
    const geo = new THREE.CylinderGeometry(0.04, 0.14, len, 6);
    geo.translate(0, len / 2, 0);
    const x = -1.2 + i * 0.5;
    g.add(
      mesh(geo, m, {
        position: [x, 0.3, (rand() - 0.5) * 0.4],
        rotation: [(rand() - 0.5) * 0.9, rand() * Math.PI, (rand() - 0.5) * 1.4],
      }),
    );
  }
  return { object: g };
};

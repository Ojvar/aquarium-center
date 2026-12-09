import * as THREE from 'three';
import type { ShapeBuilder, ShapeContext, BuiltShape } from '../types';
import { finGeometry, group, mat, mesh } from '../helpers';

interface FishOptions {
  tall: boolean;
}

function buildFish(
  { color, accentColor, rand, tags }: ShapeContext,
  opts: FishOptions,
): BuiltShape {
  const g = group();
  const bodyMat = mat(color, { roughness: 0.35, metalness: 0.1 });
  const finMat = mat(accentColor, { roughness: 0.5, opacity: 0.9, side: THREE.DoubleSide });

  // Body: sphere whose poles lie on the X axis (head at +X).
  const bodyGeo = new THREE.SphereGeometry(1, 28, 16);
  bodyGeo.rotateZ(-Math.PI / 2);
  const bodyScale: [number, number, number] = opts.tall ? [1, 0.75, 0.22] : [1, 0.5, 0.32];
  g.add(mesh(bodyGeo, bodyMat, { scale: bodyScale }));

  // Stripes / bands
  const striped = tags.includes('striped') || opts.tall;
  if (striped) {
    const bandMat = mat(opts.tall ? accentColor : '#ffffff', { roughness: 0.4 });
    const bands: Array<[number, number]> = opts.tall
      ? [
          [0.75, 0.12],
          [1.35, 0.14],
          [1.95, 0.12],
        ]
      : [
          [0.75, 0.22],
          [1.55, 0.2],
          [2.45, 0.14],
        ];
    for (const [start, len] of bands) {
      const geo = new THREE.SphereGeometry(1.015, 28, 4, 0, Math.PI * 2, start, len);
      geo.rotateZ(-Math.PI / 2);
      g.add(mesh(geo, bandMat, { scale: bodyScale }));
    }
  }

  // Tail on a pivot so it can wiggle.
  const tailPivot = group();
  tailPivot.position.x = -0.92;
  const tail = opts.tall
    ? finGeometry([
        [0, 0],
        [-0.55, 0.45],
        [-0.45, 0],
        [-0.55, -0.45],
      ])
    : finGeometry([
        [0, 0],
        [-0.6, 0.42],
        [-0.48, 0],
        [-0.6, -0.42],
      ]);
  tailPivot.add(mesh(tail, finMat));
  g.add(tailPivot);

  // Dorsal / anal fins
  if (opts.tall) {
    g.add(
      mesh(
        finGeometry([
          [0.3, 0.6],
          [-0.2, 2.1],
          [-0.6, 0.45],
        ]),
        finMat,
      ),
    );
    g.add(
      mesh(
        finGeometry([
          [0.3, -0.6],
          [-0.2, -2.1],
          [-0.6, -0.45],
        ]),
        finMat,
      ),
    );
  } else {
    g.add(
      mesh(
        finGeometry([
          [0.35, 0.42],
          [-0.1, 0.78],
          [-0.55, 0.35],
        ]),
        finMat,
      ),
    );
  }

  // Pectoral fins
  const pectoral = finGeometry([
    [0, 0],
    [-0.35, 0.12],
    [-0.3, -0.12],
  ]);
  const zOff = bodyScale[2] * 0.95;
  const finL = mesh(pectoral, finMat, { position: [0.35, -0.1, zOff], rotation: [0, 0.4, 0] });
  const finR = mesh(pectoral, finMat, { position: [0.35, -0.1, -zOff], rotation: [0, -0.4, 0] });
  g.add(finL, finR);

  // Eyes
  const eyeWhite = new THREE.SphereGeometry(0.09, 10, 8);
  const pupil = new THREE.SphereGeometry(0.05, 8, 6);
  const white = mat('#f8f9fa', { roughness: 0.2 });
  const black = mat('#111111', { roughness: 0.1 });
  for (const side of [1, -1]) {
    const z = side * bodyScale[2] * 0.75;
    g.add(mesh(eyeWhite, white, { position: [0.68, 0.12, z] }));
    g.add(mesh(pupil, black, { position: [0.72, 0.13, z + side * 0.06] }));
  }

  const phase = rand() * Math.PI * 2;
  const speed = 7 + rand() * 4;
  return {
    object: g,
    animate: (t) => {
      tailPivot.rotation.y = Math.sin(t * speed + phase) * 0.45;
      finL.rotation.y = 0.4 + Math.sin(t * speed * 0.6 + phase) * 0.3;
      finR.rotation.y = -0.4 - Math.sin(t * speed * 0.6 + phase) * 0.3;
    },
  };
}

export const fish: ShapeBuilder = (ctx) => buildFish(ctx, { tall: false });
export const angelfish: ShapeBuilder = (ctx) => buildFish(ctx, { tall: true });

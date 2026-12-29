import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lathed, type Profile } from './lathe';
import type { Point } from './street-kit';

const turned = (profile: Profile, sides = 18) => lathed(profile, sides);

export const BALL = new THREE.SphereGeometry(1, 14, 9);
export const KNOB = new THREE.SphereGeometry(1, 7, 4, 0, Math.PI * 2, 0, Math.PI * 0.68);
export const PEA = new THREE.SphereGeometry(1, 7, 5);
export const HOOP = new THREE.TorusGeometry(1, 0.09, 4, 18);
export const RING = new THREE.TorusGeometry(1, 0.09, 6, 36);
export const WIRE = new THREE.TorusGeometry(1, 0.045, 3, 18);

export const CAKE = turned(
  [
    [1, 0],
    [1, 0.84],
    [0.975, 0.94],
    [0.9, 1],
    [0, 1],
  ],
  28
);
export const DOLLOP = turned(
  [
    [0.82, 0],
    [1, 0.18],
    [0.8, 0.44],
    [0.5, 0.7],
    [0.2, 0.92],
    [0, 1],
  ],
  7
);
export const BUN = turned(
  [
    [0.8, 0],
    [1, 0.24],
    [0.94, 0.56],
    [0.7, 0.84],
    [0.36, 0.97],
    [0, 1],
  ],
  14
);
export const CHEESE = turned(
  [
    [0.95, 0],
    [1.02, 0.2],
    [1.03, 0.78],
    [0.96, 0.98],
    [0.9, 1],
    [0, 1],
  ],
  24
);
export const BOTTLE = turned(
  [
    [0.94, 0],
    [1, 0.03],
    [1, 0.57],
    [0.9, 0.65],
    [0.5, 0.74],
    [0.35, 0.79],
    [0.33, 1],
    [0, 1],
  ],
  12
);
export const JAR = turned(
  [
    [0.92, 0],
    [1, 0.05],
    [1, 0.76],
    [0.78, 0.86],
    [0.78, 0.9],
  ],
  16
);
export const CUP = turned(
  [
    [0.48, 0],
    [0.42, 0.1],
    [0.76, 0.34],
    [0.96, 0.7],
    [1, 1],
    [0.94, 1],
    [0.6, 0.4],
    [0, 0.34],
  ],
  12
);
export const SAUCER = turned(
  [
    [0.5, 0],
    [1, 0.7],
    [1, 1],
    [0.5, 0.35],
    [0, 0.35],
  ],
  18
);
export const URN = turned(
  [
    [0.58, 0],
    [0.66, 0.06],
    [0.95, 0.28],
    [1, 0.48],
    [0.86, 0.74],
    [0.56, 0.9],
    [0.6, 0.94],
    [0.46, 0.99],
    [0.14, 1.04],
    [0.17, 1.11],
    [0, 1.18],
  ],
  18
);
export const VASE = turned(
  [
    [0.55, 0],
    [0.9, 0.2],
    [1, 0.42],
    [0.72, 0.74],
    [0.52, 0.88],
    [0.66, 1],
  ],
  16
);
export const PAIL = turned(
  [
    [0.74, 0],
    [0.96, 0.94],
    [1.03, 0.95],
    [1.03, 1],
    [0.92, 1],
    [0.88, 0.86],
    [0, 0.86],
  ],
  16
);
export const TURNED_STEM = turned(
  [
    [1, 0],
    [1, 0.03],
    [0.42, 0.07],
    [0.24, 0.12],
    [0.34, 0.2],
    [0.2, 0.3],
    [0.17, 0.72],
    [0.32, 0.8],
    [0.18, 0.87],
    [0.3, 1],
  ],
  12
);

type Ring = readonly Point[];

/** All rings need as many points, running anticlockwise as seen from the last. */
export function lofted(rings: readonly Ring[], shade?: (ring: number, point: number) => number): THREE.BufferGeometry {
  const each = rings[0].length;
  const index: number[] = [];
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < each - 1; k++) {
      const [a, b] = [i * each + k, (i + 1) * each + k];
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(rings.flat(2), 3));
  made.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(rings.length * each * 2).fill(0), 2));
  if (shade) {
    const tones = rings.flatMap((ring, i) => ring.flatMap((_, k) => new Array(3).fill(shade(i, k))));
    made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  }
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

type Station = readonly [z: number, half: number, top: number, base: number];

const ARCH = 12;

function upper(stations: readonly Station[]): THREE.BufferGeometry {
  const rings = stations.map(([z, half, top, base]) =>
    Array.from({ length: ARCH + 1 }, (_, k): Point => {
      const turn = (k / ARCH) * Math.PI;
      const [across, up] = [Math.cos(turn), Math.sin(turn)];
      return [Math.sign(across) * Math.abs(across) ** 0.75 * half, base + (top - base) * up ** 0.72, z];
    })
  );
  return lofted(rings, (ring, k) => {
    const [z] = stations[ring];
    const crown = Math.sin((k / ARCH) * Math.PI);
    const polish = Math.exp(-(((z - 0.112) / 0.018) ** 2)) * Math.max(0, crown - 0.5) * 1.7;
    return 0.62 + 0.42 * crown + polish;
  });
}

function sole(stations: readonly Station[], thick: number, proud: number): THREE.BufferGeometry {
  return lofted(
    stations.map(([z, half, , base]): Ring => {
      const [x, low] = [half + proud, base - thick];
      return [
        [x, base + 0.002, z],
        [-x, base + 0.002, z],
        [-x, low, z],
        [x, low, z],
        [x, base + 0.002, z],
      ];
    })
  );
}

const LAST: readonly Station[] = [
  [-0.138, 0.012, 0.052, 0.024],
  [-0.13, 0.029, 0.068, 0.023],
  [-0.108, 0.035, 0.074, 0.023],
  [-0.07, 0.034, 0.072, 0.021],
  [-0.03, 0.032, 0.079, 0.016],
  [0.005, 0.036, 0.085, 0.011],
  [0.035, 0.042, 0.071, 0.009],
  [0.07, 0.046, 0.054, 0.009],
  [0.1, 0.045, 0.047, 0.01],
  [0.125, 0.037, 0.041, 0.012],
  [0.142, 0.022, 0.03, 0.014],
  [0.151, 0.003, 0.018, 0.015],
];
const COURT: readonly Station[] = [
  [-0.114, 0.006, 0.106, 0.064],
  [-0.106, 0.021, 0.119, 0.064],
  [-0.085, 0.027, 0.112, 0.061],
  [-0.05, 0.025, 0.087, 0.049],
  [-0.01, 0.026, 0.058, 0.028],
  [0.03, 0.032, 0.043, 0.012],
  [0.065, 0.037, 0.047, 0.007],
  [0.095, 0.034, 0.04, 0.007],
  [0.12, 0.022, 0.028, 0.008],
  [0.142, 0.007, 0.017, 0.009],
  [0.148, 0.001, 0.011, 0.009],
];

export const SHOE = { upper: upper(LAST), sole: sole(LAST, 0.009, 0.004) };
export const PUMP = { upper: upper(COURT), sole: sole(COURT, 0.005, 0.001) };

export const BOOT_LEG = lofted(
  [
    [0.062, 0.034, 0.066, -0.064],
    [0.1, 0.034, 0.056, -0.07],
    [0.15, 0.038, 0.054, -0.074],
    [0.2, 0.042, 0.056, -0.076],
  ].map(([y, half, deep, z]) =>
    Array.from({ length: 17 }, (_, k): Point => {
      const turn = (-k / 16) * Math.PI * 2;
      return [Math.cos(turn) * half, y, z + Math.sin(turn) * deep];
    })
  ),
  (ring, k) => 0.78 + 0.26 * Math.max(0, Math.sin((-k / 16) * Math.PI * 2 + 0.9)) + ring * 0.03
);

export const CROISSANT = lofted(
  Array.from({ length: 19 }, (_, i): Ring => {
    const along = i / 18;
    const bend = (along - 0.5) * 2.5;
    const plump = Math.sin(along * Math.PI) ** 0.75 * 0.3 + 0.03;
    const thick = plump * (i % 3 === 1 ? 1.08 : i % 3 === 2 ? 1 : 0.9);
    const middle: Point = [Math.sin(bend) * 0.72, 0, 0.55 - Math.cos(bend) * 0.72];
    return Array.from({ length: 11 }, (_, k): Point => {
      const turn = (k / 10) * Math.PI;
      const out = Math.cos(turn) * thick;
      return [middle[0] + Math.sin(bend) * out, Math.sin(turn) * thick * 1.15, middle[2] - Math.cos(bend) * out];
    });
  }),
  (ring, k) => (ring % 3 === 1 ? 1.16 : 0.74) * (0.72 + 0.4 * Math.sin((k / 10) * Math.PI))
);

export const LOAF = lofted(
  Array.from({ length: 13 }, (_, i): Ring => {
    const along = (i / 12) * 2 - 1;
    const plump = Math.sqrt(Math.max(0, 1 - along ** 4)) + 0.02;
    const rise = plump * (Math.abs(along) < 0.75 && i % 3 === 0 ? 0.9 : 1);
    return Array.from({ length: 11 }, (_, k): Point => {
      const turn = (k / 10) * Math.PI;
      return [Math.cos(turn) * 0.42 * plump, Math.sin(turn) * 0.42 * rise, along];
    });
  }),
  (ring, k) => (ring % 3 === 0 ? 1.45 : 0.86) * (0.66 + 0.4 * Math.sin((k / 10) * Math.PI))
);

function shaped(source: THREE.BufferGeometry, move: (at: THREE.Vector3) => void): THREE.BufferGeometry {
  const { position } = source.attributes;
  const at = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    move(at.fromBufferAttribute(position, i));
    position.setXYZ(i, at.x, at.y, at.z);
  }
  source.computeVertexNormals();
  return source;
}

export const TRILBY = shaped(
  turned(
    [
      [1, 0],
      [0.99, 0.35],
      [0.93, 0.78],
      [0.84, 1.04],
      [0.66, 1.16],
      [0.36, 1.17],
      [0, 1.16],
    ],
    28
  ),
  (at) => {
    const high = Math.max(0, at.y - 0.55) / 0.6;
    at.y -= 0.42 * high * Math.exp(-((at.x / 0.24) ** 2));
    at.x *= 1 - 0.34 * high * Math.max(0, at.z);
    at.x *= 0.9;
  }
);
export const BOWLER = turned(
  [
    [1, 0],
    [1.02, 0.4],
    [0.96, 0.78],
    [0.78, 1.06],
    [0.46, 1.22],
    [0, 1.27],
  ],
  28
);
export const BRIM = shaped(
  turned(
    [
      [0.96, -0.03],
      [1.4, -0.05],
      [1.72, 0],
      [1.78, 0.05],
      [1.72, 0.05],
      [1.4, 0.01],
      [0.96, 0.04],
    ],
    32
  ),
  (at) => {
    const out = Math.max(0, Math.hypot(at.x, at.z) - 1) / 0.78;
    at.y += out * (0.2 * Math.abs(at.x / 1.78) ** 2 - 0.13 * Math.max(0, at.z / 1.78));
    at.x *= 0.9;
  }
);
export const RIBBON = turned(
  [
    [1.025, 0],
    [1.025, 1],
  ],
  28
);

const octahedron = () => {
  const cut = new THREE.OctahedronGeometry(1);
  for (const name of ['normal', 'uv']) cut.deleteAttribute(name);
  const round = mergeVertices(cut);
  round.computeVertexNormals();
  return round;
};

export const FLOWER = (() => {
  const petal = octahedron().scale(0.36, 0.1, 0.22).translate(0.46, 0, 0).rotateZ(0.42);
  const parts = Array.from({ length: 7 }, (_, i) => petal.clone().rotateY((i / 7) * Math.PI * 2));
  parts.push(
    ...parts.slice(0, 5).map((part) => part.clone().scale(0.62, 1.1, 0.62).rotateY(0.45).translate(0, 0.1, 0))
  );
  return mergeGeometries(parts);
})();

export const LEAF = octahedron().scale(0.24, 0.04, 0.6).translate(0, 0, 0.5);

export const WEDGE = (() => {
  const slice = new THREE.Shape([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(1, -0.34),
    new THREE.Vector2(1.06, 0),
    new THREE.Vector2(1, 0.34),
  ]);
  return new THREE.ExtrudeGeometry(slice, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2);
})();

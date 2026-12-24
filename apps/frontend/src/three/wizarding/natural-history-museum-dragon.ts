import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { modelled } from '../modelled';
import { AGED, CLAW, IVORY, type Path, Skeleton } from '../stagecraft/natural-history-museum-bones';
import { BULB, lit, type Point } from '../street-kit';
import type { Stage } from '../world-set';
import { headShape, jawShape } from './natural-history-museum-skull';

const NECK: Point = [-3.1, 7.7, -10.9];
const SHOULDERS: Point = [-1.3, 8.7, -15.2];
const HIPS: Point = [3.7, 7.9, -19.8];

const BACK: Path = [
  NECK,
  [-3.2, 8.9, -11.5],
  [-2.9, 9.9, -12.8],
  [-2.1, 9.6, -14.2],
  SHOULDERS,
  [0.2, 8.9, -16.6],
  [2, 8.7, -18.3],
  HIPS,
  [5.6, 6.9, -21.6],
  [7.6, 6.4, -23.6],
  [9.1, 7.4, -25.4],
  [9.2, 9.4, -26.8],
  [8, 11.2, -27.8],
];

const BLADE = new THREE.SphereGeometry(1, 14, 10);
const lerp = THREE.MathUtils.lerp;
const between = (a: Point, b: Point, t: number): Point => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

function ribs(skeleton: Skeleton, count: number) {
  const run = new THREE.Vector3(...HIPS).sub(new THREE.Vector3(...SHOULDERS)).normalize();
  const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), run).normalize();
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const [x, y, z] = between(SHOULDERS, HIPS, t * 0.94);
    const top = y + 0.15 * Math.sin(t * 3);
    const wide = 1.05 + 0.42 * Math.sin(t * Math.PI) - 0.25 * t;
    const deep = 2.5 + 0.55 * Math.sin(t * Math.PI) - 1.05 * t;
    for (const way of [-1, 1]) {
      const at = (out: number, down: number, back: number): Point => [
        x + side.x * out * way + run.x * back,
        top - down,
        z + side.z * out * way + run.z * back,
      ];
      skeleton.curved(
        [
          at(0.16, 0.05, 0),
          at(wide * 0.78, 0.18, 0.08),
          at(wide, deep * 0.42, 0.26),
          at(wide * 0.8, deep * 0.8, 0.5),
          at(wide * 0.24, deep, 0.62),
        ],
        (s) => 0.085 * (1 - s * 0.45)
      );
    }
  }
}

interface Wing {
  shoulder: Point;
  elbow: Point;
  wrist: Point;
  tips: readonly (readonly [knuckle: Point, tip: Point])[];
}

const WINGS: readonly Wing[] = [
  {
    shoulder: [-1.9, 8.8, -14.9],
    elbow: [-4.4, 11.1, -16.4],
    wrist: [-7.7, 13.6, -15.4],
    tips: [
      [
        [-9.4, 11.6, -14.3],
        [-10.2, 8.6, -13.6],
      ],
      [
        [-8.6, 10.6, -15.4],
        [-8.5, 7.3, -15.6],
      ],
      [
        [-7.2, 10.4, -16.2],
        [-6.3, 7.4, -16.8],
      ],
      [
        [-5.9, 10.6, -16.7],
        [-4.2, 8.3, -17.6],
      ],
    ],
  },
  {
    shoulder: [-0.4, 8.8, -15.7],
    elbow: [2.4, 11.6, -18.4],
    wrist: [6.2, 14.2, -17.6],
    tips: [
      [
        [8.6, 12.4, -16.6],
        [10, 9.6, -16],
      ],
      [
        [7.8, 11.4, -17.9],
        [8.7, 8.4, -18.2],
      ],
      [
        [6.5, 11.2, -18.9],
        [6.8, 8.5, -19.8],
      ],
      [
        [5, 11.2, -19.4],
        [4.6, 9.3, -20.6],
      ],
    ],
  },
];

function wing(skeleton: Skeleton, { shoulder, elbow, wrist, tips }: Wing) {
  skeleton.long(shoulder, elbow, 0.2);
  skeleton.long(elbow, wrist, 0.15);
  skeleton.long(between(elbow, wrist, 0.06), between([elbow[0], elbow[1] - 0.24, elbow[2]], wrist, 0.94), 0.08);
  skeleton.spike(wrist, [wrist[0] * 1.02, wrist[1] + 0.95, wrist[2] + 0.5], 0.13, CLAW);
  for (const [knuckle, tip] of tips) {
    skeleton.long(wrist, knuckle, 0.1);
    const bow = between(knuckle, tip, 0.5);
    skeleton.curved([knuckle, [bow[0] * 1.03, bow[1], bow[2]], tip], (s) => 0.075 * (1 - s * 0.85));
  }
}

function membrane({ shoulder, wrist, tips }: Wing) {
  const spots: number[] = [];
  const edge = [...tips.map(([, tip]) => tip), shoulder];
  for (let i = 1; i < edge.length; i++) {
    const [a, b] = [edge[i - 1], edge[i]];
    const slack = between(between(a, b, 0.5), wrist, 0.24);
    spots.push(...wrist, ...a, ...slack, ...wrist, ...slack, ...b);
  }
  return spots;
}

function limbs(skeleton: Skeleton) {
  for (const [x, z] of [
    [-2.5, -15.4],
    [-0.6, -16.6],
  ]) {
    const [elbow, wrist]: Point[] = [
      [x - 0.35, 6.5, z - 0.2],
      [x - 0.5, 5.6, z + 1.1],
    ];
    skeleton.long([x, 8, z], elbow, 0.17);
    skeleton.long(elbow, wrist, 0.12);
    for (const k of [-1, 0, 1])
      skeleton.digit(
        [
          wrist,
          [wrist[0] + k * 0.26, wrist[1] - 0.18, wrist[2] + 0.42],
          [wrist[0] + k * 0.4, wrist[1] - 0.5, wrist[2] + 0.72],
          [wrist[0] + k * 0.42, wrist[1] - 0.95, wrist[2] + 0.72],
        ],
        0.075,
        CLAW
      );
  }
  for (const [x, z] of [
    [2.9, -20.5],
    [4.5, -19.1],
  ]) {
    const [knee, ankle]: Point[] = [
      [x - 1.2, 6.2, z + 1.1],
      [x - 0.3, 4.4, z + 0.4],
    ];
    skeleton.long([x, 7.6, z], knee, 0.24);
    skeleton.long(knee, ankle, 0.17);
    for (const k of [-1, 0, 1])
      skeleton.digit(
        [
          ankle,
          [ankle[0] - 0.5 + k * 0.2, ankle[1] - 0.45, ankle[2] + 0.5 + k * 0.2],
          [ankle[0] - 0.9 + k * 0.32, ankle[1] - 0.8, ankle[2] + 0.8 + k * 0.32],
          [ankle[0] - 1.1 + k * 0.38, ankle[1] - 1.3, ankle[2] + 0.9 + k * 0.38],
        ],
        0.09,
        CLAW
      );
  }
}

const bodyShape = (fine: boolean) =>
  modelled((kit) => {
    const skeleton = new Skeleton(kit, fine, IVORY, AGED);
    const thick = (t: number) => (t < 0.45 ? 0.2 + 0.2 * Math.min(1, t / 0.3) : 0.4 * (1 - (t - 0.45) / 0.55) + 0.05);
    skeleton.spine(BACK, fine ? 66 : 40, thick, (t) => 0.36 + 0.75 * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 2);
    ribs(skeleton, fine ? 11 : 7);
    for (const one of WINGS) wing(skeleton, one);
    limbs(skeleton);
    for (const [x, z, yaw] of [
      [-2.45, -15.35, -0.75],
      [-0.55, -16.65, 2.4],
    ])
      kit.at(x, 8.5, z, yaw, () => {
        kit.shape(BLADE, 'solid', 0xe2cfa0, [0, 0, 0], [0.5, 0.85, 0.12], [0, 0, 0.3]);
        kit.slab('solid', AGED, [0, 0.05, 0.1], [0.07, 1.1, 0.09], [0, 0, 0.3]);
      });
    for (const [x, z] of [
      [3.15, -20.3],
      [4.3, -19.3],
    ])
      kit.shape(BLADE, 'solid', 0xe2cfa0, [x, 7.9, z], [0.34, 0.5, 0.75], [0.3, 0.8, 0]);
    const [x, y, z] = BACK[BACK.length - 1];
    kit.shape(CONE, 'solid', CLAW, [x + 0.1, y - 0.2, z], [0.55, 1.5, 0.12], [0, 0.4, 0.75]);
    kit.shape(CONE, 'solid', CLAW, [x + 0.1, y - 0.2, z], [0.55, -0.6, 0.12], [0, 0.4, 0.75]);
  });

const ROUND = 22;
const { smoothstep } = THREE.MathUtils;
const during = (at: number, from: number, to: number, ease = 1) =>
  smoothstep(at, from, from + ease) * (1 - smoothstep(at, to - ease, to));

const TO_YOU = { yaw: Math.atan2(-NECK[0], -NECK[2]), pitch: 0.42 };

export function dragon({ group, fine, onTick }: Stage) {
  const ivory = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    emissive: 0x2a1c0e,
    side: THREE.DoubleSide,
  });
  const animal = new THREE.Group();
  animal.name = 'dragon';
  group.add(animal);
  const add = (name: string, shape: THREE.BufferGeometry, finish: THREE.Material, holder: THREE.Object3D) => {
    const mesh = new THREE.Mesh(shape, finish);
    mesh.name = name;
    holder.add(mesh);
    return mesh;
  };
  add('dragon-bones', bodyShape(fine), ivory, animal).castShadow = fine;

  const veil = new THREE.BufferGeometry();
  veil.setAttribute('position', new THREE.Float32BufferAttribute(WINGS.flatMap(membrane), 3));
  veil.computeVertexNormals();
  const ghostly = new THREE.MeshBasicMaterial({
    color: 0x8a6cff,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  add('dragon-wings', veil, ghostly, animal);

  const head = add('dragon-skull', headShape(fine), ivory, animal);
  head.position.set(...NECK);
  head.scale.setScalar(1.12);
  const jaw = add('dragon-jaw', jawShape(fine), ivory, head);
  jaw.position.set(0, -0.36, 0.06);
  const eyes = modelled((kit) => {
    for (const side of [-1, 1]) {
      kit.shape(BULB, 'solid', lit(0x8dff5a, 2.6), [side * 0.42, 0.2, 0.74], [0.13, 0.16, 0.13]);
      kit.slab('solid', 0x081005, [side * 0.49, 0.2, 0.8], [0.07, 0.2, 0.07]);
    }
  });
  add('dragon-eyes', eyes, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), head);

  const smoke = new THREE.MeshBasicMaterial({ color: 0xcfc4e6, transparent: true, depthWrite: false });
  const ring = add('smoke-ring', new THREE.TorusGeometry(1, 0.2, 8, 28), smoke, group);
  const from = new THREE.Vector3(NECK[0] + 0.6, NECK[1] - 1.2, NECK[2] + 2.5);
  const way = new THREE.Vector3(-NECK[0], 2.1 - NECK[1], -NECK[2]).normalize();
  ring.lookAt(way.clone().add(ring.position));

  onTick((t, visit = t) => {
    const at = (visit + 3) % ROUND;
    const greeting = during(at, 3, 13, 1.6);
    const puff = during(at, 6.4, 8.8, 0.6);
    const roam = Math.sin(t * 0.36) * 0.72 + Math.sin(t * 0.83) * 0.12;
    animal.position.y = Math.sin(t * 0.5) * 0.12;
    head.rotation.set(
      lerp(0.52 + Math.sin(t * 0.6) * 0.06, TO_YOU.pitch, greeting) - puff * 0.1,
      lerp(0.1 + roam, TO_YOU.yaw + Math.sin(t * 0.9) * 0.05, greeting),
      Math.sin(t * 0.47) * 0.06 + greeting * 0.12 * Math.sin(t * 0.7),
      'YXZ'
    );
    jaw.rotation.x = 0.1 + 0.04 * Math.sin(t * 1.1) + puff * 0.42;
    const age = (at - 6.9) / 5.5;
    ring.visible = age > 0 && age < 1;
    const flown = Math.max(0, Math.min(1, age));
    ring.position.copy(from).addScaledVector(way, flown * 5.2);
    ring.scale.setScalar(0.25 + flown * 0.95);
    smoke.opacity = 0.42 * (1 - flown) * smoothstep(flown, 0, 0.08);
  });
}

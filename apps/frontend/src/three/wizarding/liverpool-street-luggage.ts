import * as THREE from 'three';
import { CONE, DISC, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { modelled } from '../modelled';
import { BULB, lit, type Point, type Shade, type StreetKit, tinted } from '../street-kit';
import { birdCage } from '../wizard-props';
import type { Stage } from '../world-set';

const BRASS = 0xc99542;
const IRON = 0x2a2830;
export const LEATHERS = [0x8a4a2a, 0x6b2430, 0x2f5a4c, 0xa8743c, 0x3d3a66, 0x7a3a5a] as const;

/** A trunk with straps, standing on y with its lock towards z. Draws on `solid` only. */
export function trunk(kit: StreetKit, [x, y, z]: Point, [w, h, d]: Point, hide: Shade, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', hide, [0, 0, 0], [w, h, d], tinted(0xffffff, 0.2));
    kit.box('solid', hide, [0, h * 0.62, 0], [w * 1.03, h * 0.38, d * 1.04]);
    for (const side of [-1, 1]) {
      kit.box('solid', 0x3a2016, [side * w * 0.28, 0, 0], [w * 0.09, h * 1.02, d * 1.08]);
      kit.box('solid', BRASS, [side * w * 0.28, h * 0.42, d * 0.54], [w * 0.12, h * 0.12, 0.02]);
      for (const up of [0, 0.86])
        kit.box('solid', BRASS, [side * w * 0.485, up * h, d * 0.47], [w * 0.09, h * 0.14, d * 0.16]);
    }
    kit.box('solid', BRASS, [0, h * 0.5, d * 0.5], [w * 0.12, h * 0.2, 0.05]);
  });
}

function hatBox(kit: StreetKit, [x, y, z]: Point, size: number, colour: Shade) {
  kit.post('solid', colour, [x, y, z], size * 0.5, size * 0.55);
  kit.post('solid', tinted(0xf2dcae, 0.9), [x, y + size * 0.42, z], size * 0.54, size * 0.18);
  kit.shape(DISC, 'solid', 0xf2dcae, [x, y + size * 0.601, z], [size * 0.54, size * 0.54, 1], [-Math.PI / 2, 0, 0]);
}

function trolley(kit: StreetKit) {
  kit.box('solid', BRASS, [0, 0.28, 0], [1.5, 0.07, 0.86]);
  for (const [dx, dz] of [
    [-0.6, 0.4],
    [0.6, 0.4],
    [-0.6, -0.4],
    [0.6, -0.4],
  ])
    kit.shape(RING, 'solid', IRON, [dx, 0.15, dz], [0.14, 0.14, 0.7]);
  for (const side of [-1, 1]) kit.rod('solid', BRASS, [side * 0.72, 0.3, -0.42], [side * 0.72, 1.5, -0.56], 0.03);
  kit.rod('solid', BRASS, [-0.72, 1.5, -0.56], [0.72, 1.5, -0.56], 0.03);
}

const TOWERS: readonly (readonly (readonly [w: number, h: number, d: number, lean: number])[])[] = [
  [
    [1.34, 0.62, 0.8, 0.04],
    [1.16, 0.5, 0.72, -0.12],
    [1.02, 0.56, 0.66, 0.16],
    [0.86, 0.4, 0.6, -0.05],
    [0.96, 0.46, 0.56, 0.22],
  ],
  [
    [1.3, 0.54, 0.8, -0.06],
    [1.08, 0.66, 0.7, 0.1],
    [0.9, 0.42, 0.62, -0.18],
  ],
];

export function trolleys({ kit, fine }: Stage) {
  for (const side of [-1, 1])
    kit.light({ colour: 0xffc27c, intensity: 1.6, reach: 9, size: 0.8, key: true }, [side * 2.6, 4.6, -16.8]);
  for (const [i, [x, z, yaw]] of (
    [
      [-4.1, -19.4, 0.25],
      [4.1, -19.5, -0.3],
    ] as const
  ).entries()) {
    kit.at(x, 0.06, z, yaw, () => {
      trolley(kit);
      let y = 0.35;
      TOWERS[i].forEach(([w, h, d, lean], k) => {
        trunk(kit, [Math.sin(k * 2.2) * 0.08, y, 0], [w, h, d], LEATHERS[(k * 2 + i) % LEATHERS.length], lean);
        y += h * 1.0;
      });
      if (i) hatBox(kit, [0.24, y, 0.02], 0.62, 0x6b2430);
      birdCage(kit, [i ? -0.22 : 0.02, y, 0.05], i ? 0.8 : 0.95, i ? 0xd8c4a0 : 0xf4ecdc);
      if (fine && i) birdCage(kit, [-1.25, -0.02, 0.2], 0.85, 0x8a6a4a);
      if (fine && !i) trunk(kit, [1.35, 0, 0.2], [0.8, 0.5, 0.5], LEATHERS[4], -0.4);
    });
  }
}

export function broomRack({ kit, fine }: Stage, sign: UvRect) {
  kit.at(6.6, 0.06, -19.3, -0.35, () => {
    const count = fine ? 7 : 4;
    for (const side of [-1, 1]) kit.rod('solid', 0x5a3822, [side * 1.05, 0, 0], [side * 1.05, 2.3, 0], 0.05);
    kit.rod('solid', 0x5a3822, [-1.05, 1.15, 0], [1.05, 1.15, 0], 0.04);
    for (let i = 0; i < count; i++) {
      const x = -0.84 + (i / (count - 1)) * 1.68;
      const lean = Math.sin(i * 2.6) * 0.06;
      kit.rod('solid', [0x9a6c42, 0x74492c][i % 2], [x, 0.5, 0.14], [x + lean, 2.02, 0.02], 0.024);
      kit.shape(CONE, 'solid', 0xb98a4a, [x, 0.02, 0.15], [0.13, 0.62, 0.13]);
      kit.shape(RING, 'solid', 0x6b2430, [x, 0.46, 0.15], [0.05, 0.05, 0.4], [Math.PI / 2, 0, 0]);
    }
    kit.slab('trim', BRASS, [0, 2.62, -0.02], [2.32, 0.68, 0.06]);
    kit.pane(sign, 0, 2.32, 0.03, 2.2, 0.6);
  });
}

const trunkBody = () =>
  modelled((kit) => {
    kit.box('solid', 0x8a4a2a, [0, 0, 0], [1.1, 0.42, 0.64], 0x1a0c08);
    for (const side of [-1, 1]) {
      kit.box('solid', 0x4a2818, [side * 0.33, 0, 0], [0.1, 0.42, 0.68]);
      kit.box('solid', BRASS, [side * 0.52, 0, 0.28], [0.1, 0.12, 0.12]);
      kit.shape(RING, 'solid', BRASS, [side * 0.57, 0.26, 0], [0.09, 0.07, 0.4], [0, Math.PI / 2, 0]);
    }
    kit.slab('solid', 0xf2dcae, [0.14, 0.2, 0.335], [0.3, 0.17, 0.01], [0, 0, 0.12]);
    kit.slab('solid', 0xa3222c, [0.14, 0.2, 0.342], [0.22, 0.03, 0.006], [0, 0, 0.12]);
  });

const trunkLid = () =>
  modelled((kit) => {
    kit.box('solid', 0x9a5632, [0, 0, 0.32], [1.13, 0.2, 0.67], 0xa8623a);
    kit.slab('solid', 0x1a0c08, [0, -0.005, 0.32], [1.1, 0.012, 0.64]);
    for (const side of [-1, 1]) kit.box('solid', 0x4a2818, [side * 0.33, 0.005, 0.32], [0.1, 0.21, 0.71]);
    kit.box('solid', BRASS, [0, -0.08, 0.655], [0.15, 0.16, 0.03]);
  });

const trunkEyes = () =>
  modelled((kit) => {
    for (const side of [-1, 1]) {
      kit.shape(BULB, 'solid', lit(0xffe9a8, 1.7), [side * 0.16, 0, 0], [0.09, 0.1, 0.05]);
      kit.shape(BULB, 'solid', 0x1a0c08, [side * 0.16, 0, 0.04], [0.035, 0.05, 0.025]);
    }
  });

const trunkLeg = () =>
  modelled((kit) => {
    kit.rod('solid', 0xb98a4a, [0, 0, 0], [0, -0.26, 0], 0.045);
    kit.ball('solid', 0x4a2818, [0, -0.29, 0.05], [0.075, 0.055, 0.13]);
  });

const LAP = 26;
const REACH = 1.75;
const { smoothstep } = THREE.MathUtils;

export function runaway({ group, fine, onTick }: Stage) {
  const hide = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x3a1e10 });
  const holder = new THREE.Group();
  holder.name = 'runaway-trunk';
  group.add(holder);
  const body = new THREE.Mesh(trunkBody(), hide);
  const lid = new THREE.Mesh(trunkLid(), hide);
  lid.position.set(0, 0.42, -0.32);
  const eyes = new THREE.Mesh(trunkEyes(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  eyes.position.set(0, 0.46, 0.2);
  const legs = new THREE.InstancedMesh(trunkLeg(), hide, 4);
  legs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  legs.frustumCulled = false;
  body.add(lid, eyes);
  holder.add(body, legs);
  body.castShadow = fine;
  const step = new THREE.Matrix4();
  onTick((t) => {
    const at = (t + 6.2) % LAP;
    const back = at > LAP / 2;
    const leg = back ? at - LAP / 2 : at;
    const across = smoothstep(leg, 0.8, 4.6) * 0.46 + smoothstep(leg, 7.4, 11.6) * 0.54;
    const going = leg > 0.9 && (leg < 4.5 || leg > 7.5) && leg < 11.5;
    const peep = smoothstep(leg, 4.9, 5.4) * (1 - smoothstep(leg, 6.9, 7.2));
    const x = (across * 2 - 1) * REACH * (back ? 1 : -1);
    const heading = back ? Math.PI / 2 : -Math.PI / 2;
    const turned = heading * (1 - peep) * (going ? 0.6 : 0.4);
    const run = going ? t * 15 : 0;
    holder.position.set(x, 0.38, -9.35);
    holder.rotation.y = turned;
    body.position.y = going ? Math.abs(Math.sin(run)) * 0.05 : Math.sin(t * 3) * 0.008;
    body.rotation.set(0, 0, going ? Math.sin(run) * 0.09 : 0);
    lid.rotation.x = -0.03 - peep * (0.62 + Math.sin(t * 5) * 0.05) - (going ? Math.abs(Math.cos(run)) * 0.1 : 0);
    eyes.visible = peep > 0.3;
    eyes.position.x = Math.sin(t * 2.6) * 0.09;
    for (let i = 0; i < 4; i++) {
      const [sx, sz] = [i % 2 ? 0.36 : -0.36, i < 2 ? 0.18 : -0.18];
      const swing = going ? Math.sin(run + (i % 2) * Math.PI + (i > 1 ? 1.2 : 0)) * 0.75 : 0;
      legs.setMatrixAt(i, step.makeRotationX(swing).setPosition(sx, 0.02, sz));
    }
    legs.instanceMatrix.needsUpdate = true;
  });
}

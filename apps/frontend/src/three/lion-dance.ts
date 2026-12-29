import * as THREE from 'three';
import { DANCE_LENGTH } from '../core/lion-drums';
import type { Vec } from './figure-maths';
import { hill, mix, Sculpt, smooth, type Tone } from './figure-sculpt';
import { footwear } from './figure-shoes';
import { tuft } from './figure-tufts';
import { underRoof } from './ground-cover';
import { lionCape, RUMP } from './lion-cape';
import { lionCloth, lionFace } from './lion-cloth';
import { HINGE, lionJaw, lionMask } from './lion-mask';
import { markRestless } from './mesh-flags';
import type { QualityTier } from './post-processing';
import { WARDROBES } from './street-cast';
import { Mannequin } from './street-mannequin';
import { Onlookers, type Place } from './street-onlookers';
import { type Prop, Puppets } from './street-puppets';
import { castAs, type Stance, strike } from './street-stance';

const TAU = Math.PI * 2;
const LION: Vec = [-0.31, 0.084, -7.53];
const REAR: Vec = [1.2, 0, -1.42];
const REAR_YAW = Math.atan2(0.12 - REAR[0], -0.22 - REAR[2]);
const END: Vec = [-Math.sin(REAR_YAW) * RUMP, 0, -0.17 - Math.cos(REAR_YAW) * RUMP];
const FLANK: Vec = [Math.cos(REAR_YAW), 0, -Math.sin(REAR_YAW)];

const GOLD: Tone = [0.62, 0.38, 0.07];

const SLIPPER = footwear('lion-slipper', (sculpt, near) => {
  for (let i = 0; i < (near ? 12 : 5); i++) {
    const angle = (i / (near ? 12 : 5)) * TAU;
    tuft(sculpt, near, {
      root: [Math.sin(angle) * 0.045, 0.045, Math.cos(angle) * 0.05],
      reach: [Math.sin(angle) * 0.04, -0.07, Math.cos(angle) * 0.045],
      wide: near ? 0.018 : 0.04,
      tone: i % 2 ? [0.75, 0.68, 0.5] : GOLD,
    });
  }
});

const TAIL: Prop = {
  name: 'lion-tail',
  model: (grain) => {
    const near = grain === 'near';
    const bones = [
      [-0.05, 0.05, 0.05],
      [0.04, -0.06, 0.046],
      [0.15, -0.14, 0.04],
      [0.27, -0.16, 0.034],
      [0.37, -0.11, 0.026],
      [0.4, -0.08, 0],
    ];
    const sculpt = new Sculpt().tube(
      bones.map(([y, z, r], i) => ({ at: [0, y, z] as const, rx: r, ry: r, tone: i % 2 ? GOLD : [0.36, 0.012, 0.02] })),
      near ? 9 : 5
    );
    for (let i = 0; i < (near ? 18 : 7); i++) {
      const angle = i * 2.4;
      const [side, ahead] = [Math.sin(angle), Math.cos(angle)];
      const low = i / (near ? 17 : 6);
      tuft(sculpt, near, {
        root: [side * 0.012, 0.38 - 0.1 * low, -0.1 - 0.05 * low + ahead * 0.012],
        reach: [side * (0.07 + 0.06 * low), 0.13 - 0.08 * low, ahead * (0.07 + 0.06 * low) + 0.03],
        wide: near ? 0.034 : 0.05,
        tone: i % 3 ? [0.75, 0.68, 0.5] : GOLD,
        droop: 0.05,
      });
    }
    return sculpt.finish();
  },
};

const DRUM: Prop = {
  name: 'lion-drum',
  model: (grain) => {
    const near = grain === 'near';
    const columns = near ? 28 : 12;
    const [red, hide, wood]: Tone[] = [
      [0.3, 0.014, 0.018],
      [0.58, 0.5, 0.36],
      [0.09, 0.03, 0.016],
    ];
    const rings: readonly (readonly [y: number, r: number, tone: Tone])[] = [
      [0.36, 0, hide],
      [0.36, 0.27, hide],
      [0.38, 0.285, hide],
      [0.42, 0.3, hide],
      [0.421, 0.302, red],
      [0.62, 0.345, red],
      [0.82, 0.302, red],
      [0.821, 0.3, hide],
      [0.86, 0.287, hide],
      [0.88, 0.272, hide],
      [0.875, 0, [0.66, 0.58, 0.44]],
    ];
    const sculpt = new Sculpt().sheet(rings.length, columns, (r, c) => {
      const [y, wide, tone] = rings[r];
      const angle = (c / columns) * TAU;
      return { x: Math.sin(angle) * wide, y, z: Math.cos(angle) * wide, tone };
    });
    const studs = near ? 30 : 10;
    for (let i = 0; i < studs; i++) {
      const angle = (i / studs) * TAU;
      for (const y of near ? [0.437, 0.805] : [0.805]) {
        sculpt.ball(Math.sin(angle) * 0.304, y, Math.cos(angle) * 0.304, 0.012, 0.012, 0.012, 5, 3, GOLD);
      }
    }
    for (const [sx, sz] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      sculpt.bar([sx * 0.27, 0, sz * 0.27], [sx * 0.24, 0.66, sz * 0.24], 0.022, 0.018, near ? 7 : 4, wood);
    }
    for (const side of [1, -1]) {
      sculpt.bar([side * 0.265, 0.2, -0.265], [side * 0.265, 0.2, 0.265], 0.015, 0.015, 5, wood);
      sculpt.bar([-0.265, 0.24, side * 0.265], [0.265, 0.24, side * 0.265], 0.015, 0.015, 5, wood);
    }
    return sculpt.finish();
  },
};

const CYMBAL: Prop = {
  name: 'lion-cymbal',
  model: (grain) => {
    const columns = grain === 'near' ? 24 : 10;
    const rings = [
      [0, -0.05, 0.9],
      [0.035, -0.045, 1],
      [0.055, -0.012, 0.7],
      [0.1, -0.006, 1.05],
      [0.17, 0.002, 0.92],
      [0.176, 0.004, 1.2],
      [0.17, 0.006, 0.8],
      [0.055, 0, 0.6],
      [0, -0.03, 0.4],
    ];
    return new Sculpt()
      .sheet(rings.length, columns, (r, c) => {
        const [wide, z, light] = rings[r];
        const angle = (c / columns) * TAU;
        const shine = light * (0.9 + 0.14 * Math.sin(angle * 2 + r));
        return {
          x: Math.sin(angle) * wide,
          y: Math.cos(angle) * wide,
          z,
          tone: [0.66 * shine, 0.46 * shine, 0.18 * shine],
        };
      })
      .ball(0, 0, -0.06, 0.02, 0.02, 0.02, 6, 4, [0.4, 0.02, 0.02])
      .finish();
  },
};

const dancer = (skin: number) =>
  castAs('man', { cut: 'fringes', coat: 0xc9b98f, legs: 0xa31f18, trim: 0xc98a22, skin, hair: 0x15100e });

const player = (skin: number, sex: 'man' | 'woman') =>
  castAs(sex, {
    cut: 'tee',
    coat: 0x8f1a1c,
    trim: 0xc98a22,
    legs: 0x1a1a20,
    shoes: 0xc9c4b8,
    skin,
    hair: 0x14100f,
    hairstyle: sex === 'man' ? 'crop' : 'tail',
  });

const BAND = [
  { x: -2.75, z: -8.7, yaw: 0.38 },
  { x: -3.75, z: -8.55, yaw: 0.62 },
] as const;

const AUDIENCE = (
  [
    { x: 2.75, z: -8.35, manner: 'film' },
    { x: 3.4, z: -8.0, manner: 'clap' },
    { x: 3.05, z: -8.95, child: true, manner: 'clap' },
    { x: 4.05, z: -8.45, manner: 'fold' },
    { x: -4.75, z: -8.3, manner: 'clap' },
  ] satisfies Omit<Place, 'facing'>[]
).map((spot): Place => ({ ...spot, facing: { x: LION[0], z: LION[2] } }));

/** `beat` has to count quarter seconds: the strikes in `core/lion-drums` fall on them. */
const lifted = (beat: number, hand: number) => {
  const since = (((beat + hand) / 2) % 1) * 2;
  return since < 1 ? 0.06 * Math.sin(since * Math.PI) : 0.3 * Math.sin((since - 1) * Math.PI) ** 0.8;
};

export function* lionDance(group: THREE.Group, quality: QualityTier = 'high') {
  const grain = quality === 'high' ? 'near' : 'far';
  const lion = new THREE.Group();
  lion.position.set(...LION);
  group.add(lion);
  const head = new THREE.Group();
  head.name = 'festival-lion';
  const jaw = new THREE.Group();
  jaw.name = 'lion-jaw';
  jaw.position.set(...HINGE);
  const lacquer = new THREE.MeshStandardMaterial({ map: lionFace(), vertexColors: true, roughness: 0.5 });
  const silk = new THREE.MeshStandardMaterial({
    map: lionCloth(),
    alphaTest: 0.5,
    vertexColors: true,
    roughness: 0.58,
    side: THREE.DoubleSide,
  });
  const cape = lionCape(grain);
  yield;
  const parts = [
    { parent: head, mesh: new THREE.Mesh(lionMask(), lacquer) },
    { parent: jaw, mesh: new THREE.Mesh(lionJaw(), lacquer) },
    { parent: lion, mesh: new THREE.Mesh(cape.geometry, silk) },
  ];
  for (const { parent, mesh } of parts) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    underRoof(mesh.material).userData.surface = 'none';
    markRestless(mesh);
    parent.add(mesh);
  }
  parts[2].mesh.name = 'lion-cape';
  head.add(jaw);
  lion.add(head);
  yield;

  const puppets = new Puppets();
  const [front, rear] = [dancer(0xc79a72), dancer(0xb98a63)].map((outfit) => new Mannequin(puppets, outfit));
  const slippers = Array.from({ length: 4 }, () => puppets.piece(SLIPPER, 0xa3271c));
  const [drummer, cymbalist] = [player(0xcda27c, 'man'), player(0xd3aa86, 'woman')].map(
    (outfit) => new Mannequin(puppets, outfit)
  );
  const tail = puppets.piece(TAIL, 0xffffff);
  const drum = puppets.piece(DRUM, 0xffffff, 'gloss');
  const sticks = [0, 1].map(() => puppets.piece('limb', 0x9a6a3c));
  const cymbals = [0, 1].map(() => puppets.piece(CYMBAL, 0xffffff, 'gloss'));
  const audience = new Onlookers(puppets, quality === 'high' ? AUDIENCE : AUDIENCE.slice(0, 2), {
    seed: 44,
    wardrobe: WARDROBES.soho,
  });
  yield* puppets.raiseInTurns(group, grain, { mixed: true, names: { [SLIPPER.name]: 'lion-shoes' } });

  const [seam, ear, left] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

  function step(figure: Mannequin, first: number, feet: readonly Vec[], stance: Stance) {
    strike(figure, {
      ...stance,
      feet: [
        { at: feet[0], out: 0.3 },
        { at: feet[1], out: 0.3 },
      ],
    });
    for (const [i, at] of feet.entries()) puppets.put(slippers[first + i], ...at, 1, 0, (i ? -1 : 1) * 0.3);
  }

  function beatTheDrum(seconds: number) {
    const beat = seconds * 4;
    const { x, z, yaw } = BAND[0];
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const bob = Math.cos(seconds * TAU);
    drummer.stand(x, LION[1], z, yaw);
    const grip = (i: number): Vec => [(i ? -1 : 1) * 0.17, 1.03 + lifted(beat, i) * 0.6, 0.31];
    const palms = strike(drummer, {
      hips: [0.02 * Math.sin(seconds * Math.PI), -0.05 + 0.008 * bob, -0.02],
      chest: [0.13 + 0.03 * bob, 0.05 * Math.sin(seconds * TAU), 0],
      head: [0.06 + 0.07 * bob, 0.35 * smooth(-0.2, 0.4, Math.sin(seconds * 0.7)), 0],
      feet: [
        { at: [0.19, 0.08, 0.08], out: 0.25 },
        { at: [-0.19, 0.08, -0.1], out: 0.3 },
      ],
      hands: [
        { at: grip(0), still: true, curl: 1.5, pole: [0.9, -0.5, -0.5] },
        { at: grip(1), still: true, curl: 1.5, pole: [-0.9, -0.5, -0.5] },
      ],
    });
    for (const [i, [px, py, pz]] of palms.entries()) {
      const tip: Vec = [(i ? -1 : 1) * 0.07, 0.9 + lifted(beat, i), 0.62];
      const back: Vec = [mix(px, tip[0], -0.35), mix(py, tip[1], -0.35), mix(pz, tip[2], -0.35)];
      puppets.rod(sticks[i], back, tip, 0.012);
    }
    drummer.darken(0, 0, 0.4, 0.36);
    puppets.frame(x + sin * 0.72, LION[1], z + cos * 0.72, yaw);
    puppets.put(drum, 0, 0, 0);
    puppets.block(0.34, 0.9);
  }

  function clashTheCymbals(seconds: number) {
    const { x, z, yaw } = BAND[1];
    const since = (seconds * 2) % 1;
    const apart = 0.03 + 0.2 * Math.sin(Math.min(1, since * 1.15) * Math.PI) ** 0.7;
    const bob = Math.cos(seconds * TAU);
    const hold = (side: number) => ({
      at: [side * (apart + 0.06), 1.17 + 0.05 * (0.2 - apart), 0.25] as Vec,
      curl: 1.3,
      pole: [side, -0.45, -0.3] as Vec,
    });
    cymbalist.stand(x, LION[1], z, yaw);
    const palms = strike(cymbalist, {
      hips: [0.025 * Math.sin(seconds * Math.PI), -0.02 + 0.01 * bob, 0],
      chest: [0.03, 0.06 * Math.sin(seconds * Math.PI), 0],
      head: [0.03 * bob, 0.3, 0.06 * Math.sin(seconds * Math.PI)],
      hands: [hold(1), hold(-1)],
    });
    for (const [i, [, y, pz]] of palms.entries()) {
      const side = i ? -1 : 1;
      puppets.put(
        cymbals[i],
        side * (apart * 0.5 + 0.012),
        y + 0.03,
        pz + 0.05,
        1,
        0,
        -side * (Math.PI / 2 + 0.35 * apart)
      );
    }
    cymbalist.darken(0, 0, 0.36, 0.36);
  }

  return (seconds: number) => {
    const time = seconds % DANCE_LENGTH;
    const t = time % 8;
    const sign = time < 8 ? 1 : -1;
    const pulse = Math.sin(t * 4 * Math.PI);
    const dip = (center: number, width: number) => 1 - THREE.MathUtils.smoothstep(Math.abs(t - center), 0, width);
    const bow = dip(2, 0.71) + dip(6, 0.59);
    // Compress before take-off, then follow a ballistic arc to the gong.
    const crouch = dip(3.38, 0.33) + dip(4.16, 0.28);
    const phase = THREE.MathUtils.clamp((t - 3.44) / 0.56, 0, 1);
    const jump = 1.55 * phase * (1 - phase);
    const sway = sign * Math.sin((t * Math.PI) / 4);
    const y = 1.87 + 0.061 * pulse - 0.579 * bow - 0.289 * crouch + jump;
    head.position.set(0.244 * sway, y, 0.23 * bow);
    head.rotation.set(0.36 * bow - 0.11 * pulse, -0.035 + 0.535 * sway, 0.19 * sway + 0.065 * Math.sin(t * TAU));
    jaw.rotation.x = 0.153 + 0.153 * Math.cos(t * 4 * Math.PI) + jump * 0.58;

    const lift = (side: number) => 0.08 + jump + 0.12 * Math.max(0, side * pulse) * (1 - bow);
    const { scale } = front.outfit;
    const yaw = -0.45 + 0.25 * sway;
    front.stand(LION[0] + 0.03 + 0.244 * sway * 0.6, LION[1], LION[2] - 0.13, yaw);
    const lean = 0.12 + 0.62 * bow + 0.2 * crouch;
    const neck = y / scale - 0.3;
    const hips = Math.min(neck - 0.62 * Math.cos(lean), front.rig.hipHeight - 0.02 + jump);
    const hold = (side: number): Vec => [side * 0.3, y / scale - 0.1 + 0.06 * side * sway, 0.22 + 0.24 * bow];
    step(
      front,
      0,
      [
        [0.26, lift(1), 0.1],
        [-0.26, lift(-1), -0.08],
      ],
      {
        hips: [0.05 * sway, hips - front.rig.hipHeight, -0.06 - 0.15 * bow],
        pelvis: [lean * 0.5, 0, 0],
        chest: [lean, 0.2 * sway, 0],
        head: [0.1, 0.2 * sway, 0],
        hands: [
          { at: hold(1), still: true, curl: 1.4, pole: [0.3, -1, -0.1] },
          { at: hold(-1), still: true, curl: 1.4, pole: [-0.3, -1, -0.1] },
        ],
      }
    );
    front.darken(0, 0, 0.55, 0.45, jump);

    const back = 1.0 + jump - 0.13 * bow - 0.26 * crouch;
    rear.stand(LION[0] + REAR[0], LION[1], LION[2] + REAR[2], REAR_YAW);
    step(
      rear,
      2,
      [
        [0.24, lift(1), -0.12],
        [-0.24, lift(-1), 0.12],
      ],
      {
        hips: [0.04 * pulse, back - 0.14 - rear.rig.hipHeight, -0.12],
        pelvis: [0.75, 0, 0.05 * pulse],
        chest: [1.4, 0, 0.04 * pulse],
        head: [1.75, 0, 0],
        hands: [
          { at: [0.13, back - 0.2, 0.86], still: true, curl: 1.4, pole: [-0.4, -1, 0] },
          { at: [-0.13, back - 0.2, 0.86], still: true, curl: 1.4, pole: [0.4, -1, 0] },
        ],
      }
    );
    rear.darken(0, 0.1, 0.5, 0.55, jump);
    puppets.frame(LION[0] + REAR[0] / 2, LION[1], LION[2] + REAR[2] / 2, 0);
    puppets.block(0.5, 1.7);

    head.updateMatrix();
    seam.set(0, 0.2, -0.2).applyMatrix4(head.matrix);
    ear.set(1, 0, 0).transformDirection(head.matrix);
    const spine = (k: number): Vec => {
      const down = smooth(0, 0.42, k);
      const ripple = 0.02 * Math.sin(t * 4 * Math.PI - 6 * k) * down;
      return [
        mix(seam.x, END[0], k) + 0.115 * hill(k, 0.35, 0.2) * sway,
        mix(seam.y, back + 0.27, down) - 0.13 * smooth(0.72, 1, k) + ripple,
        mix(seam.z, END[2], k),
      ];
    };
    cape.hang((k) => {
      left
        .set(...FLANK)
        .lerp(ear, 1 - smooth(0, 0.35, k))
        .normalize();
      return { at: spine(k), left: [left.x, left.y, left.z] };
    }, t);
    puppets.frame(...LION, 0);
    puppets.put(tail, ...spine(0.92), 1, 0.12 * pulse, REAR_YAW, 0.35 * sway);
    beatTheDrum(seconds);
    clashTheCymbals(seconds);
    audience.pose(seconds, LION[1]);
    puppets.commit();
  };
}

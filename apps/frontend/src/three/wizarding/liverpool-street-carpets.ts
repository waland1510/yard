import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { CONE } from '../front-shapes';
import type { Profile } from '../lathe';
import { modelled } from '../modelled';
import type { StillLook, StillPose } from '../still-figure';
import type { Ctx } from '../street-atlas';
import type { Point, StreetKit } from '../street-kit';
import { solidly } from '../throng';
import { glazed, spun } from '../wizard-lathe';
import { LEATHERS, trunk } from '../wizard-luggage';
import { birdCage } from '../wizard-props';
import type { Stage } from '../world-set';
import { statuette } from './st-pauls-astronomers';

const LONG = 7.6;
const WIDE = 4.4;
const BRASS = 0xd9a24e;

interface Dyes {
  border: string;
  frame: string;
  field: string;
  star: string;
}
const DYES: readonly [Dyes, Dyes] = [
  { border: '#8e1f34', frame: '#1f2f5e', field: '#a32a3c', star: '#1f6a68' },
  { border: '#1d4f63', frame: '#7a2430', field: '#22417c', star: '#a32a3c' },
];

const weave = (dyes: Dyes) => (ctx: Ctx) => {
  const [w, h] = [512, 896];
  const fringe = 26;
  ctx.scale(2, 2);
  for (let i = 0; i < 48; i++) {
    const x = 2 + i * 5.4;
    ctx.strokeStyle = ['#c9a56a', '#b88f55', '#d6b880'][i % 3];
    ctx.lineWidth = 1.5;
    for (const [out, long] of [
      [-1.3, 0.86],
      [0.1, 1],
      [1.4, 0.9],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x, fringe + 3);
      ctx.lineTo(x, fringe * 0.7);
      ctx.quadraticCurveTo(x + out, fringe * 0.5, x + out * 1.5 + Math.sin(i * 1.7) * 1.4, fringe * (1 - long) + 1);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(x - 1.7, fringe * 0.62, 3.4, 3);
  }
  const field = (inset: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.fillRect(inset, fringe + inset, w - inset * 2, h - (fringe + inset) * 2);
  };
  field(0, '#4a1224');
  field(12, '#e8b65a');
  field(20, dyes.border);
  field(82, '#e8b65a');
  field(90, dyes.frame);
  field(116, dyes.field);
  const diamond = (x: number, y: number, rx: number, ry: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x, y - ry);
    ctx.lineTo(x + rx, y);
    ctx.lineTo(x, y + ry);
    ctx.lineTo(x - rx, y);
    ctx.fill();
  };
  const border = 51;
  for (let i = 0; i < 9; i++) {
    const x = border + (i / 8) * (w - border * 2);
    for (const y of [fringe + border, h - fringe - border]) {
      diamond(x, y, 24, 26, '#f0cf86');
      diamond(x, y, 13, 14, dyes.star);
    }
  }
  for (let i = 1; i < 14; i++) {
    const y = fringe + border + (i / 14) * (h - (fringe + border) * 2);
    for (const x of [border, w - border]) {
      diamond(x, y, 24, 26, '#f0cf86');
      diamond(x, y, 13, 14, dyes.star);
    }
  }
  const middle = w / 2;
  for (const y of [h * 0.27, h * 0.5, h * 0.73]) {
    diamond(middle, y, 128, 96, '#e8b65a');
    diamond(middle, y, 112, 82, dyes.frame);
    diamond(middle, y, 78, 56, '#f0cf86');
    diamond(middle, y, 54, 38, dyes.border);
    for (let k = 0; k < 8; k++) {
      ctx.save();
      ctx.translate(middle, y);
      ctx.rotate((k * Math.PI) / 4);
      diamond(0, -20, 6, 13, '#fff0c8');
      ctx.restore();
    }
  }
  for (const y of [h * 0.385, h * 0.615])
    for (const side of [-1, 1]) {
      diamond(middle + side * 78, y, 30, 30, dyes.star);
      diamond(middle + side * 78, y, 14, 14, '#fff0c8');
    }
  for (let y = fringe; y < h / 2; y += 2) {
    ctx.fillStyle = `rgba(${y % 14 < 4 ? '20, 6, 10' : '255, 226, 180'}, ${0.05 + 0.05 * Math.sin(y * 1.9)})`;
    ctx.fillRect(0, y, w / 2, 1);
  }
};

const { sin, cos, PI } = Math;
const swell = (z: number, t: number) => {
  const end = Math.abs(z / (LONG / 2)) ** 2.6;
  return sin(z * 1.35 + t * 5.2) * (0.05 + 0.34 * end) + (z > 0 ? 0.34 : 0.1) * end;
};

const witch = (coat: number, hat: number, hair: number, skin = 0xd9a681): StillLook => ({
  skin,
  hair,
  hairstyle: 'long',
  hat: { kind: 'wizard', colour: hat },
  cut: 'coat',
  coat,
  legs: 0x2a2430,
  shoes: 0x1a1518,
  shirt: 0xe8dcc0,
  scarf: 0xb8862e,
});

const PERCHED: StillPose = {
  hips: 0.12,
  lean: 0.1,
  feet: [
    [0.13, -0.46, 0.42],
    [-0.12, -0.4, 0.46],
  ],
  hands: [
    [0.34, 0.12, 0.12],
    [-0.34, 0.12, 0.12],
  ],
};
const WAVING: StillPose = {
  ...PERCHED,
  lean: 0.24,
  hands: [
    [0.42, 1.12, 0.34],
    [-0.34, 0.12, 0.12],
  ],
};
const DRIVING: StillPose = {
  ...PERCHED,
  lean: 0.16,
  feet: [
    [0.2, 0.06, 0.52],
    [-0.2, 0.06, 0.52],
  ],
  hands: [
    [0.2, 0.42, 0.5],
    [-0.2, 0.42, 0.5],
  ],
};

/** A passenger for the plain tier, sitting on the edge and looking out along z. */
function poppet(kit: StreetKit, coat: number, [x, y, z]: Point, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    kit.shape(CONE, 'solid', coat, [0, 0, 0], [0.34, 0.95, 0.3]);
    kit.box('solid', coat, [0, 0.04, 0.24], [0.4, 0.16, 0.44]);
    kit.box('solid', 0x2a2430, [0, -0.42, 0.42], [0.3, 0.5, 0.12]);
    kit.bud('solid', 0xd9a681, [0, 0.9, 0.02], 0.13, 0);
    kit.shape(CONE, 'solid', coat, [0, 0.96, 0], [0.27, 0.05, 0.27]);
    kit.shape(CONE, 'solid', coat, [0, 0.98, 0], [0.13, 0.4, 0.13], [-0.25, 0, 0]);
  });
}

const POLE: Profile = [
  [0, -0.01],
  [0.1, -0.01],
  [0.045, 0.09],
  [0.022, 0.74],
  [0.14, 0.83],
  [0, 0.86],
];
const HOOD: Profile = [
  [0, 0],
  [0.175, 0],
  [0.06, 0.12],
  [0, 0.21],
];
const GLASS: Profile = [
  [0, 0],
  [0.1, 0.005],
  [0.125, 0.14],
  [0.1, 0.32],
  [0, 0.33],
];

function lanternPost(kit: StreetKit, [x, y, z]: Point, tall: number, sides: number) {
  const [pole, hood] = [spun(POLE, sides), spun(HOOD, sides)];
  kit.shape(pole, 'solid', BRASS, [x, y, z], [1, (tall - 0.36) / 0.86, 1]);
  kit.shape(hood, 'solid', BRASS, [x, y + tall - 0.03, z], [1, 1, 1]);
  for (const spent of [pole, hood]) spent.dispose();
  for (let k = 0; k < 3; k++) {
    const [dx, dz] = [Math.sin(k * 2.094) * 0.125, Math.cos(k * 2.094) * 0.125];
    kit.rod('solid', BRASS, [x + dx, y + tall - 0.38, z + dz], [x + dx, y + tall - 0.02, z + dz], 0.011);
  }
}

const LAMPS: readonly Point[] = [
  [-1.7, 1.2, 3],
  [1.7, 1.2, 3],
  [-1.7, 1.2, -3],
  [1.7, 1.2, -3],
];

const load = (fine: boolean, coach: 0 | 1, docked: boolean) =>
  modelled((kit) => {
    for (const [x, y, z] of LAMPS) lanternPost(kit, [x, 0, z], y + 0.2, fine ? 6 : 4);
    const [front, rear] = coach
      ? [witch(0x23563f, 0x1c3a2c, 0x2a2020, 0x8a5a3c), witch(0x7a2430, 0x5a1a24, 0xc8703a)]
      : [witch(0x3a2a6e, 0x2c2056, 0xd8d2c8), witch(0x8a6428, 0x4a3418, 0x3a2418, 0xb98058)];
    if (fine) {
      statuette(kit, front, WAVING, [1.95, 0.02, 1.2], PI / 2);
      statuette(kit, rear, PERCHED, [-1.95, 0.02, 0.7], -PI / 2);
      if (docked) {
        statuette(kit, rear, coach ? PERCHED : WAVING, [1.95, 0.02, -1.1], PI / 2 + 0.2);
        statuette(kit, front, coach ? WAVING : PERCHED, [-1.95, 0.02, -1.3], -PI / 2 - 0.1);
      }
      statuette(kit, coach ? rear : front, DRIVING, [0, 0.04, 2.3], 0);
    } else {
      poppet(kit, front.coat, [1.95, 0.02, 1.2], PI / 2);
      poppet(kit, rear.coat, [-1.95, 0.02, 0.7], -PI / 2);
      poppet(kit, rear.coat, [0, 0.04, 2.3], 0);
    }
    trunk(kit, [-0.35, 0.02, -0.5], [1.3, 0.6, 0.8], LEATHERS[coach], 0.2);
    trunk(kit, [-0.25, 0.63, -0.55], [1, 0.5, 0.66], LEATHERS[coach + 2], -0.25);
    trunk(kit, [0.75, 0.02, 0.2], [0.8, 0.5, 0.6], LEATHERS[coach + 4], 0.7);
    kit.layers.set('trim', kit.layer('solid'));
    birdCage(kit, [coach ? -0.2 : 0.75, coach ? 1.14 : 0.53, coach ? -0.5 : 0.2], 0.8, coach ? 0xf4ecdc : 0x9a7a54);
    for (const side of [-1, 1]) {
      const sag: Point = [side * 1.4, -0.35, -LONG / 2 - 0.5];
      kit.rod('solid', BRASS, [side * 1.4, 0.05, -LONG / 2 + 0.2], sag, 0.03);
      kit.rod('solid', BRASS, sag, [side * 1.4, 0.05, -LONG / 2 - 1.2], 0.03);
    }
  });

const LOOP = { x: 0, y: 21, z: -30, wide: 19, deep: 11.5, rise: 4.6 };
const COACHES = 5;
const GAP = 8.7 / 15.6;
const DOCKS = [
  { x: -4.2, y: 3.25, z: -25.8, yaw: 0.42, at: 0.7 },
  { x: 4.2, y: 3.25, z: -25.8, yaw: -0.42, at: 2.9 },
];

const LOW_EDGE = [-1.7, -0.85, 0, 0.85, 1.7].flatMap((x) => [1.5, 2.3, 3.1, 3.7].map((z) => [x, -0.25, z] as const));

const on = (u: number) =>
  new THREE.Vector3(LOOP.x + cos(u) * LOOP.wide, LOOP.y - sin(u) * LOOP.rise, LOOP.z + sin(u) * LOOP.deep);

function seat(u: number, t: number, place: THREE.Matrix4) {
  const at = on(u);
  const ahead = on(u - 0.02)
    .sub(at)
    .normalize();
  const inward = new THREE.Vector3(LOOP.x - at.x, 0, LOOP.z - at.z).normalize();
  const lean = 0.42 - sin(u) * 0.24;
  const up = new THREE.Vector3(0, 1, 0).addScaledVector(inward, lean).normalize();
  const side = new THREE.Vector3().crossVectors(up, ahead).normalize();
  up.crossVectors(ahead, side);
  at.y += sin(t * 0.9 + u * 2) * 0.35;
  return place.makeBasis(side, up, ahead).setPosition(at);
}

export function carpets({ group, fine, keep, onTick }: Stage) {
  const wool = DYES.map((dyes) => {
    const map = keep(paintTexture(512, 896, weave(dyes)));
    map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
    map.repeat.set(2, 2);
    map.offset.set(0, 1);
    const finish = new THREE.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 0.5,
      roughness: 0.95,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    finish.userData.surface = 'none';
    return finish;
  });
  const pile = new THREE.PlaneGeometry(WIDE, LONG, 4, fine ? 28 : 16).rotateX(-PI / 2);
  const spots = pile.getAttribute('position');
  const count = COACHES + DOCKS.length;
  const cloths = wool.map((finish, coach) => new THREE.InstancedMesh(pile, finish, coach ? 3 : 4));
  const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, emissive: 0x1e1610 });
  const flying = ([0, 1] as const).map(
    (coach) => new THREE.InstancedMesh(load(fine, coach, false), painted, coach ? 2 : 3)
  );
  const docked = ([1, 0] as const).map((coach) => new THREE.InstancedMesh(load(fine, coach, true), painted, 1));
  const loads = [...flying, ...docked];
  const flames = modelled((kit) => {
    const lit = glazed(GLASS, fine ? 8 : 5, (up) => new THREE.Color(0xffb450).multiplyScalar(up < 0.5 ? 3.4 : 1.7));
    for (const [x, y, z] of LAMPS) kit.shape(lit, 'solid', 0xffffff, [x, y - 0.17, z], [1, 1, 1]);
    lit.dispose();
  });
  const lamps = new THREE.InstancedMesh(flames, new THREE.MeshBasicMaterial({ vertexColors: true }), count);
  lamps.name = 'carpet-lanterns';
  for (const flock of [...cloths, ...loads, lamps]) {
    flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flock.frustumCulled = false;
    group.add(flock);
  }
  for (const flock of loads) flock.name = 'carpet-passengers';
  for (const flock of cloths) flock.name = 'flying-carpets';
  const berths = DOCKS.map(() => new THREE.Object3D());
  group.add(...berths);
  const inTheWay = solidly(
    group,
    berths.map((of) => ({ of, at: LOW_EDGE, wide: 0.45, tall: 0.6 }))
  );
  const place = new THREE.Matrix4();
  const tilt = new THREE.Euler(0, 0, 0, 'YXZ');
  onTick((t, visit = t) => {
    for (let i = 0; i < spots.count; i++) spots.setY(i, swell(spots.getZ(i), t));
    spots.needsUpdate = true;
    pile.computeVertexNormals();
    for (let i = 0; i < count; i++) {
      if (i < COACHES) seat(0.95 - visit * 0.24 + i * GAP, t, place);
      else {
        const { x, y, z, yaw, at } = DOCKS[i - COACHES];
        tilt.set(0.3 + sin(t * 0.8 + at) * 0.03, yaw, sin(t * 0.6 + at) * 0.04);
        place.makeRotationFromEuler(tilt).setPosition(x, y + sin(t * 1.1 + at) * 0.14, z);
        const berth = berths[i - COACHES];
        berth.position.setFromMatrixPosition(place);
        berth.quaternion.setFromEuler(tilt);
      }
      cloths[i % 2].setMatrixAt(i >> 1, place);
      lamps.setMatrixAt(i, place);
      if (i < COACHES) flying[i % 2].setMatrixAt(i >> 1, place);
      else docked[i - COACHES].setMatrixAt(0, place);
    }
    for (const flock of [...cloths, ...loads, lamps]) flock.instanceMatrix.needsUpdate = true;
    inTheWay();
  });
}

import * as THREE from 'three';
import { PARADE_LENGTH, STEP_SECONDS } from '../../core/guard-march';
import { paintTexture } from '../canvas-textures';
import { WHOLE } from '../court-kit';
import { mix, smooth } from '../figure-sculpt';
import { nameBoard } from '../name-board';
import { bevelled } from '../street-furniture';
import type { Restyle, Stage } from '../world-set';
import { armoury, type Knight, type Pose } from './buckingham-palace-armour';
import { banners, paintCrest, paintStandard } from './buckingham-palace-banners';
import { gargoyle } from './buckingham-palace-gargoyle';

const GUARDSMEN = [
  'life-tunic',
  'life-head',
  'life-crop',
  'life-bearskin',
  'life-guard-brass',
  'life-guard-rifle',
  'guard-gloves',
  'guard-boots',
];
const SENTRIES = 2;
const GIANT = 6;
const PLINTH = 0.62;
const GIANTS = [-1, 1].map(
  (side): Knight => ({ at: [side * 10.1, PLINTH, -17.5], yaw: -side * 0.2, size: GIANT, arms: 'sword' })
);

const pulse = (t: number, every: number, from: number, long: number) => {
  const at = (((t - from) % every) + every) % every;
  return smooth(0, 0.5, at) - smooth(long, long + 0.35, at);
};

function sentry(t: number, i: number): Pose {
  const open = pulse(t, 11, 2 + i * 3.4, 2.2);
  return {
    hands: [
      [mix(0.3, 0.13, open), mix(0.9, 1.74 + open * 0.08, open), mix(0.08, 0.23, open)],
      [-0.33, 1.12, 0.15],
    ],
    look: 0.35 * Math.sin(t * 0.31 + i * 2) * (1 - open),
    nod: -0.12 * open,
    visor: smooth(0.55, 1, open),
    weapon: [-0.35, 1.1, 0.17],
  };
}

const HEADLESS = 3;

function marcher(visit: number, i: number): Pose {
  const cycle = ((visit % PARADE_LENGTH) / STEP_SECONDS) * Math.PI;
  const swing = Math.sin(cycle);
  const [step, arm] = [0.42 * swing, 0.3 * swing];
  const lost = i === HEADLESS;
  return {
    hands: [lost ? [0.29, 0.98, 0.2] : [0.29, 0.88 + Math.abs(arm) * 0.12, -arm], [-0.2, 1.14, 0.24]],
    legs: [step, -step],
    drop: 0.92 * (1 - Math.cos(step)),
    look: lost ? 0.5 * Math.sin(visit * 1.3) : 0,
    visor: lost ? 0.5 + 0.5 * Math.sin(visit * 2.1) : 0,
    helm: lost ? [0.33, 0.98, 0.16] : undefined,
    weapon: [-0.2, 1.14, 0.24],
    tilt: -0.42,
  };
}

function giant(t: number, side: number): Pose {
  const open = pulse(t, 17, side < 0 ? 5 : 12.5, 3.4);
  const breath = 0.006 * Math.sin(t * 0.9 + side);
  return {
    hands: [
      [0.03, 1.05 + breath, 0.31],
      [-0.03, 1.05 + breath, 0.31],
    ],
    look: -side * (0.12 + 0.3 * Math.sin(t * 0.17 + side) + 0.34 * open),
    nod: 0.16 + 0.14 * open,
    visor: open,
    weapon: [0, 1.03, 0.32],
  };
}

function guard({ group, london, fine, onTick, kit }: Stage) {
  const posts: THREE.Object3D[] = [];
  london.traverse((part) => {
    if (part.name === 'palace-sentry' || part.name === 'marching-guard') posts.push(part);
  });
  const suits = posts.map((): Knight & { at: [number, number, number] } => ({
    at: [0, 0, 0],
    yaw: 0,
    size: 1.06,
    arms: 'halberd',
  }));
  const [front, parade] = [suits.slice(0, SENTRIES), suits.slice(SENTRIES)];
  const near = armoury(group, fine, [...front, ...GIANTS]);
  const far = armoury(group, false, parade, fine);
  onTick((t, visit = t) => {
    suits.forEach((suit, i) => {
      const { position, rotation } = posts[i];
      position.toArray(suit.at);
      suit.yaw = rotation.y;
    });
    front.forEach((_, i) => {
      near.pose(i, sentry(t, i));
    });
    GIANTS.forEach(({ at }, i) => {
      near.pose(SENTRIES + i, giant(t, Math.sign(at[0])));
    });
    parade.forEach((_, i) => {
      far.pose(i, marcher(visit, i));
    });
    near.commit();
    far.commit();
  });
  for (const { at } of GIANTS) {
    const [x, , z] = at;
    kit.box('trim', 0x75707e, [x, 0.05, z + 0.4], [3.7, 0.3, 3.5]);
    kit.box('trim', 0x8b8694, [x, 0.35, z + 0.4], [3.3, PLINTH - 0.35, 3.1]);
  }
}

export const buckinghamPalace: Restyle = {
  without: GUARDSMEN,
  *add(stage) {
    const { kit, atlas, london, keep, fine } = stage;
    guard(stage);
    yield;
    banners(stage);
    yield;

    const [standard, crest] = [
      keep(paintTexture(640, 320, (ctx) => paintStandard(ctx, 640, 320))),
      keep(paintTexture(512, 512, (ctx) => paintCrest(ctx, 512))),
    ];
    london.traverse((part) => {
      const map = { 'palace-flag': standard, 'palace-crest': crest }[part.name];
      if (!map || !(part instanceof THREE.Mesh)) return;
      part.material.map = map;
      part.material.alphaTest = 0.46;
    });

    for (const side of [-1, 1]) {
      gargoyle(kit, [side * 7.399, 2.86, -13.0], { yaw: -side * 0.35, size: 1.25, asleep: side > 0 }, fine);
      if (fine) gargoyle(kit, [side * 36, 16.4, -37.6], { yaw: -side * 0.3, size: 2.5 });
    }
    gargoyle(kit, [0, 19.5, -39.4], { yaw: 0, size: 2.4 });

    const sign = atlas.cell('tickle', 380, 210, (ctx, glow, w, h) => {
      nameBoard({ text: '', field: '#3a2618', ink: '#f2ddb0', edge: '#b98a42', font: '{} Georgia' })(ctx, glow, w, h);
      for (const layer of [ctx, glow]) {
        layer.globalAlpha = layer === glow ? 0.5 : 1;
        layer.fillStyle = '#f2ddb0';
        layer.textAlign = 'center';
        layer.textBaseline = 'middle';
        layer.font = 'italic 700 42px Georgia, serif';
        ['Kindly do not', 'TICKLE', 'the armour'].forEach((line, i) => {
          layer.fillText(line, w / 2, 48 + i * 58, w * 0.86);
        });
      }
    });
    kit.at(-4.55, 0.07, -10.1, 0.25, () => {
      kit.post('solid', 0x4b3322, [0, 0, -0.02], 0.07, 2.32);
      kit.ball('trim', 0xc99a45, [0, 2.38, -0.02], [0.08, 0.09, 0.08]);
      for (const y of [1.42, 1.98]) kit.slab('solid', 0x3a2618, [0, y, 0.035], [1.5, 0.09, 0.05]);
      kit.shape(bevelled(1.75, 1.0, 0.06, 0.014), 'solid', 0x4b3322, [0, 1.7, 0.09], WHOLE);
      kit.pane(sign, 0, 1.24, 0.125, 1.66, 0.92);
    });
  },
};

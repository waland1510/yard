import * as THREE from 'three';
import { type Grain, smooth } from '../figure-sculpt';
import { CONE, DRUM } from '../front-shapes';
import { LAUREL } from '../panem-houses-shapes';
import { type StillPose, stillFigure } from '../still-figure';
import { bevelled } from '../street-furniture';
import { lit, type Point, type StreetKit, shade, tinted } from '../street-kit';
import { type WigStyle, wig } from './piccadilly-circus-wigs';
import { GILT, SOOT } from './pieces';

const WHOLE: Point = [1, 1, 1];
const LACQUER = 0x3a302c;
const STAND = 0.06;

export interface Gown {
  cloth: number;
  wig: WigStyle;
  hair: number;
  glance?: number;
}

const POSE: StillPose = {
  hips: 0.93,
  nod: -0.1,
  feet: [
    [0.09, 0.08, 0.04],
    [-0.09, 0.08, -0.02],
  ],
  hands: [
    [0.21, 1.02, 0.12],
    [-0.42, 1.0, 0.2],
  ],
};

const [EMBERS, CHARRED] = [0.3, 0.52];

function scorch(body: THREE.BufferGeometry) {
  const { position, color } = body.attributes;
  const [ash, ember, tip, here] = [shade(0x1a0b08), lit(0xff6a1c, 1.5), lit(0xffc24a, 1.7), new THREE.Color()];
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const lick = y + 0.09 * Math.sin(Math.atan2(x, z) * 7);
    if (lick > CHARRED) continue;
    here.setRGB(color.getX(i), color.getY(i), color.getZ(i));
    here.lerp(ash, smooth(CHARRED, EMBERS, lick) * 0.85);
    here.lerp(ember, smooth(EMBERS, 0.12, lick));
    here.lerp(tip, smooth(0.12, 0, lick));
    color.setXYZ(i, here.r, here.g, here.b);
  }
}

export function dyed(cloth: THREE.BufferGeometry, colour: number) {
  const { color } = cloth.attributes;
  const { r, g, b } = shade(colour);
  for (let i = 0; i < color.count; i++) color.setXYZ(i, color.getX(i) * r, color.getY(i) * g, color.getZ(i) * b);
  scorch(cloth);
  return cloth;
}

const HEM: readonly Point[] = [0.4, 1.9, 3.2, 4.4, 5.5].map((turn) => {
  const deep = Math.cos(turn) > 0 ? 0.3 : 0.42;
  return [Math.sin(turn) * 0.32, STAND + 0.05, Math.cos(turn) * deep] as const;
});

export function* gownShapes({ cloth, wig: style, hair, glance = 0 }: Gown, grain: Grain) {
  const { body, head } = stillFigure(
    {
      skin: LACQUER,
      hair,
      hairstyle: 'none',
      wig: (fine) => wig(style, fine),
      cut: 'gown',
      coat: cloth,
      legs: cloth,
      shoes: SOOT,
      shirt: cloth,
      trim: GILT,
    },
    { ...POSE, glance },
    grain
  );
  scorch(body);
  yield body;
  yield* head;
}

export function gown(kit: StreetKit, [x, y, z]: Point, look: Gown, yaw = 0): THREE.Vector3[] {
  const fires: THREE.Vector3[] = [];
  kit.at(x, y, z, yaw, () => {
    kit.shape(bevelled(0.96, STAND, 0.96, 0.015), 'solid', SOOT, [0, STAND / 2, 0], WHOLE);
    for (const part of gownShapes(look, kit.fine ? 'near' : 'far')) {
      kit.shape(part, 'solid', 0xffffff, [0, STAND, 0], WHOLE);
      part.dispose();
    }
    for (const spot of kit.fine ? HEM : HEM.slice(0, 3)) fires.push(kit.world(...spot));
  });
  return fires;
}

export function plumes(kit: StreetKit, count: number, tall: number) {
  for (let i = 0; i < count; i++) {
    const lean = (i / (count - 1) - 0.5) * 2.5;
    const long = tall * (1 - Math.abs(lean) * 0.22);
    const hot = i % 2 ? lit(0xff8a2a, 1.25) : tinted(GILT, 1);
    kit.shape(LAUREL, 'solid', hot, [Math.sin(lean) * 0.12, 1.3, -0.17], [0.42, long, 0.5], [-0.34, 0, -lean]);
    kit.shape(CONE, 'solid', SOOT, [Math.sin(lean) * 0.12, 1.3, -0.175], [0.012, long * 0.9, 0.012], [-0.34, 0, -lean]);
  }
  kit.shape(DRUM, 'solid', GILT, [0, 1.2, -0.15], [0.09, 0.12, 0.05]);
}

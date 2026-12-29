import { peg } from '../court-kit';
import type { Painter } from '../street-atlas';
import { DOME, lit, tinted } from '../street-kit';
import type { Stage } from '../world-set';
import { flightDown } from './oxford-circus-flight';
import { CAR_RED, cone, DARK, SAFETY, STEEL } from './pieces';
import { rocco } from './rocco';
import { lamplit, notice } from './signs';

const PAVED = 0.055;
const STAIR = { z: -10.5, wide: 2.9, deep: 1.7, tall: 2.75 } as const;
const SANS = '"Gill Sans", "Trebuchet MS", sans-serif';

const stairSign: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#f7f4ea';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#b3262a';
  ctx.fillRect(0, 0, w, h * 0.56);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [text, ink, y, size] of [
    ['SUBWAY', '#ffffff', 0.3, 0.48],
    ['ONE IN, NONE OUT', '#17130f', 0.8, 0.36],
  ] as const) {
    ctx.fillStyle = ink;
    ctx.font = `800 ${h * size}px ${SANS}`;
    ctx.fillText(text, w / 2, h * y, w * 0.94);
  }
};

export function subway({ kit, atlas, glaze }: Pick<Stage, 'kit' | 'atlas' | 'glaze'>) {
  const { z, wide, deep, tall } = STAIR;
  const [front, back] = [z + deep / 2, z - deep / 2];
  const sign = atlas.cell('subway', 440, 118, lamplit(stairSign, 0.3));
  const posters = [
    notice({ title: 'SUBWAY', lines: ['STAND BACK', 'A LITTLE MORE', 'BACK HOME'], band: '#b3262a' }),
    notice({ title: 'LINE 1', lines: ['EVERY 3 MINUTES', 'OR SO', 'OR NOT'], band: '#c79a1e' }),
  ].map((poster, i) => atlas.cell(`poster ${i}`, 202, 274, lamplit(poster, 0.4)));

  kit.sheet('glow', lit(0x9c9282, 0.36), [-wide / 2, PAVED + 0.012, front], [wide, 0, 0], [0, 0, -deep]);
  for (let i = 0; i < 2; i++)
    kit.box('trim', 0xe9b23c, [0, PAVED, front - 0.1 - i * 0.72], [wide - 0.24, 0.03, i ? 0.07 : 0.2]);
  kit.box('trim', DARK, [0, PAVED, back], [wide, tall, 0.1]);
  kit.at(0, PAVED + 0.02, back + 0.052, 0, () => flightDown(kit, [wide - 0.1, tall - 0.06]));
  kit.at(0, PAVED, back - 0.055, Math.PI, () => {
    for (const [i, side] of [-1, 1].entries()) {
      kit.box('trim', STEEL, [side * 0.68, 0.62, 0.015], [1.24, 1.66, 0.03]);
      kit.pane(posters[i], side * 0.68, 0.66, 0.033, 1.16, 1.58);
    }
  });
  for (const side of [-1, 1]) {
    const x = (side * wide) / 2;
    kit.box('trim', CAR_RED, [x, PAVED, z], [0.12, 0.95, deep]);
    kit.box('trim', DARK, [x, PAVED + 0.95, z], [0.08, 0.05, deep]);
    kit.box('trim', DARK, [x, PAVED + 0.95, z], [0.06, tall - 0.95, 0.06]);
    for (const post of [front, back]) kit.box('trim', DARK, [x, PAVED, post], [0.12, tall, 0.12]);
    for (const face of [-1, 1])
      kit.at(x, PAVED + 1, z, (face * Math.PI) / 2, () => glaze([0, 0, 0.034], [deep - 0.1, tall - 1.02]));
    peg(kit, 'trim', STEEL, [side * 1.27, 1.04, front + 0.05], [side * 1.2, 0.98, back + 0.08], 0.028);
  }
  const top = PAVED + tall;
  kit.box('trim', DARK, [0, top, z], [wide + 0.4, 0.95, deep + 0.4]);
  kit.box('trim', 0xe6e3da, [0, top - 0.02, z], [wide + 0.46, 0.08, deep + 0.46]);
  kit.box('glow', lit(0xfff0d2, 1.4), [0, top - 0.06, z], [2.2, 0.05, 0.16]);
  for (const face of [0, Math.PI])
    kit.at(0, top + 0.09, z, face, () => kit.pane(sign, 0, 0, deep / 2 + 0.205, wide + 0.2, 0.82));
  for (const side of [-1, 1])
    kit.box('trim', tinted(CAR_RED, 0.9), [side * (wide / 2 + 0.2), top + 0.4, z], [0.02, 0.5, deep + 0.3]);
  rocco(kit, [2.55, PAVED, front - 0.75], { size: 1.3, yaw: -0.35 });
  kit.shape(DOME, 'trim', SAFETY, [2.53, PAVED + 0.95, front - 0.69], [0.26, 0.19, 0.26]);
  for (const x of [-2.05, 1.95]) cone(kit, [x, PAVED, front - 0.1], 1.1);
}

import { skullPoint } from '../figure-heads';
import { type Grain, hill, mix, smooth } from '../figure-sculpt';
import type { Point } from '../street-kit';
import type { Prop } from '../street-puppets';
import { type Dye, dyed, Tresses } from './covent-garden-hair';

const TAU = Math.PI * 2;

/** The dye of the person wearing it comes on top, so these only shade. */
const shaded = (luck: number): Dye => dyed(0x9a9a9a, 0xffffff, luck);

const awayFromFace = (angle: number) => Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));

/** The hairline, by how far round from the face. */
function hairline(angle: number) {
  const away = awayFromFace(angle);
  return mix(mix(0.146, 0.05, smooth(0.5, 1.35, away)), 0.0, smooth(1.7, 2.7, away));
}

interface Tower {
  height: number;
  /** How far the hair stands out half way up. */
  swell: number;
  /** Its half width at the top. */
  crest: number;
  twist: number;
  locks?: number;
  flat?: number;
}

/** Hair combed up off the face and over a cushion nobody mentions. Heights are those of `figure-heads`. */
export function tower(hair: Tresses, grain: Grain, { height, swell, crest, twist, locks = 18, flat = 1 }: Tower) {
  const near = grain === 'near';
  const count = near ? locks : Math.round(locks * 0.55);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TAU;
    const root = hairline(angle);
    const line = (t: number): Point => {
      const turn = angle + twist * smooth(0.2, 1, t);
      const [x, , z] = skullPoint(angle, Math.max(0.02, root), 0.008);
      const reach = mix(1, 0, smooth(0.12, 0.45, t));
      const round = swell * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.82)) ** 0.8 + crest * smooth(0.35, 0.85, t);
      const closed = 1 - smooth(0.86, 1, t) * 0.8;
      return [
        x * reach + Math.sin(turn) * round * closed * (1 - reach * 0.6) * flat,
        mix(root, height, t ** 0.86) - 0.02 * smooth(0.9, 1, t),
        z * reach + Math.cos(turn) * round * closed * (1 - reach * 0.6) - 0.018 * smooth(0.2, 0.6, t),
      ];
    };
    const girth = (TAU * (swell + 0.075)) / count;
    hair.lock({
      path: [0, 0.12, 0.26, 0.42, 0.6, 0.78, 0.92, 1].map(line),
      wide: (t) => girth * (0.62 + 0.2 * Math.sin(t * Math.PI)),
      thick: () => girth * 0.42,
      facing: (t) => {
        const turn = angle + twist * smooth(0.2, 1, t);
        return [Math.sin(turn), 0.15, Math.cos(turn)];
      },
      dye: shaded(0.9 + 0.2 * ((i * 0.618) % 1)),
      rows: near ? 11 : 5,
      columns: near ? 8 : 4,
      ridges: 2,
    });
  }
  return hair;
}

const curlLook = (grain: Grain, luck = 1) => ({
  dye: shaded(luck),
  rows: grain === 'near' ? 20 : 10,
  columns: grain === 'near' ? 6 : 4,
});

/** Three storeys on a small scale: the citizen's version of the great wig in the street. */
export function pouf(grain: Grain) {
  const hair = tower(new Tresses(), grain, { height: 0.47, swell: 0.1, crest: 0.035, twist: 0.5, flat: 0.95 });
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++)
      hair.curl(
        [side * (0.125 + 0.012 * i), 0.2 - i * 0.075, 0.01 - i * 0.03],
        [0.25, 0.1 * side, 1],
        [side, 0.5, 0],
        0.042 - i * 0.004,
        0.12,
        curlLook(grain, 0.9 + i * 0.08)
      );
  return hair.geometry();
}

/** A soft ice, freshly served. */
export function whirl(grain: Grain) {
  const hair = tower(new Tresses(), grain, { height: 0.2, swell: 0.035, crest: 0.02, twist: 1, locks: 14 });
  const [turns, steps] = [3.4, 26];
  hair.lock({
    path: Array.from({ length: steps }, (_, i) => {
      const t = i / (steps - 1);
      const angle = t * turns * TAU + 0.6;
      const reach = 0.108 * (1 - t) ** 0.85;
      return [Math.sin(angle) * reach, 0.17 + t * 0.36, Math.cos(angle) * reach - 0.02];
    }),
    wide: (t) => 0.062 * (1 - 0.72 * t),
    thick: (t) => 0.05 * (1 - 0.72 * t),
    facing: (t) => [Math.sin(t * turns * TAU + 0.6), 0.5, Math.cos(t * turns * TAU + 0.6)],
    dye: shaded(1.05),
    rows: grain === 'near' ? 54 : 22,
    columns: grain === 'near' ? 9 : 5,
    ridges: 2,
  });
  return hair.geometry();
}

/** Two great scrolls, one over each ear. */
export function scrolls(grain: Grain) {
  const hair = tower(new Tresses(), grain, { height: 0.235, swell: 0.035, crest: 0.04, twist: 0, locks: 16 });
  for (const side of [-1, 1]) {
    hair.curl([side * 0.15, 0.19, -0.02], [0, 0, 1], [-side, 0.4, 0], 0.1, 0.15, {
      ...curlLook(grain, 1.05),
      rows: grain === 'near' ? 30 : 13,
    });
    hair.ringlet([side * 0.11, 0.1, -0.05], 0.27, 0.024, 3, { ...curlLook(grain), rows: grain === 'near' ? 26 : 12 });
  }
  return hair.geometry();
}

/** What is left of a wig that sat too near the fire. */
export function singed(grain: Grain) {
  const hair = new Tresses();
  const count = grain === 'near' ? 34 : 14;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4;
    const lean = Math.sqrt((i + 0.4) / count) * 1.35;
    const root = skullPoint(angle, mix(0.185, Math.max(0.05, hairline(angle)), lean / 1.35), 0.004);
    const long = 0.13 + 0.1 * ((i * 0.618) % 1) - 0.03 * hill(lean, 1.3, 0.4);
    const way: Point = [
      Math.sin(angle) * Math.sin(lean),
      Math.cos(lean) + 0.25,
      Math.cos(angle) * Math.sin(lean) - 0.3,
    ];
    const kink = 0.022 * Math.sin(i * 1.7);
    hair.lock({
      path: [0, 0.35, 0.7, 1].map((t) => [
        root[0] + way[0] * long * t + kink * Math.sin(t * 7),
        root[1] + way[1] * long * t,
        root[2] + way[2] * long * t + kink * Math.cos(t * 6),
      ]),
      wide: (t) => 0.021 * (1 - 0.8 * t),
      thick: (t) => 0.013 * (1 - 0.8 * t),
      facing: () => [Math.sin(angle), 0.2, Math.cos(angle)],
      dye: (t) => {
        const light = 1 - 0.85 * smooth(0.45, 0.8, t);
        return [light + 0.5 * smooth(0.9, 1, t), light + 0.12 * smooth(0.9, 1, t), light];
      },
      rows: grain === 'near' ? 7 : 4,
      columns: grain === 'near' ? 5 : 3,
      ridges: 1,
    });
  }
  return hair.geometry();
}

export const WIGS = {
  pouf: { name: 'wig-pouf', model: pouf },
  whirl: { name: 'wig-whirl', model: whirl },
  scrolls: { name: 'wig-scrolls', model: scrolls },
  singed: { name: 'wig-singed', model: singed },
} satisfies Record<string, Prop>;

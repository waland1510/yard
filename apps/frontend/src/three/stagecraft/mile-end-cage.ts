import { FINE_RING, RING } from '../front-shapes';
import { BULB, lit, type Point, type StreetKit } from '../street-kit';

const [GOLD, BRIGHT, OLD] = [0xc8963c, 0xf0c765, 0x8f6426];

export interface Holder {
  x: number;
  z: number;
  r: number;
  tall: number;
}
/** Where London's gasholder stands on each tier. */
export const holder = (fine: boolean): Holder =>
  fine ? { x: 9.4, z: -47.5, r: 6.6, tall: 25 } : { x: 12, z: -46, r: 6.2, tall: 22.3 };

/** Closes over the top of the frame like the lid of a parrot cage. */
const DOME = [
  [1.035, 0],
  [1.02, 0.13],
  [0.9, 0.42],
  [0.66, 0.68],
  [0.36, 0.87],
  [0.13, 0.97],
  [0.05, 1.06],
] as const;

export function birdCage(kit: StreetKit, { x, z, r, tall }: Holder) {
  const bars = kit.fine ? 24 : 16;
  const lid = r * 1.32;
  const foot = 6.5;
  const spot = (i: number, reach: number, y: number): Point => {
    const angle = ((i + 0.5) / bars) * Math.PI * 2;
    return [Math.sin(angle) * r * reach, y, Math.cos(angle) * r * reach];
  };
  kit.at(x, 0, z, 0, () => {
    for (let i = 0; i < bars; i++) {
      const front = Math.cos(((i + 0.5) / bars) * Math.PI * 2) > 0;
      kit.rod('trim', front ? GOLD : OLD, spot(i, 1.035, foot), spot(i, 1.035, tall), i % 2 ? 0.1 : 0.15);
      for (let k = 1; k < DOME.length; k++) {
        if (i % 2 && k > 4) continue;
        const [[a, low], [b, high]] = [DOME[k - 1], DOME[k]];
        kit.rod(
          'trim',
          front ? BRIGHT : GOLD,
          spot(i, a, tall + low * lid),
          spot(i, b, tall + high * lid),
          i % 2 ? 0.09 : 0.13
        );
      }
      if (i % 2 === 0) kit.shape(BULB, 'trim', BRIGHT, spot(i, 1.07, tall + 0.1), [0.26, 0.42, 0.26]);
    }
    const hoop = kit.fine ? FINE_RING : RING;
    for (const [reach, y, thick] of [
      [1.05, tall, 3.4],
      [1.05, tall - 0.9, 1.6],
      [1.045, tall * 0.665, 2.6],
      [1.045, tall * 0.335, 2.6],
      [0.91, tall + 0.42 * lid, 1.6],
      [0.37, tall + 0.87 * lid, 2],
    ])
      kit.shape(hoop, 'trim', BRIGHT, [0, y, 0], [r * reach, r * reach, thick], [Math.PI / 2, 0, 0]);
    const crown = tall + 1.06 * lid;
    kit.ball('trim', BRIGHT, [0, crown + 0.3, 0], [0.62, 0.62, 0.62]);
    kit.shape(hoop, 'trim', BRIGHT, [0, crown + 1.75, 0], [1.05, 1.05, 2]);
    if (kit.fine)
      for (let i = 0; i < bars; i += 2)
        for (const side of [-1, 1]) {
          const [px, , pz] = spot(i + side * 0.42, 1.05, 0);
          const turn = Math.atan2(px, pz);
          kit.shape(RING, 'trim', GOLD, [px, tall - 1.45, pz], [0.42, 0.42, 1], [0, turn, 0]);
        }
    kit.light({ colour: 0xff9a3c, intensity: 2.6, reach: 17, size: 2 }, [0, tall * 0.72, 1]);
    kit.light({ colour: 0xff8a30, intensity: 1.2, reach: 22, size: 2 }, [-1, tall * 0.62, r + 3]);
    kit.shape(BULB, 'glow', lit(0xffb040, 1.6), [0, tall + lid * 0.8, 0], [0.16, 0.26, 0.16]);
  });
}

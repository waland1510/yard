import { bulb, STREET_CANVAS, WHOLE } from './court-kit';
import { COUNTER, marketStall } from './market-stall';
import type { UvRect } from './mesh-batch';
import { inParts } from './near-front';
import { posed } from './stagecraft/bank-limb';
import type { StillLook, StillPose } from './still-figure';
import { bevelled } from './street-furniture';
import { lit, type Shade, type StreetKit } from './street-kit';

export interface Keeper {
  look: StillLook;
  pose: StillPose;
}

export interface TradingStall {
  canvas: readonly [Shade, Shade];
  skirt: Shade;
  goods: (kit: StreetKit, width: number) => void;
  heaps: readonly number[];
  sign?: UvRect;
  keeper?: Keeper;
  keepsAt?: number;
  lamps?: (kit: StreetKit, width: number) => void;
  width?: number;
}

export const BULB_GLOW = lit(0xffcf86, 2);

function bulbs(kit: StreetKit, width: number) {
  const count = kit.fine ? 6 : 2;
  for (let i = 0; i < count; i++) {
    const at = (i + 0.5) / count;
    bulb(kit, 'glow', BULB_GLOW, [(at - 0.5) * (width - 0.3), 2.12 - Math.sin(at * Math.PI) * 0.07, 0.86], 0.034, 0.07);
  }
}

function plainStall(kit: StreetKit, { canvas, skirt, heaps }: TradingStall, width: number) {
  const half = width / 2;
  for (const x of [-half + 0.1, half - 0.1]) {
    kit.rod('solid', 0x8a6a48, [x, 0, 0.8], [x, 2.3, 0.8], 0.04);
    kit.rod('solid', 0x8a6a48, [x, 0, -0.78], [x, 2.86, -0.78], 0.04);
  }
  kit.slab('solid', skirt, [0, COUNTER / 2, 0.02], [width - 0.1, COUNTER, 1.26]);
  const stripes = 9;
  for (let i = 0; i < stripes; i++) {
    const [w, x] = [(width + 0.3) / stripes, (i / stripes - 0.5) * (width + 0.3)];
    const colour = canvas[i % 2];
    STREET_CANVAS.sheet(kit, colour, [x, 2.26, 1.24], [w, 0, 0], [0, 0.64, -2.1]);
    kit.sheet('solid', colour, [x, 2.08, 1.25], [w, 0, 0], [0, 0.2, 0]);
  }
  for (const [i, colour] of heaps.entries()) {
    const x = ((i + 0.5) / heaps.length - 0.5) * (width - 0.3);
    kit.clump('solid', colour, [x, COUNTER + 0.02, 0.24], [0.27, 0.17, 0.28], i);
    kit.clump('solid', heaps[(i + 2) % heaps.length], [x, COUNTER + 0.12, -0.34], [0.27, 0.2, 0.2], i + 2);
  }
}

function laidOut(kit: StreetKit, stall: TradingStall) {
  const { canvas, skirt, goods, sign, lamps = bulbs, width = 2.9 } = stall;
  if (kit.fine) {
    marketStall(kit, { width, canvas, skirt, cloth: STREET_CANVAS, goods });
    if (sign) kit.shape(bevelled(2.06, 0.38, 0.03, 0.008), 'solid', 0x4a3524, [0, 0.52, 0.7], WHOLE);
  } else plainStall(kit, stall, width);
  if (sign) kit.pane(sign, 0, 0.345, kit.fine ? 0.717 : 0.66, 1.98, 0.35);
  lamps(kit, width);
}

export function tradingStall(kit: StreetKit, stall: TradingStall, sketched?: { plain: boolean }) {
  const { keeper, keepsAt = 0 } = stall;
  inParts(kit, 2, (near) => laidOut(near, stall), sketched);
  if (keeper)
    kit.stall(
      (near) =>
        posed(near, keeper.look, keeper.pose, {
          at: [keepsAt, 0, -0.98],
          yaw: keepsAt * -0.35,
          grain: near.seenFrom() === 0 && near.fine ? 'near' : 'far',
        }),
      sketched
    );
}

import * as bits from './window-bits';
import type { Shade } from './window-kit';
import type { Stage } from './window-stage';

const POTS: readonly Shade[] = [0xa85f3f, 0x3f6c7c, 0xd8cfb8, 0x5a6a78];
const PETALS: readonly Shade[] = [0xd8603a, 0xe0a63c, 0xc8465a, 0xe9dcc4];
const IN_THE_MIDDLE = -0.075;

export function sillThings(stage: Stage) {
  const { kit, rng, plan } = stage;
  if (plan.trade || plan.guest?.who === 'cat' || plan.guest?.who === 'plant') return;
  const office = plan.kind === 'office';
  const put = (x: number) => {
    const what = rng();
    const pot = stage.pick(POTS);
    if (what < 0.32) bits.plant(kit, rng, rng() < 0.5 ? 'fern' : 'ivy', [x, 0, IN_THE_MIDDLE], 0.22, { pot });
    else if (what < 0.5) bits.flowers(kit, rng, [x, 0, IN_THE_MIDDLE], stage.pick(PETALS), pot, 0.8);
    else if (office && what < 0.66) {
      bits.mug(kit, stage.pick(POTS), [x, 0, IN_THE_MIDDLE], rng() * 6);
      bits.penPot(kit, rng, [x - Math.sign(x) * 0.12, 0, IN_THE_MIDDLE], 0x3b4650);
    } else if (office && what < 0.8) bits.mug(kit, stage.pick(POTS), [x, 0, IN_THE_MIDDLE], rng() * 6);
  };
  for (const { x, back, yaw, w } of plan.windows.slice(0, 2)) {
    const edge = w / 2 - 0.13;
    const side = rng() < 0.5 ? -1 : 1;
    kit.within([plan.across / 2 + x, plan.sill, -back], yaw, () => {
      put(side * edge);
      if (office) put(-side * edge);
    });
  }
}

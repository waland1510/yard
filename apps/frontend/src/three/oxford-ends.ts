import { carvedFront } from './carved-front';
import { ledge, pierced, reveal, wallSkin } from './front-shapes';
import type { Profile } from './lathe';
import { SIGNS } from './oxford-bills';
import type { Stagecraft } from './oxford-hall';
import { DRESSED, STONE } from './oxford-shops';
import { lit, type Shade, tinted } from './street-kit';

const GAP = 1.72;
const DEEP = 2.1;
const WALL = 2.4;
/** Worlds that build something else on top cut the front off just above this. */
const SPLIT = 8.3;
const TOP = 12.9;
const GROUND = 4.1;
const DOOR = { x: 0, y: 0.1, w: 1.04, h: 2.4 } as const;

export interface Band {
  colour: Shade;
  profile: Profile;
}

function cap({ kit }: Stagecraft, side: number, { colour, profile }: Band) {
  const [foot, head] = [profile[0][1], profile[profile.length - 1][1]];
  const points = [[-0.3, (foot + head) / 2], [-0.3, foot], ...profile, [-0.3, head]].map(
    ([out, y]) => [-side * (out + WALL / 2), y] as const
  );
  const [first, ...rest] = points;
  kit.outline('trim', colour, [first, ...(side > 0 ? rest.reverse() : rest)]);
}

function stageDoor({ kit, bills }: Stagecraft) {
  const { y, w, h } = DOOR;
  pierced(GAP, GROUND, [DOOR], wallSkin(kit, tinted(STONE, 0.8)));
  reveal(kit, DOOR, 0.24, tinted(DRESSED, 0.8));
  kit.box('trim', 0x1d3b36, [0, y, -0.2], [w, 2, 0.06]);
  for (const [foot, high] of [
    [0.2, 0.66],
    [1.02, 0.8],
  ]) {
    kit.box('trim', 0x2f5a52, [0, y + foot, -0.165], [w - 0.26, high, 0.03]);
    kit.box('trim', 0x1d3b36, [0, y + foot + 0.06, -0.155], [w - 0.38, high - 0.12, 0.03]);
  }
  kit.box('trim', 0x8f7a48, [w / 2 - 0.12, y + 0.94, -0.13], [0.05, 0.2, 0.06]);
  kit.box('trim', DRESSED, [0, y + 2, -0.18], [w, 0.07, 0.1]);
  kit.sheet('glow', lit(0xffc67a, 0.95), [-w / 2, y + 2.07, -0.2], [w, 0, 0], [0, h - 2.07, 0]);
  kit.box('trim', 0x1b1d20, [0, y + 2.07, -0.17], [0.04, h - 2.07, 0.03]);
  kit.box('trim', 0x8b8376, [0, 0, 0.16], [w + 0.3, 0.1, 0.44]);
  kit.box('trim', 0x17191c, [0, h + 0.22, 0.03], [1.42, 0.36, 0.06]);
  bills.pane(SIGNS.stage, 0, h + 0.265, 0.064, 1.32, 0.27);
  kit.box('trim', 0x17191c, [0, h + 0.9, 0.12], [0.06, 0.06, 0.24]);
  kit.box('trim', 0x17191c, [0, h + 0.82, 0.26], [0.36, 0.08, 0.3]);
  kit.ball('glow', lit(0xffd49a, 3.2), [0, h + 0.79, 0.26], [0.1, 0.08, 0.1]);
  for (const [x, foot, turn, tone] of [
    [-0.42, 0.06, 0.1, 0x3b2a22],
    [-0.4, 0.5, -0.08, 0x2a3140],
  ] as const)
    kit.at(x, foot, 0.72, turn, () => {
      kit.box('trim', tone, [0, 0, 0], [0.66, 0.42, 0.44]);
      for (const edge of [-0.31, 0, 0.31]) kit.box('trim', 0x9a958a, [edge, 0.005, 0], [0.035, 0.425, 0.455]);
    });
}

export function closeEnd(set: Stagecraft, side: 1 | -1, bands: readonly Band[], rng: () => number) {
  const { kit, bills } = set;
  kit.at(side * 0.02, 0, -WALL / 2, (side * Math.PI) / 2, () => {
    const skin = wallSkin(kit, STONE);
    skin(-WALL / 2, 0, WALL / 2, SPLIT);
    skin(-WALL / 2, SPLIT, WALL / 2, TOP);
    for (const [y, h] of [
      [3.1, 0.16],
      [SPLIT - 0.2, 0.2],
      [TOP - 0.3, 0.3],
    ])
      ledge(kit, DRESSED, [0, y, 0], [WALL, h, 0.1]);
    for (const band of bands) cap(set, side, band);
  });
  const middle = (side * GAP) / 2;
  kit.at(middle, 0, -DEEP, 0, () => {
    bills.at(middle, 0, -DEEP, 0, () => stageDoor(set));
    kit.at(0, GROUND, 0, 0, () =>
      carvedFront(
        kit,
        {
          width: GAP,
          storeys: [SPLIT - GROUND, TOP - SPLIT].map((height) => ({
            height,
            columns: 1,
            course: true,
            opening: { width: 0.92, height: 2, sill: 1.05, panes: [2, 4], head: 'keystone' },
          })),
          wall: tinted(STONE, 0.8),
          trim: DRESSED,
          frame: 0xd9d2c4,
          reveal: 0.2,
          home: 0.6,
          cornice: 'none',
        },
        rng
      )
    );
    kit.box('trim', DRESSED, [0, TOP, -0.1], [GAP, 0.16, 0.5]);
    kit.box('trim', 0x3d424d, [0, SPLIT - 0.04, -0.6], [GAP, 0.04, 1.2]);
  });
}

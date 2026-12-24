import { nodes, strut, truss } from './girders';
import { block, OCTAGON } from './masonry';
import { lit, type StreetKit } from './street-kit';

const PAINT = 0x5d6a62;
const DARK = 0x2a3032;
const CONCRETE = 0x6f6b66;
const LAMP = lit(0xffc27a, 1.6);

function jetty(kit: StreetKit, width: number) {
  block(kit, 'trim', CONCRETE, [0, 0.72, 0], [width, 0.42, 5.4]);
  for (let i = 0; i <= 4; i++) {
    const x = (i / 4 - 0.5) * (width - 1);
    for (const z of [2, -2]) kit.rod('trim', 0x4c4a47, [x, -0.6, z], [x, 0.74, z], 0.2);
    if (i < 4 && kit.fine) {
      const next = x + (width - 1) / 4;
      strut(kit, { layer: 'trim', colour: 0x4c4a47, thick: 0.12, deep: 0.12 }, [x, 0], [next, 0.7], 2);
    }
  }
  for (const x of [-width / 2 + 0.5, width / 2 - 0.5]) {
    kit.rod('solid', DARK, [x, 1.1, 2.4], [x, 3.1, 2.4], 0.045);
    kit.ball('glow', LAMP, [x, 3.2, 2.4], [0.13, 0.13, 0.13]);
  }
}

export function dockCrane(kit: StreetKit, side: 1 | -1): void {
  const leg = { colour: PAINT, thick: 0.3, deep: 0.34 };
  const brace = { colour: PAINT, thick: 0.12, deep: 0.12 };
  jetty(kit, 9);
  for (const z of [1.25, -1.25]) {
    for (const x of [-1, 1]) {
      strut(kit, leg, [x * 1.75, 1.14], [x * 1, 6.6], z);
      block(kit, 'solid', DARK, [x * 1.75, 1.14, z], [0.62, 0.34, 0.5]);
      if (kit.fine) strut(kit, brace, [x * 1.6, 2.2], [-x * 1.02, 6.1], z);
    }
    for (const y of [3.4, 6.4]) strut(kit, brace, [-1.62 + y * 0.06, y], [1.62 - y * 0.06, y], z);
  }
  block(kit, 'solid', DARK, [0, 6.6, 0], [2.7, 0.3, 3]);
  kit.shape(OCTAGON, 'solid', DARK, [0, 6.9, 0], [0.95, 0.36, 0.95]);
  block(kit, 'solid', PAINT, [-side * 0.45, 7.26, 0], [3.5, 1.7, 2]);
  kit.sheet('solid', 0x434d49, [-side * 0.45 - 1.85, 8.96, 1.1], [3.7, 0, 0], [0, 0.5, -1.1]);
  block(kit, 'solid', 0x55514c, [-side * 2.6, 7.3, 0], [0.9, 1.3, 1.7]);
  for (const dx of [-0.95, 0.1]) {
    kit.sheet('glow', dx < 0 ? lit(0xffc684, 0.9) : 0x10151a, [dx - side * 0.2, 7.78, 1.02], [0.8, 0, 0], [0, 0.72, 0]);
    if (kit.fine) kit.box('solid', DARK, [dx - side * 0.2 + 0.4, 7.78, 1.05], [0.05, 0.72, 0.05]);
  }
  const jib = { chord: { colour: PAINT, thick: 0.13, deep: 0.13 }, web: { colour: PAINT, thick: 0.07, deep: 0.07 } };
  const [foot, tip] = [
    [1.05, 8.6],
    [10.6, 14.4],
  ];
  const line = (lift: number) =>
    nodes(11, (share) => [
      side * (foot[0] + (tip[0] - foot[0]) * share),
      foot[1] + (tip[1] - foot[1]) * share + lift * Math.sin(Math.PI * Math.min(1, 0.12 + share * 0.88)),
    ]);
  const [top, low] = [line(0.95), line(0)];
  const ordered = (list: ReturnType<typeof line>) => (side > 0 ? list : [...list].reverse());
  for (const z of [0.42, -0.42]) truss(kit, jib, ordered(top), ordered(low), z);
  strut(kit, leg, [-side * 0.3, 8.9], [-side * 0.05, 12.1], 0);
  for (const [x, y] of [
    [side * 6.2, 12.6],
    [side * 10.4, 14.3],
    [-side * 2.5, 8.7],
  ])
    kit.rod('solid', DARK, [-side * 0.05, 12.05, 0], [x, y, 0], 0.025);
  const hook = side * 10.5;
  kit.rod('solid', DARK, [hook, 14.35, 0], [hook, 6.2, 0], 0.024);
  block(kit, 'solid', DARK, [hook, 5.7, 0], [0.32, 0.5, 0.26]);
  kit.bud('glow', lit(0xff3a2e, 1.8), [side * 10.6, 14.6, 0], 0.11, 0);
}

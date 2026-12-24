import { ring } from './arch-work';
import type { SetKit } from './set-kit';
import type { Point, Shade } from './street-kit';

interface IronFan {
  radius: number;
  arch: number;
  hub: number;
  ribs: number;
  bars: number;
  rings: readonly number[];
  hoops: readonly number[];
  paint: Shade;
  gilt: Shade;
}

export function ironFan(set: SetKit, fan: IronFan) {
  const { kit } = set;
  const { radius, arch, hub, ribs, bars, rings, hoops, paint, gilt } = fan;
  const steps = kit.fine ? 48 : 22;
  const heavy = kit.fine ? { soffit: arch * 1.2, rim: arch * 1.2 } : {};
  ring(kit, 'iron', paint, [0, 0, 0.14], [radius - arch * 0.35, radius + arch * 0.65], { steps, ...heavy });
  ring(kit, 'iron', gilt, [0, 0, 0.17], [radius - arch * 0.1, radius + arch * 0.08], { steps });
  const spoke = (angle: number, from: number, wide: number, out: number) => {
    const middle = (from + radius) / 2;
    kit.slab(
      'iron',
      paint,
      [Math.cos(angle) * middle, Math.sin(angle) * middle, 0],
      [radius - from, wide, out],
      [0, 0, angle]
    );
  };
  for (const r of rings) {
    const deep = kit.fine ? { soffit: 0.14, rim: 0.14 } : {};
    ring(kit, 'iron', paint, [0, 0, 0.07], [r - arch * 0.16, r + arch * 0.16], { steps: kit.fine ? 34 : 16, ...deep });
  }
  for (let i = 0; i <= ribs; i++) {
    const a = (Math.PI * i) / ribs;
    spoke(a, hub, arch * 0.22, 0.2);
    const boss: Point = [Math.cos(a) * (radius + arch * 0.2), Math.sin(a) * (radius + arch * 0.2), 0.18];
    if (kit.fine) kit.ball('iron', gilt, boss, [arch * 0.2, arch * 0.2, 0.06]);
    else kit.bud('iron', gilt, boss, arch * 0.2, 0);
  }
  if (!kit.fine) return;
  const cells = ribs * (bars + 1);
  for (let i = 1; i < cells; i++) if (i % (bars + 1)) spoke((Math.PI * i) / cells, rings[0], arch * 0.075, 0.06);
  for (const r of hoops) ring(kit, 'iron', paint, [0, 0, 0.03], [r - 0.017, r + 0.017], { steps: 34, soffit: 0.05 });
  const cresting = Math.round(radius * 4.4);
  for (let i = 0; i < cresting; i++) {
    const a = (Math.PI * (i + 0.5)) / cresting;
    const [c, s, root] = [Math.cos(a), Math.sin(a), radius + arch * 0.65];
    kit.rod('iron', paint, [c * root, s * root, -0.1], [c * (root + 0.16), s * (root + 0.16), -0.1], 0.02);
    kit.ball('iron', gilt, [c * (root + 0.18), s * (root + 0.18), -0.1], [0.035, 0.035, 0.035]);
  }
  const strips = 14;
  for (let i = 0; i < strips; i++) {
    const [a, b] = [i, i + 1].map((k) => (Math.PI * k) / strips);
    const [left, right] = [Math.cos(b) * radius, Math.cos(a) * radius];
    const high = Math.min(Math.sin(a), Math.sin(b)) * radius;
    if (high > 0.1) set.glaze([(left + right) / 2, 0, -0.02], [right - left, high]);
  }
}

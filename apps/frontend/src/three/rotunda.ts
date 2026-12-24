import type { Dressing } from './classical-order';
import { lathed, type Profile } from './lathe';
import type { Shade, StreetKit } from './street-kit';

const GILT = 0xc79a48;

interface Dome {
  r: number;
  drum: number;
  rise: number;
  bays: number;
  roof: Shade;
  glass: (bay: number) => Shade;
}

export function dome(
  kit: StreetKit,
  { stone, trim }: Dressing,
  y: number,
  { r, drum, rise, bays, roof, glass }: Dome
): void {
  const arc = (share: number, radius: number) => {
    const angle = share * Math.PI * 0.46;
    return [Math.cos(angle) * radius, Math.sin(angle) * rise * (radius / r)] as const;
  };
  const sides = kit.fine ? 40 : 20;
  const wall: Profile = [
    [1.06, 0],
    [1.06, 0.22],
    [0.96, 0.25],
    [0.96, 0.85],
    [1.03, 0.89],
    [1.1, 0.95],
    [1.1, 1],
    [0.99, 1.01],
  ];
  const shell = Array.from({ length: 10 }, (_, i) => arc(i / 9, r));
  kit.shape(lathed(wall, sides), 'trim', stone, [0, y, 0], [r, drum, r]);
  kit.shape(lathed(shell, sides), 'solid', roof, [0, y + drum, 0], [1, 1, 1]);
  const turn = (Math.PI * 2) / bays;
  for (let i = 0; i < bays; i++) {
    kit.at(0, 0, 0, i * turn, () => {
      const wide = r * turn * 0.42;
      kit.sheet('glow', glass(i), [-wide / 2, y + drum * 0.34, r * 0.966], [wide, 0, 0], [0, drum * 0.42, 0]);
    });
    kit.at(0, 0, 0, (i + 0.5) * turn, () => {
      kit.box('trim', trim, [0, y + drum * 0.25, r * 0.98], [r * 0.1, drum * 0.61, r * 0.07]);
      if (!kit.fine) return;
      for (let k = 0; k < 6; k++) {
        const [[z0, y0], [z1, y1]] = [arc(k / 6, r * 1.008), arc((k + 1) / 6, r * 1.008)];
        kit.rod('solid', roof, [0, y + drum + y0, z0], [0, y + drum + y1, z1], r * 0.018);
      }
    });
  }
  const [top, s] = [y + drum + arc(1, r)[1], r * 0.29];
  kit.post('trim', trim, [0, top - s * 0.1, 0], s * 0.62, s * 0.36);
  kit.post('glow', glass(0), [0, top + s * 0.2, 0], s * 0.3, s * 0.9);
  for (let i = 0; i < 8 && kit.fine; i++) {
    const [sin, cos] = [Math.sin((i * Math.PI) / 4) * s * 0.46, Math.cos((i * Math.PI) / 4) * s * 0.46];
    kit.rod('trim', trim, [sin, top + s * 0.2, cos], [sin, top + s * 1.1, cos], s * 0.07);
  }
  kit.shape(lathed(shell, 12), 'solid', roof, [0, top + s * 1.1, 0], [0.2, 0.2, 0.2]);
  kit.rod('solid', GILT, [0, top + s * 1.5, 0], [0, top + s * 2.3, 0], s * 0.04);
  kit.ball('solid', GILT, [0, top + s * 1.95, 0], [s * 0.16, s * 0.16, s * 0.16]);
}

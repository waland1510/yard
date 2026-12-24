import type { Vec } from './figure-maths';
import { blend, type Grain, hill, mix, Sculpt, smooth } from './figure-sculpt';
import { tuft } from './figure-tufts';

export const TERRIER_NECK: Vec = [0.02, 0.385, 0];

const [COAT, TAN, NOSE, COLLAR]: [number, number, number][] = [
  [0.68, 0.61, 0.5],
  [0.28, 0.13, 0.055],
  [0.012, 0.011, 0.012],
  [0.38, 0.02, 0.03],
];

/** Looks along +x; the head has an origin of its own, at TERRIER_NECK. */
export function basketTerrier(grain: Grain) {
  const near = grain === 'near';
  const columns = near ? 16 : 8;
  const chest = new Sculpt();
  const trunk = [
    [0.12, 0.1, 0.095],
    [0.22, 0.095, 0.09],
    [0.3, 0.078, 0.074],
    [0.36, 0.066, 0.063],
    [0.42, 0.058, 0.056],
  ];
  chest.sheet(trunk.length, columns, (r, c) => {
    const [y, long, wide] = trunk[r];
    const angle = (c / columns) * Math.PI * 2;
    const rough = near ? 1 + 0.05 * Math.sin(c * 5 + r * 2.3) : 1;
    return {
      x: Math.sin(angle) * long * rough + 0.01,
      y,
      z: Math.cos(angle) * wide * rough,
      tone: blend(COAT, TAN, smooth(0.2, -0.6, Math.sin(angle)) * 0.8),
    };
  });
  chest.sheet(2, columns, (r, c) => {
    const angle = (c / columns) * Math.PI * 2;
    return { x: Math.sin(angle) * 0.067 + 0.012, y: 0.355 + r * 0.024, z: Math.cos(angle) * 0.064, tone: COLLAR };
  });
  for (const side of [1, -1]) {
    chest.bar([0.09, 0.22, side * 0.06], [0.155, 0.285, side * 0.065], 0.026, 0.022, near ? 8 : 5, COAT);
    chest.ball(0.172, 0.29, side * 0.065, 0.034, 0.022, 0.025, near ? 8 : 5, near ? 5 : 3, COAT);
  }

  const head = new Sculpt();
  const rows = near ? 15 : 7;
  head.sheet(rows, columns, (r, c) => {
    const u = r / (rows - 1);
    const angle = (c / columns) * Math.PI * 2;
    const skull = Math.sin(Math.min(1, (u + 0.01) * 2.3) * Math.PI * 0.5) ** 0.7;
    const wide = 0.074 * skull * (1 - 0.56 * smooth(0.4, 0.62, u)) * (1 - 0.35 * smooth(0.8, 1, u));
    const shut = r === 0 || r === rows - 1 ? 0 : 1;
    const [up, out] = [Math.cos(angle), Math.sin(angle)];
    const brow = 0.012 * hill(u, 0.5, 0.1) * Math.max(0, up);
    const patch = smooth(0.66, 0.5, u) * smooth(0.25, 0.7, Math.abs(out)) * smooth(-0.6, 0.1, up);
    return {
      x: mix(-0.085, 0.145, u),
      y: 0.055 + (up * wide * (up < 0 ? 0.92 : 1.02) + brow) * shut - 0.018 * smooth(0.45, 0.8, u),
      z: out * wide * shut,
      tone: blend(COAT, TAN, patch),
    };
  });
  head.ball(0.146, 0.05, 0, 0.016, 0.014, 0.017, near ? 8 : 5, near ? 6 : 3, NOSE);
  for (const side of [1, -1]) {
    head.ball(0.058, 0.078, side * 0.034, 0.011, 0.012, 0.01, near ? 8 : 5, near ? 6 : 3, NOSE);
    const flap = [
      [-0.03, 0.118, 0.035, 0.03],
      [-0.012, 0.142, 0.055, 0.034],
      [0.012, 0.128, 0.073, 0.026],
      [0.032, 0.094, 0.08, 0.004],
    ];
    for (const back of [false, true]) {
      head.sheet(
        flap.length,
        3,
        (r, c) => {
          const [x, y, z, wide] = flap[r];
          const across = (back === side > 0 ? 2 - c : c) - 1;
          return {
            x: x + across * wide,
            y: y - Math.abs(across) * 0.006 - (back ? 0.004 : 0),
            z: side * z,
            tone: blend(TAN, NOSE, back ? 0.5 : 0),
          };
        },
        false
      );
    }
  }
  const whiskers = near ? 22 : 7;
  for (let i = 0; i < whiskers; i++) {
    const across = (i / (whiskers - 1)) * 2 - 1;
    const back = ((i * 7) % 5) / 5;
    tuft(head, near, {
      root: [0.125 - back * 0.045 - Math.abs(across) * 0.02, 0.03, across * 0.03],
      reach: [0.02, -0.026 - 0.007 * ((i * 3) % 4), across * 0.022],
      wide: 0.012,
      tone: COAT,
    });
  }
  for (const side of near ? [1, -1] : []) {
    for (let i = 0; i < 5; i++) {
      tuft(head, near, {
        root: [0.045, 0.098, side * (0.016 + i * 0.008)],
        reach: [0.026, -0.004 - i * 0.003, side * (0.002 + i * 0.002)],
        wide: 0.009,
        tone: COAT,
      });
    }
  }
  return { chest: chest.finish(), head: head.finish() };
}

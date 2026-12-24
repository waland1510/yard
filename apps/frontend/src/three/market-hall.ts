import * as THREE from 'three';
import { lunetteBars, ring, vault } from './arch-work';
import { ironFan } from './iron-fan';
import { gasLantern } from './market-lanterns';
import type { PiazzaArt } from './piazza-art';
import { raisedWord } from './raised-word';
import { INDOORS, type SetKit } from './set-kit';
import type { Point, Shade, StreetKit } from './street-kit';
import { wallClock } from './wall-clock';

const PAINT = 0x1f423b;
const GILT = 0xb0873f;
const SIGN = 0x12302b;

const HALL = { radius: 5.63, spring: 6.39, front: -20, back: -30.4 };
const INNER = 5.42;
const BAY = 2.6;

const DIM = 0.52;
const HAZE = new THREE.Color(0.055, 0.03, 0.034);

const seen = (r: number, g: number, b: number, far: number) =>
  new THREE.Color(r * DIM, g * DIM * 0.92, b * DIM * 0.8).lerp(HAZE, far * 0.5);

const deep = (z: number) => (HALL.front - z) / (HALL.front - HALL.back);

function sideShops(kit: StreetKit, side: -1 | 1) {
  const { front, back, spring } = HALL;
  const x = side * INNER;
  const wall = (colour: Shade, y: number, h: number, near: number, far: number, out: number, top: Shade = colour) => {
    const [from, to] = side < 0 ? [near, far] : [far, near];
    kit.sheet(INDOORS, colour, [x - side * out, y, from], [0, 0, to - from], [0, h, 0], top);
  };
  const bays = Math.floor((front - back) / BAY);
  for (let i = 0; i < bays; i++) {
    const [near, far] = [front - 0.3 - i * BAY, front - 0.3 - (i + 1) * BAY];
    const d = deep((near + far) / 2);
    wall(seen(0.34, 0.2, 0.11, d), 0, spring, near, far, 0, seen(0.46, 0.28, 0.16, d));
    wall(seen(0.04, 0.09, 0.075, d), 0, 3.5, near - 0.1, far + 0.1, 0.03);
    if (kit.fine) {
      kit.at(x - side * 0.05, 0, (near + far) / 2, -side * (Math.PI / 2), () => {
        const outlook = { kind: 'shop', room: [2.2, 3.2, 4, 0.7], panes: [3, 1], light: 0.75, drapes: 0 } as const;
        kit.room(outlook, [0, 0.7, 0], [BAY - 0.64, 1.9]);
      });
    } else wall(seen(1.1, 0.56, 0.2, d), 0.7, 1.9, near - 0.32, far + 0.32, 0.05, seen(2, 1.08, 0.42, d));
    for (const share of [0.33, 0.66]) {
      const at = near + (far - near) * share;
      wall(seen(0.03, 0.07, 0.06, d), 0.7, 1.9, at + 0.04, at - 0.04, 0.07);
    }
    wall(seen(0.62, 0.36, 0.16, d), 4.25, 1.4, near - 0.5, far + 0.5, 0.03, seen(0.42, 0.24, 0.12, d));
    wall(seen(0.05, 0.1, 0.085, d), 3.55, 0.12, near, far, 0.75);
    wall(seen(0.05, 0.1, 0.085, d), 4.42, 0.07, near, far, 0.75);
    for (let k = 0; k < 9; k++) {
      const at = near - (k / 9) * BAY;
      wall(seen(0.05, 0.1, 0.085, d), 3.6, 0.84, at, at - 0.03, 0.75);
    }
  }
}

function nave(set: SetKit) {
  const { kit } = set;
  const { spring, front, back } = HALL;
  const length = front - back;
  const crown = (round: number) => Math.abs(round - 0.5) < 0.31;
  vault(kit, {
    at: [0, spring, front - 0.4],
    radius: INNER,
    length: length - 0.4,
    bays: 4,
    steps: kit.fine ? 24 : 12,
    tone: (round, along) => {
      const low = Math.abs(round - 0.5) * 2;
      if (crown(round)) return seen(0.13 + low * 0.16, 0.075 + low * 0.07, 0.17 + low * 0.03, along);
      return seen(0.62, 0.37, 0.2, along);
    },
  });
  const iron = (d: number) => seen(0.035, 0.07, 0.065, d);
  const [pitch, steps] = kit.fine ? [0.52, 18] : [BAY / 3, 12];
  for (let z = front - 0.7; z > back; z -= pitch) {
    ring(kit, INDOORS, iron(deep(z)), [0, spring, z], [INNER - 0.05, INNER], { steps, soffit: 0.03 });
  }
  for (let i = 1; i < 16; i++) {
    const a = (Math.PI * i) / 16;
    const [px, py] = [Math.cos(a) * (INNER - 0.03), spring + Math.sin(a) * (INNER - 0.03)];
    kit.rod(INDOORS, iron(0.4), [px, py, front - 0.4], [px, py, back], 0.022);
  }
  for (let i = 1; i <= 3; i++) {
    const z = front - i * BAY;
    const d = deep(z);
    ring(kit, INDOORS, seen(0.5, 0.33, 0.17, d), [0, spring, z], [INNER - 0.34, INNER], {
      steps: kit.fine ? 28 : 12,
      soffit: 0.18,
      under: seen(0.75, 0.46, 0.22, d),
    });
    kit.rod(INDOORS, iron(d), [-INNER, spring - 0.6, z], [INNER, spring - 0.6, z], 0.035);
    kit.rod(INDOORS, iron(d), [0, spring - 0.6, z], [0, spring + INNER - 0.3, z], 0.02);
    gasLantern(kit, [0, 4.3, z], 0.9, 1.1);
    for (const side of [-1, 1]) {
      kit.rod(INDOORS, iron(d), [side * INNER * 0.97, 0, z], [side * INNER * 0.97, spring, z], 0.09);
      gasLantern(kit, [side * 4.5, 4.4, z], 0.5, 1.2);
    }
  }
  for (const side of [-1, 1] as const) sideShops(kit, side);
  kit.sheet(
    INDOORS,
    seen(0.34, 0.2, 0.12, 0),
    [-INNER, 0.085, front - 0.2],
    [INNER * 2, 0, 0],
    [0, 0, 0.2 - length],
    seen(0.16, 0.1, 0.075, 1)
  );
  kit.sheet(
    INDOORS,
    seen(0.3, 0.17, 0.1, 0.8),
    [-INNER, 0, back],
    [INNER * 2, 0, 0],
    [0, spring, 0],
    seen(0.1, 0.062, 0.05, 0.8)
  );
  ring(kit, INDOORS, seen(0.1, 0.07, 0.17, 0.5), [0, spring, back + 0.02], [0, INNER], { steps: 18 });
  lunetteBars([INNER, 0], [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2], [0, 1.4, 2.8, 4.2], (a, b) =>
    kit.rod(INDOORS, iron(0.8), [a[0], spring + a[1], back + 0.05], [b[0], spring + b[1], back + 0.05], 0.05)
  );
  for (const x of [-3.5, 0, 3.5]) {
    kit.sheet(INDOORS, seen(0.03, 0.07, 0.06, 0.6), [x - 1.4, 0, back + 0.04], [2.8, 0, 0], [0, 4, 0]);
    if (kit.fine) {
      const outlook = { kind: 'shop', room: [2.6, 3.4, 5, 0.4], panes: [4, 3], light: 1, drapes: 0 } as const;
      kit.room(outlook, [x, 0.4, back + 0.06], [2.4, 2.8]);
    } else
      kit.sheet(
        INDOORS,
        seen(0.95, 0.52, 0.2, 0.6),
        [x - 1.2, 0.4, back + 0.06],
        [2.4, 0, 0],
        [0, 2.8, 0],
        seen(1.4, 0.8, 0.34, 0.6)
      );
    for (const dx of [-0.6, 0, 0.6])
      kit.rod(INDOORS, iron(0.7), [x + dx, 0.4, back + 0.1], [x + dx, 3.2, back + 0.1], 0.03);
  }
}

function gateway(set: SetKit, art: PiazzaArt) {
  const { kit } = set;
  const { radius } = HALL;
  for (const side of [-1, 1]) {
    for (const [dx, dz] of [
      [0, 0.1],
      [0, -0.7],
    ]) {
      const [x, z] = [side * (radius + dx), dz];
      kit.post('iron', PAINT, [x, 0.5, z], 0.13, 4.4);
      if (!kit.fine) continue;
      kit.post('iron', PAINT, [x, 0, z], 0.24, 0.42);
      for (const y of [0.42, 1.2, 4.5]) kit.post('iron', GILT, [x, y, z], 0.17, 0.05);
      kit.box('iron', PAINT, [x, 4.72, z], [0.42, 0.2, 0.42]);
    }
    if (kit.fine) {
      for (let i = 0; i < 9; i++) {
        const [a, b] = [i, i + 1].map((k) => (k / 9) * (Math.PI / 2));
        const on = (t: number): Point => [side * (radius - 1.5 + Math.cos(t) * 1.4), 3.55 + Math.sin(t) * 1.4, 0.1];
        kit.rod('iron', PAINT, on(a), on(b), 0.045);
      }
      ring(kit, 'iron', PAINT, [side * (radius - 0.42), 4.52, 0.12], [0.2, 0.25], { to: Math.PI * 2, steps: 16 });
    }
    gasLantern(kit, [side * 4.72, 4.1, 0.1], 0.66, 0.5);
  }
  kit.box('solid', SIGN, [0, 4.98, -0.1], [11.7, 1.46, 0.4]);
  for (const y of [4.98, 6.36]) kit.box('iron', GILT, [0, y, 0.13], [11.6, 0.045, 0.05]);
  for (const x of [-5.74, 5.74]) kit.box('iron', GILT, [x, 5, 0.13], [0.045, 1.4, 0.05]);
  for (const x of [-5.35, 5.35]) kit.slab('iron', GILT, [x, 5.68, 0.13], [0.22, 0.22, 0.05], [0, 0, Math.PI / 4]);
  raisedWord(kit, art.name, [0, 5.06, 0.115], [10.2, 1.22], 0.12, 0x6a4a1e);
  wallClock(kit, [0, 7.66, 0.12], 1.12, { dial: art.dial, time: [19, 42], rim: PAINT });
  kit.light({ colour: 0xffb866, intensity: 0.5, reach: 9, size: 1 }, [0, 4.3, -2.7]);
  kit.light({ colour: 0xffc27c, intensity: 0.6, reach: 9, size: 1.6, hooded: true }, [0, 7.4, 3]);
}

export function marketHall(set: SetKit, art: PiazzaArt) {
  nave(set);
  set.kit.at(0, 0, HALL.front, 0, () => {
    const { radius, spring } = HALL;
    set.kit.at(0, spring, 0, 0, () => {
      const [rings, hoops] = [
        [2.18, 3.93],
        [3.05, 4.78],
      ];
      ironFan(set, { radius, arch: 0.46, hub: 1.3, ribs: 12, bars: 2, rings, hoops, paint: PAINT, gilt: GILT });
    });
    set.kit.rod('iron', PAINT, [0, spring + radius + 0.2, -0.1], [0, spring + radius + 1.1, -0.1], 0.05);
    set.kit.ball('iron', GILT, [0, spring + radius + 1.2, -0.1], [0.15, 0.17, 0.15]);
    gateway(set, art);
  });
}

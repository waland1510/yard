import * as THREE from 'three';
import { lunetteBars, ring, vault } from './arch-work';
import { chequers } from './hall-floor';
import type { HallLight, Lamplight } from './hall-light';
import { ironFan } from './iron-fan';
import { hallPeople, hallStalls, SHADED } from './market-hall-stalls';
import { gasLantern } from './market-lanterns';
import { type Bay, bayJoinery, bayWindows, type Cafe, cafeJoinery, cafeWindows, type Storeys } from './market-row';
import type { UvRect } from './mesh-batch';
import type { PiazzaArt } from './piazza-art';
import { COUNTERS, type PiazzaShop, ROWS } from './piazza-shops';
import { raisedWord } from './raised-word';
import { INDOORS, type SetKit } from './set-kit';
import type { Point, StreetKit } from './street-kit';
import { wallClock } from './wall-clock';

const PAINT = 0x1f423b;
const GILT = 0xb0873f;
const SIGN = 0x12302b;

const HALL = { radius: 5.63, spring: 6.39, front: -20, back: -30.4 };
const INNER = 5.42;
const MOUTH = -20.24;
const BAYS = 4;
const BAY = (MOUTH - HALL.back) / BAYS;
const ROOF_BAY = 2.6;
export const HALL_FLOOR = 0.085;

const CAFE = 5.5;
const COUNTER = INNER - CAFE / 2;

const DIM = 0.52;
const HAZE = new THREE.Color(0.055, 0.03, 0.034);

const seen = (r: number, g: number, b: number, far: number) =>
  new THREE.Color(r * DIM, g * DIM * 0.92, b * DIM * 0.8).lerp(HAZE, far * 0.5);

const deep = (z: number) => (HALL.front - z) / (HALL.front - HALL.back);

const LANTERNS: readonly Point[] = [1, 2, 3].flatMap((i): Point[] => {
  const z = HALL.front - i * ROOF_BAY;
  return [
    [0, 4.3, z],
    [-4.5, 4.4, z],
    [4.5, 4.4, z],
  ];
});

const LIGHT: HallLight = {
  lamps: LANTERNS,
  even: [0.4, 0.345, 0.32],
  lamp: [1.45, 1.1, 0.72],
  reach: 2.2,
  dusk: { front: HALL.front, deep: 16 },
};

interface Front {
  at: Point;
  yaw: number;
  bay: Bay;
  last: boolean;
}

function fronts({ rows, counters, painted }: PiazzaArt): Front[] {
  const shop = (
    { stock }: PiazzaShop,
    sign: UvRect,
    front: UvRect | undefined,
    storeys: Storeys,
    door: -1 | 1
  ): Bay => ({
    ...storeys,
    upper: painted?.upper,
    door,
    sign,
    stock,
    front,
  });
  const alongside = ([-1, 1] as const).flatMap((side) =>
    Array.from({ length: BAYS }, (_, i): Front => {
      const at = i + (side > 0 ? BAYS : 0);
      const storeys = { wide: BAY, tall: HALL.spring, galleried: true, uppers: [0] };
      return {
        at: [side * INNER, 0, MOUTH - (i + 0.5) * BAY],
        yaw: (-side * Math.PI) / 2,
        bay: shop(ROWS[at], rows[at], painted?.rows[at], storeys, i % 2 === 0 ? 1 : -1),
        last: i === (side > 0 ? 0 : BAYS - 1),
      };
    })
  );
  const across = ([-1, 1] as const).map((side, i): Front => {
    const storeys = { wide: COUNTER, tall: HALL.spring, galleried: false, uppers: [0] };
    return {
      at: [side * (CAFE / 2 + COUNTER / 2), 0, HALL.back],
      yaw: 0,
      bay: shop(COUNTERS[i], counters[i], painted?.counters[i], storeys, side > 0 ? 1 : -1),
      last: true,
    };
  });
  return [...alongside, ...across];
}

function worn(x: number, z: number) {
  let light = 1;
  for (const [[sx, sz], reach] of SHADED) {
    const far = Math.max(Math.abs(x - sx) / reach, Math.abs(z - sz) / (reach * 1.35));
    light *= 1 - 0.62 * THREE.MathUtils.smoothstep(1.25 - far, 0, 0.6);
  }
  return light * (1 - 0.35 * THREE.MathUtils.smoothstep(Math.abs(x), INNER - 1.1, INNER));
}

function roof(kit: StreetKit) {
  const { spring, front, back } = HALL;
  const length = front - back;
  const crown = (round: number) => Math.abs(round - 0.5) < 0.31;
  vault(kit, {
    at: [0, spring, front - 0.2],
    radius: INNER,
    length: length - 0.2,
    bays: 4,
    steps: kit.fine ? 24 : 12,
    tone: (round, along) => {
      const low = Math.abs(round - 0.5) * 2;
      if (crown(round)) return seen(0.13 + low * 0.16, 0.075 + low * 0.07, 0.17 + low * 0.03, along);
      return seen(0.62, 0.37, 0.2, along);
    },
  });
  const iron = (d: number) => seen(0.035, 0.07, 0.065, d);
  const [pitch, steps] = kit.fine ? [0.52, 18] : [ROOF_BAY / 3, 12];
  for (let z = front - 0.7; z > back; z -= pitch) {
    ring(kit, INDOORS, iron(deep(z)), [0, spring, z], [INNER - 0.05, INNER], { steps, soffit: 0.03 });
  }
  for (let i = 1; i < 16; i++) {
    const a = (Math.PI * i) / 16;
    const [px, py] = [Math.cos(a) * (INNER - 0.03), spring + Math.sin(a) * (INNER - 0.03)];
    kit.rod(INDOORS, iron(0.4), [px, py, front - 0.4], [px, py, back], 0.022);
  }
  for (let i = 1; i <= 3; i++) {
    const z = front - i * ROOF_BAY;
    const d = deep(z);
    ring(kit, INDOORS, seen(0.5, 0.33, 0.17, d), [0, spring, z], [INNER - 0.34, INNER], {
      steps: kit.fine ? 28 : 12,
      soffit: 0.18,
      under: seen(0.75, 0.46, 0.22, d),
    });
    kit.rod(INDOORS, iron(d), [-INNER, spring - 0.6, z], [INNER, spring - 0.6, z], 0.035);
    kit.rod(INDOORS, iron(d), [0, spring - 0.6, z], [0, spring + INNER - 0.3, z], 0.02);
  }
  ring(kit, INDOORS, seen(0.1, 0.07, 0.17, 0.5), [0, spring, back + 0.02], [0, INNER], { steps: 18 });
  lunetteBars([INNER, 0], [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2], [0, 1.4, 2.8, 4.2], (a, b) =>
    kit.rod(INDOORS, iron(0.8), [a[0], spring + a[1], back + 0.05], [b[0], spring + b[1], back + 0.05], 0.05)
  );
}

function nave({ kit }: SetKit, art: PiazzaArt, { room, people }: Lamplight) {
  const all = fronts(art);
  const cafe: Cafe = {
    wide: CAFE,
    tall: HALL.spring,
    galleried: false,
    uppers: [-1.5, 1.5],
    sign: art.cafe,
    front: art.painted?.cafe,
    upper: art.painted?.upper,
  };
  room.draw(kit, LIGHT, (own) => {
    for (const { at, yaw, bay, last } of all) own.at(...at, yaw, () => bayJoinery(own, bay, last));
    own.at(0, 0, HALL.back, 0, () => cafeJoinery(own, cafe));
    chequers(own, 'solid', {
      from: [-INNER, HALL_FLOOR, HALL.front - 0.02],
      wide: INNER * 2,
      deep: HALL.front - 0.02 - HALL.back,
      tile: kit.fine ? 0.62 : 1.1,
      colours: [0x8f8371, 0x7b6f60, 0x9b8f7c, 0x857968, 0x746a5c],
      light: worn,
    });
    hallStalls(own, HALL_FLOOR);
  });
  for (const { at, yaw, bay } of all) kit.at(...at, yaw, () => bayWindows(kit, bay));
  kit.at(0, 0, HALL.back, 0, () => cafeWindows(kit, cafe));
  if (kit.fine) hallPeople(kit, people, LIGHT, HALL_FLOOR);
  roof(kit);
  for (const at of LANTERNS) gasLantern(kit, at, at[0] ? 0.5 : 0.9, at[0] ? 1.2 : 1.1);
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
  kit.at(0, 0, -0.31, Math.PI, () => kit.pane(art.farewell, 0, 5.2, 0, 8.6, 1));
  const clock = { dial: art.dial, time: [19, 42], rim: PAINT } as const;
  wallClock(kit, [0, 7.66, 0.12], 1.12, clock);
  kit.at(0, 0, 0, Math.PI, () => wallClock(kit, [0, 7.66, 0.12], 1.12, clock));
  kit.light({ colour: 0xffb866, intensity: 0.5, reach: 9, size: 1 }, [0, 4.3, -2.7]);
  kit.light({ colour: 0xffc27c, intensity: 0.6, reach: 9, size: 1.6, hooded: true }, [0, 7.4, 3]);
}

export function marketHall(set: SetKit, art: PiazzaArt, lamplight: Lamplight) {
  nave(set, art, lamplight);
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

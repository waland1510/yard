import * as THREE from 'three';
import { DISC, DRUM } from './front-shapes';
import { INDOORS, type SetKit } from './set-kit';
import { DOME, type StreetKit } from './street-kit';

const DIM = 0.6;
const tone = (r: number, g: number, b: number) => new THREE.Color(r, g, b).multiplyScalar(DIM);
const COATS = [
  tone(0.02, 0.018, 0.022),
  tone(0.13, 0.03, 0.03),
  tone(0.03, 0.045, 0.07),
  tone(0.16, 0.12, 0.08),
  tone(0.05, 0.06, 0.035),
];
const SKINS = [tone(0.52, 0.32, 0.2), tone(0.3, 0.17, 0.1), tone(0.6, 0.4, 0.27)];
const HAIR = [tone(0.03, 0.025, 0.025), tone(0.07, 0.045, 0.03), tone(0.2, 0.19, 0.18)];
const BALL = new THREE.SphereGeometry(1, 10, 7);

function diner(kit: StreetKit, x: number, z: number, lean: number) {
  const dice = kit.extra;
  const coat = COATS[Math.floor(dice() * COATS.length)];
  const tall = 1.12 + dice() * 0.08;
  kit.shape(BALL, INDOORS, coat, [x, tall - 0.34, z], [0.21, 0.31, 0.14], [0, 0, lean * 0.12]);
  kit.shape(BALL, INDOORS, coat, [x - lean * 0.17, tall - 0.3, z + 0.12], [0.07, 0.17, 0.07], [0.7, 0, lean * 0.5]);
  kit.shape(
    BALL,
    INDOORS,
    SKINS[Math.floor(dice() * SKINS.length)],
    [x - lean * 0.03, tall + 0.09, z + 0.01],
    [0.085, 0.112, 0.095]
  );
  kit.shape(
    DOME,
    INDOORS,
    HAIR[Math.floor(dice() * HAIR.length)],
    [x - lean * 0.02, tall + 0.1, z - 0.01],
    [0.098, 0.12, 0.108],
    [-0.25, 0, lean * 0.2]
  );
}

function laidTable(kit: StreetKit, x: number, z: number, r: number) {
  kit.shape(DRUM, INDOORS, tone(0.46, 0.35, 0.25), [x, 0.36, z], [r, 0.38, r]);
  kit.shape(DISC, INDOORS, tone(0.86, 0.72, 0.54), [x, 0.745, z], [r, r, 1], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) {
    const angle = i * 1.26 + 0.3;
    const [px, pz] = [x + Math.cos(angle) * r * 0.55, z + Math.sin(angle) * r * 0.55];
    const dish = [
      tone(0.5, 0.2, 0.07),
      tone(0.34, 0.36, 0.12),
      tone(0.95, 0.86, 0.7),
      tone(0.6, 0.34, 0.1),
      tone(0.42, 0.1, 0.06),
    ][i];
    kit.shape(DISC, INDOORS, tone(0.98, 0.92, 0.82), [px, 0.77, pz], [0.12, 0.12, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(BALL, INDOORS, dish, [px, 0.775, pz], [0.085, 0.045, 0.085]);
  }
  kit.shape(BALL, INDOORS, tone(0.2, 0.3, 0.34), [x + r * 0.12, 0.84, z], [0.08, 0.075, 0.08]);
}

export function diningRoom({ kit, glaze }: SetKit, x: number, w: number, foot: number, top: number) {
  const deep = 3.6;
  const [left, right, high] = [x - w / 2 - 0.25, x + w / 2 + 0.25, 3.04];
  const [dado, foot1, head] = [tone(0.24, 0.045, 0.03), tone(0.5, 0.27, 0.12), tone(0.95, 0.6, 0.3)];
  const wide = right - left;
  kit.sheet(INDOORS, dado, [left, 0.1, -deep], [wide, 0, 0], [0, 1, 0], tone(0.36, 0.07, 0.04));
  kit.sheet(INDOORS, foot1, [left, 1.1, -deep], [wide, 0, 0], [0, high - 1.1, 0], head);
  kit.sheet(INDOORS, tone(0.62, 0.4, 0.14), [left, 1.08, -deep + 0.01], [wide, 0, 0], [0, 0.06, 0]);
  for (const side of [-1, 1]) {
    const run = side < 0 ? -deep : deep;
    const from = side < 0 ? 0 : -deep;
    const at = side < 0 ? left : right;
    kit.sheet(INDOORS, dado, [at, 0.1, from], [0, 0, run], [0, 1, 0]);
    kit.sheet(INDOORS, tone(0.4, 0.21, 0.1), [at, 1.1, from], [0, 0, run], [0, high - 1.1, 0], tone(0.78, 0.48, 0.24));
  }
  kit.sheet(INDOORS, tone(0.34, 0.2, 0.12), [left, high, -deep], [wide, 0, 0], [0, 0, deep], tone(0.16, 0.08, 0.05));
  kit.sheet(INDOORS, tone(0.12, 0.05, 0.035), [left, 0.1, 0], [wide, 0, 0], [0, 0, -deep], tone(0.24, 0.1, 0.06));

  const mark = x + (kit.extra() - 0.5) * w * 0.4;
  kit.shape(DISC, INDOORS, tone(0.9, 0.62, 0.2), [mark, 2.02, -deep + 0.04], [0.56, 0.56, 1]);
  kit.shape(DISC, INDOORS, tone(0.42, 0.05, 0.035), [mark, 2.02, -deep + 0.05], [0.47, 0.47, 1]);
  kit.shape(DISC, INDOORS, tone(0.82, 0.54, 0.18), [mark, 2.02, -deep + 0.06], [0.24, 0.3, 1]);
  const tank = x + (mark < x ? 1 : -1) * w * 0.33;
  kit.sheet(
    INDOORS,
    tone(0.06, 0.3, 0.32),
    [tank - 0.6, 1.16, -deep + 0.4],
    [1.2, 0, 0],
    [0, 0.7, 0],
    tone(0.22, 0.78, 0.74)
  );
  kit.sheet(INDOORS, tone(0.03, 0.02, 0.02), [tank - 0.64, 1.86, -deep + 0.41], [1.28, 0, 0], [0, 0.08, 0]);
  for (let i = 0; i < 6; i++) {
    kit.shape(
      BALL,
      INDOORS,
      tone(1, 0.36, 0.08),
      [tank - 0.48 + kit.extra() * 0.96, 1.28 + kit.extra() * 0.46, -deep + 0.43],
      [0.07, 0.03, 0.02]
    );
  }
  const tables = Math.max(1, Math.round(w / 1.9));
  for (let i = 0; i < tables; i++) {
    const at = x + ((i + 0.5) / tables - 0.5) * w * 0.94;
    const z = -1.15 - (i % 2) * 0.7;
    const r = 0.56;
    diner(kit, at - 0.3, z - r - 0.12, 0.6);
    diner(kit, at + 0.32, z - r - 0.1, -0.6);
    laidTable(kit, at, z, r);
    diner(kit, at - r - 0.2, z - 0.05, -1);
    diner(kit, at + r + 0.2, z + 0.05, 1);
    kit.sheet(INDOORS, tone(0.03, 0.02, 0.02), [at - 0.008, 2.3, z], [0.016, 0, 0], [0, high - 2.3, 0]);
    kit.shape(DOME, INDOORS, tone(2.2, 0.4, 0.1), [at, 2.14, z], [0.27, 0.2, 0.27]);
    kit.shape(DISC, INDOORS, tone(4, 2.5, 1.1), [at, 2.13, z], [0.24, 0.24, 1], [Math.PI / 2, 0, 0]);
  }
  glaze([x, foot, 0.02], [w, top - foot]);
}

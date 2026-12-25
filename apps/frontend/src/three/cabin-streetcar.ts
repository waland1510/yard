import * as THREE from 'three';
import { cropped, Stowaway } from './cabin-city-props';
import { Pane } from './cabin-glass';
import { type CabinInside, type CabinTrip, openedPanel, printed, roundedOpening, seal } from './cabin-inside';
import { CabinKit, cabinLight, type Spot } from './cabin-kit';
import { paintTexture } from './canvas-textures';

const RED = 0xb3202a;
const CREAM = 0xf1e6cc;
const CHARCOAL = 0x2b2e33;
const STEEL = 0xb9bec2;
const FRONT = -1.25;
const WINDOW = [-1.2, -0.32, 1.2, 0.32] as const;
const BOARD = 0.46;
const SHEET = [1024, 512] as const;
const BAR = { y: 0.63, z: -0.98 };
const STRAPS = [-1.08, -0.9, 0.9, 1.08] as const;

const metal = { stuff: 'metal', gloss: 0.85 } as const;
const plastic = { gloss: 0.35 } as const;

function notices(place: string, hushed: boolean) {
  return paintTexture(...SHEET, (ctx) => {
    ctx.fillStyle = '#120d08';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffb02e';
    const face = '"DIN Condensed", "Arial Narrow", "Helvetica Neue", sans-serif';
    ctx.font = `700 96px ${face}`;
    ctx.fillText(hushed ? 'NOT IN SERVICE' : `501  ${place.toUpperCase()}`, 512, 70, 980);
    ctx.font = `700 92px ${face}`;
    ctx.fillText('THERE IN 2 MIN', 256, 196, 480);
    ctx.fillText('STILL 2 MIN', 768, 196, 480);
    ctx.fillStyle = '#fff6d8';
    ctx.fillRect(0, 256, 512, 256);
    ctx.fillStyle = '#b3202a';
    ctx.fillRect(0, 256, 512, 22);
    ctx.fillStyle = '#1f2226';
    ctx.font = `800 66px ${face}`;
    ctx.fillText('PLEASE MOVE BACK', 256, 336, 470);
    ctx.font = `500 54px ${face}`;
    ctx.fillText('No. Further back.', 256, 410, 470);
    ctx.fillText('Lovely. Now wait.', 256, 468, 470);
  });
}

function shell(kit: CabinKit) {
  const opening = roundedOpening(WINDOW, 0.2);
  kit.shape(openedPanel([-1.65, -0.5, 1.65, 0.85], [opening], 0.05), CREAM, [0, 0, FRONT], { gloss: 0.5 });
  kit.shape(seal(opening, 0.024), 0x131416, [0, 0, FRONT + 0.05], { stuff: 'rubber', gloss: 0.3 });
  for (const side of [-1, 1]) {
    kit.shape(
      openedPanel([-1.5, -1.2, 1.4, 0.8], [roundedOpening([-0.9, -0.3, 0.8, 0.42], 0.14)], 0.05),
      CREAM,
      [side * 1.42, 0, 0],
      { gloss: 0.5 },
      [0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0],
      [side > 0 ? 1 : -1, 1, 1]
    );
    kit.block([0.03, 0.62, 2.6], RED, [side * 1.38, -0.78, -0.2], { gloss: 0.6 });
    kit.pipe(
      [
        [side * 1.12, -1.2, FRONT + 0.42],
        [side * 1.12, 0.6, FRONT + 0.42],
        [side * 1.04, 0.69, FRONT + 0.5],
        [side * 0.9, 0.7, FRONT + 0.62],
      ],
      0.02,
      STEEL,
      metal
    );
  }
  kit.block([2.8, 0.03, 1.7], 0xf7f2e4, [0, 0.8, -0.45], { gloss: 0.25 });
  kit.block([0.24, 0.02, 1.4], 0x9da3a6, [0, 0.782, -0.4], metal);
  kit.pipe(
    [
      [-1.36, BAR.y, BAR.z],
      [1.36, BAR.y, BAR.z],
    ],
    0.014,
    STEEL,
    metal
  );
  kit.block([1.56, 0.19, 0.09], CHARCOAL, [0, BOARD, FRONT + 0.1], plastic, [0.12, 0, 0], 0.02);
}

function dash(kit: CabinKit) {
  kit.block(
    [2.8, 0.08, 0.42],
    CHARCOAL,
    [0, -0.43, FRONT + 0.23],
    { stuff: 'rubber', gloss: 0.25 },
    [0.08, 0, 0],
    0.03
  );
  kit.block([2.8, 0.5, 0.05], RED, [0, -0.73, FRONT + 0.42], { gloss: 0.7 }, [-0.16, 0, 0], 0.012);
  kit.block([2.8, 0.045, 0.02], CREAM, [0, -0.66, FRONT + 0.452], { gloss: 0.6 }, [-0.16, 0, 0], 0.004);
  kit.block([0.46, 0.13, 0.1], 0x17191c, [0.44, -0.34, FRONT + 0.3], plastic, [-0.3, 0, 0], 0.02);
  const lever: Spot = [-0.18, -0.4, FRONT + 0.36];
  kit.shape(new THREE.CylinderGeometry(0.075, 0.085, 0.05, 26), 0x17191c, [lever[0], lever[1], lever[2]], plastic);
  kit.pipe([lever, [-0.18, -0.28, FRONT + 0.42]], 0.013, STEEL, metal, 10);
  kit.shape(new THREE.SphereGeometry(0.034, 18, 12), RED, [-0.18, -0.265, FRONT + 0.425], { gloss: 0.85 });
  for (const [i, colour] of [0x2f9e6b, 0xe0a22c, 0xb3202a].entries())
    kit.shape(
      new THREE.CylinderGeometry(0.022, 0.022, 0.02, 18),
      colour,
      [0.02 + i * 0.065, -0.383, FRONT + 0.36],
      { gloss: 0.8 },
      [0.08, 0, 0]
    );
  const cup: Spot = [0.92, -0.31, FRONT + 0.27];
  kit.shape(new THREE.CylinderGeometry(0.052, 0.038, 0.15, 24), 0x7b4a2a, cup, { gloss: 0.25 });
  kit.shape(new THREE.CylinderGeometry(0.0505, 0.0465, 0.05, 24), CREAM, [cup[0], cup[1] + 0.005, cup[2]], plastic);
  kit.shape(new THREE.CylinderGeometry(0.05, 0.055, 0.02, 24), 0x3c2415, [cup[0], cup[1] + 0.083, cup[2]], plastic);
}

function strap(kit: CabinKit) {
  kit.block([0.028, 0.15, 0.007], RED, [0, -0.075, 0], { stuff: 'hide', gloss: 0.4 }, undefined, 0.003);
  kit.shape(new THREE.TorusGeometry(0.045, 0.0085, 10, 26), CREAM, [0, -0.19, 0], { gloss: 0.7 });
}

export function streetcarInside({ place, hushed, raining, steady }: CabinTrip): CabinInside {
  const lamp = { reach: 1.15, colour: 0xffe3b0, power: 0.8 };
  const light = cabinLight([
    { ...lamp, at: [-0.75, 0.62, -0.6] },
    { ...lamp, at: [0.75, 0.62, -0.6] },
    { at: [0.44, -0.3, FRONT + 0.42], reach: 0.25, colour: 0xffb02e, power: 0.22 },
  ]);
  const kit = new CabinKit();
  shell(kit);
  dash(kit);
  for (const x of [-0.62, 0.62]) kit.glow(new THREE.BoxGeometry(0.5, 0.012, 0.09), 0xffe8bf, 1.5, [x, 0.782, -0.72]);
  const group = new THREE.Group();
  group.add(...kit.raise(light));

  const straps = STRAPS.map((x) => {
    const own = new CabinKit();
    strap(own);
    const hung = new THREE.Group();
    hung.position.set(x, BAR.y, BAR.z);
    hung.add(...own.raise(light));
    return hung;
  });
  const mascot = new Stowaway(light, [-0.5, -0.385, FRONT + 0.24], { size: 0.62, turn: Math.PI - 0.35 });
  group.add(...straps, mascot.group);

  const sheet = notices(place, hushed);
  const led = (x: number, y: number, w: number, h: number) => [x, y, w, h] as const;
  const board = printed(
    sheet,
    cropped(new THREE.PlaneGeometry(1.48, 0.148), led(0, 10, 1024, 112), SHEET),
    [0, BOARD, FRONT + 0.1465],
    [0.12, 0, 0],
    1.5
  );
  const [promise, excuse] = [10, 522].map((x) =>
    printed(
      sheet,
      cropped(new THREE.PlaneGeometry(0.42, 0.095), led(x, 142, 492, 110), SHEET),
      [0.44, -0.3245, FRONT + 0.3485],
      [-0.3, 0, 0],
      1.5
    )
  );
  excuse.mesh.visible = false;
  const plea = printed(
    sheet,
    cropped(new THREE.PlaneGeometry(0.3, 0.15), led(0, 256, 512, 256), SHEET),
    [-0.9, -0.33, FRONT + 0.3],
    [-0.3, 0.16, 0.03],
    1
  );
  group.add(board.mesh, promise.mesh, excuse.mesh, plea.mesh);

  const [x0, y0, x1, y1] = WINDOW;
  const z = FRONT + 0.02;
  const corners: ConstructorParameters<typeof Pane>[0] = [
    [x0, y0, z],
    [x1, y0, z],
    [x1, y1, z],
    [x0, y1, z],
  ];
  const pane = new Pane(corners, light, { raining, steady });
  group.add(pane.mesh);

  return {
    group,
    light,
    prints: [board.material, promise.material, excuse.material, plea.material],
    sheets: [sheet],
    depth: 1.4,
    roll: [0.009, 1.9],
    tick: (seconds, arrived) => {
      pane.tick(seconds);
      promise.mesh.visible = arrived === null;
      excuse.mesh.visible = arrived !== null;
      const t = steady ? 0 : seconds;
      for (const [i, hung] of straps.entries()) {
        hung.rotation.set(Math.sin(t * 3.3 + i * 0.4) * 0.12, 0, Math.sin(t * 2.6 + i * 0.7) * 0.16);
      }
      mascot.head.rotation.set(Math.sin(t * 11) * 0.13, Math.sin(t * 4.1) * 0.2, Math.sin(t * 7.3) * 0.12);
      mascot.arm.rotation.set(1.5 + Math.sin(t * 5) * 0.3, 0, 0);
    },
  };
}

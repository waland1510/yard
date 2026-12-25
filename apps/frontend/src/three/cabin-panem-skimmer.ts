import * as THREE from 'three';
import { Pane } from './cabin-glass';
import { type CabinInside, type CabinTrip, openedPanel, printed, roundedOpening, seal } from './cabin-inside';
import { CabinKit, cabinLight, type Spot } from './cabin-kit';
import { paintTexture } from './canvas-textures';

const BOTTLE = 0x1d5a48;
const CREAM = 0xe8dabb;
const WALNUT = 0x6e4224;
const COPPER = 0xcf7f48;
const CORAL = 0xd9573a;
const FRONT = -1.2;
const PANES = [
  [-1.16, -0.34, -0.04, 0.5],
  [0.04, -0.34, 1.16, 0.5],
] as const;
const DIALS = [
  { x: -0.62, size: 0.085 },
  { x: -0.36, size: 0.11 },
  { x: -0.1, size: 0.085 },
] as const;

const metal = { stuff: 'metal', gloss: 0.85 } as const;
const wood = { stuff: 'wood', gloss: 0.55 } as const;
const hide = { stuff: 'hide', gloss: 0.35 } as const;

function board(place: string, hushed: boolean) {
  return paintTexture(1024, 256, (ctx) => {
    ctx.fillStyle = '#0f3a33';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#e6b45c';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 1004, 108);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe3a6';
    const face = '"Gill Sans", "Gill Sans MT", Futura, "Helvetica Neue", sans-serif';
    ctx.font = `600 68px ${face}`;
    ctx.fillText(hushed ? 'PRIVATE PARTY' : place, 512, 68, 940);
    ['DRAUGHT', 'APPLAUSE', 'BRUNCH'].forEach((word, i) => {
      const x = 90 + i * 180;
      ctx.fillStyle = '#f3e7cb';
      ctx.beginPath();
      ctx.arc(x, 192, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2b2019';
      ctx.lineWidth = 3;
      for (let k = 0; k <= 10; k++) {
        const turn = Math.PI * (0.8 + k * 0.14);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(turn) * 46, 192 + Math.sin(turn) * 46);
        ctx.lineTo(x + Math.cos(turn) * 57, 192 + Math.sin(turn) * 57);
        ctx.stroke();
      }
      ctx.strokeStyle = '#d9573a';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(x, 192, 52, Math.PI * 1.95, Math.PI * 2.2);
      ctx.stroke();
      ctx.fillStyle = '#2b2019';
      ctx.font = `700 17px ${face}`;
      ctx.fillText(word, x, 222, 90);
    });
  });
}

function crop(shape: THREE.BufferGeometry, x: number, y: number, w: number, h: number) {
  const { uv } = shape.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (x + uv.getX(i) * w) / 1024, 1 - (y + (1 - uv.getY(i)) * h) / 256);
  }
  return shape;
}

function shellOf(kit: CabinKit) {
  const openings = PANES.map((pane) => roundedOpening(pane, 0.16));
  kit.shape(openedPanel([-1.6, -0.46, 1.6, 0.8], openings, 0.05), BOTTLE, [0, 0, FRONT], { gloss: 0.6 });
  for (const opening of openings) {
    kit.shape(seal(opening, 0.018), COPPER, [0, 0, FRONT + 0.05], metal);
    kit.shape(seal(opening, 0.008), 0x101012, [0, 0, FRONT + 0.068], { stuff: 'rubber', gloss: 0.3 });
  }
  for (const side of [-1, 1]) {
    kit.shape(
      openedPanel([-1.5, -1.2, 1.4, 0.75], [roundedOpening([-0.95, -0.3, 0.7, 0.44], 0.16)], 0.05),
      BOTTLE,
      [side * 1.38, 0, 0],
      { gloss: 0.6 },
      [0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0],
      [side > 0 ? 1 : -1, 1, 1]
    );
    kit.pipe(
      [
        [side * 1.3, -0.44, FRONT + 0.1],
        [side * 1.3, -0.44, 0.5],
      ],
      0.022,
      COPPER,
      metal
    );
  }
  for (let i = 0; i < 14; i++) {
    const x = -1.365 + i * 0.21;
    kit.block(
      [0.21, 0.02, 1.5],
      i % 2 ? CREAM : CORAL,
      [x, 0.74, -0.45],
      { stuff: 'cloth', gloss: 0.04 },
      [0.05, 0, 0]
    );
    kit.shape(new THREE.CircleGeometry(0.105, 12, Math.PI, Math.PI), i % 2 ? CREAM : CORAL, [x, 0.715, FRONT + 0.12], {
      stuff: 'cloth',
      gloss: 0.04,
    });
  }
}

function dash(kit: CabinKit) {
  kit.block([2.7, 0.07, 0.36], WALNUT, [0, -0.44, FRONT + 0.2], wood, [0.06, 0, 0], 0.03);
  kit.block([2.7, 0.44, 0.05], WALNUT, [0, -0.68, FRONT + 0.36], wood, [-0.22, 0, 0], 0.012);
  for (const y of [-0.5, -0.86]) kit.block([2.7, 0.014, 0.02], COPPER, [0, y, FRONT + 0.4 - (y + 0.5) * -0.2], metal);
  for (const { x, size } of DIALS) {
    kit.shape(new THREE.TorusGeometry(size, 0.013, 10, 30), COPPER, [x, -0.62, FRONT + 0.405], metal, [-0.22, 0, 0]);
  }
  for (const [i, x] of [0.92, 1.02, 1.12].entries()) {
    kit.pipe(
      [
        [x, -0.56, FRONT + 0.38],
        [x, -0.46, FRONT + 0.46 + i * 0.03],
      ],
      0.008,
      COPPER,
      metal,
      8
    );
    kit.shape(
      new THREE.SphereGeometry(0.024, 14, 10),
      [CORAL, CREAM, 0xf0a32e][i],
      [x, -0.45, FRONT + 0.47 + i * 0.03],
      {
        gloss: 0.8,
      }
    );
  }
  const pot: Spot = [-1.0, -0.33, FRONT + 0.22];
  kit.shape(new THREE.CylinderGeometry(0.07, 0.05, 0.1, 18), CORAL, pot, { gloss: 0.4 });
  for (let i = 0; i < 9; i++) {
    const turn = i * 2.4;
    const reach = 0.03 + (i % 3) * 0.02;
    const at: Spot = [pot[0] + Math.cos(turn) * reach, pot[1] + 0.11 + (i % 2) * 0.03, pot[2] + Math.sin(turn) * reach];
    kit.shape(
      new THREE.SphereGeometry(0.026, 10, 8),
      i % 3 ? 0xf0a32e : 0xf6c65a,
      at,
      { stuff: 'cloth' },
      [0, 0, 0],
      [1, 0.7, 1]
    );
    kit.pipe([[pot[0], pot[1] + 0.04, pot[2]], at], 0.004, 0x3f6b4c, {}, 5);
  }
}

function helm(kit: CabinKit) {
  const spokes = 8;
  kit.shape(new THREE.TorusGeometry(0.2, 0.017, 12, 44), WALNUT, [0, 0, 0], wood);
  kit.shape(new THREE.TorusGeometry(0.15, 0.007, 8, 36), COPPER, [0, 0, 0.012], metal);
  for (let i = 0; i < spokes; i++) {
    const turn = (i / spokes) * Math.PI * 2;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    kit.pipe(
      [
        [c * 0.03, s * 0.03, 0],
        [c * 0.255, s * 0.255, 0],
      ],
      0.0095,
      WALNUT,
      wood,
      8
    );
    kit.shape(new THREE.SphereGeometry(0.016, 10, 8), COPPER, [c * 0.262, s * 0.262, 0], metal);
  }
  kit.shape(new THREE.SphereGeometry(0.04, 16, 12), COPPER, [0, 0, 0.01], metal, [0, 0, 0], [1, 1, 0.6]);
}

/** The Skimmer's wheelhouse. */
export function skimmerInside({ place, hushed, raining, steady }: CabinTrip): CabinInside {
  const lamp = { reach: 0.9, colour: 0xffcf8c, power: 0.5 };
  const light = cabinLight([
    { ...lamp, at: [-0.7, 0.55, -0.75] },
    { ...lamp, at: [0.7, 0.55, -0.75] },
    { at: [-0.36, -0.52, -0.7], reach: 0.3, colour: 0xffb458, power: 0.3 },
  ]);
  const kit = new CabinKit();
  shellOf(kit);
  dash(kit);
  for (const x of [-0.7, 0.7]) {
    kit.shape(new THREE.CylinderGeometry(0.03, 0.06, 0.05, 16), COPPER, [x, 0.66, -0.75], metal);
    kit.glow(new THREE.SphereGeometry(0.045, 16, 12), 0xffd694, 2.2, [x, 0.615, -0.75]);
  }
  kit.pipe(
    [
      [0.42, -0.56, FRONT + 0.36],
      [0.42, -0.52, FRONT + 0.5],
    ],
    0.026,
    COPPER,
    metal
  );
  kit.block([0.86, 0.13, 0.04], WALNUT, [0, 0.585, FRONT + 0.12], wood, [0.1, 0, 0], 0.014);
  kit.block([0.5, 0.05, 0.3], BOTTLE, [0.42, -0.98, -0.35], hide);

  const group = new THREE.Group();
  group.add(...kit.raise(light));
  const wheel = new CabinKit();
  helm(wheel);
  const helmsman = new THREE.Group();
  helmsman.position.set(0.42, -0.5, FRONT + 0.52);
  helmsman.rotation.x = -0.32;
  const turning = new THREE.Group();
  turning.add(...wheel.raise(light));
  helmsman.add(turning);
  group.add(helmsman);

  const sheet = board(place, hushed);
  const title = printed(
    sheet,
    crop(new THREE.PlaneGeometry(0.8, 0.1), 0, 0, 1024, 128),
    [0, 0.585, FRONT + 0.1415],
    [0.1, 0, 0],
    1
  );
  const dials = DIALS.map(({ x, size }, i) =>
    printed(
      sheet,
      crop(new THREE.CircleGeometry(size, 28), 28 + i * 180, 130, 124, 124),
      [x, -0.62, FRONT + 0.402],
      [-0.22, 0, 0],
      1.1
    )
  );
  const needles = DIALS.map(({ x, size }) => {
    const needle = new THREE.Mesh(
      new THREE.PlaneGeometry(0.006, size * 0.8).translate(0, size * 0.32, 0),
      new THREE.MeshBasicMaterial({ color: 0xb03018, fog: false })
    );
    needle.position.set(x, -0.62, FRONT + 0.409);
    needle.rotation.x = -0.22;
    return needle;
  });
  group.add(title.mesh, ...dials.map(({ mesh }) => mesh), ...needles);
  const panes = PANES.map(([x0, y0, x1, y1]) => {
    const z = FRONT + 0.02;
    return new Pane(
      [
        [x0, y0, z],
        [x1, y0, z],
        [x1, y1, z],
        [x0, y1, z],
      ],
      light,
      { raining, steady }
    );
  });
  group.add(...panes.map(({ mesh }) => mesh));

  return {
    group,
    light,
    prints: [title.material, ...dials.map(({ material }) => material)],
    sheets: [sheet],
    depth: 1.32,
    roll: [0.012, 2.4],
    tick: (seconds) => {
      const t = steady ? 0 : seconds;
      for (const pane of panes) pane.tick(seconds);
      turning.rotation.z = Math.sin(t * 1.6) * 0.32;
      for (const [i, needle] of needles.entries()) {
        needle.rotation.z = 1.1 - Math.min(1, 0.2 + t * (0.3 + i * 0.12)) * 1.9 + Math.sin(t * (6 + i * 2)) * 0.05;
      }
    },
  };
}

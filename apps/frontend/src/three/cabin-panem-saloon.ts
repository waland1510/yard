import * as THREE from 'three';
import { Pane } from './cabin-glass';
import { type CabinInside, type CabinTrip, openedPanel, printed, roundedOpening, seal } from './cabin-inside';
import { CabinKit, cabinLight, type Spot } from './cabin-kit';
import { paintTexture } from './canvas-textures';

const WALNUT = 0x6b3d20;
const BURR = 0x8a5430;
const BOTTLE = 0x1d5a48;
const COPPER = 0xd08a4e;
const LINEN = 0xf0e6cf;
const CORAL = 0xd9573a;
const SAFFRON = 0xf0a32e;
const FRONT = -1.75;
const WINDOW = [-0.92, -0.38, 0.92, 0.56] as const;
const TABLE = { x: 0.92, y: -0.52, z: -1.12, half: 0.4 };

const metal = { stuff: 'metal', gloss: 0.85 } as const;
const wood = { stuff: 'wood', gloss: 0.6 } as const;
const cloth = { stuff: 'cloth', gloss: 0.05 } as const;
const china = { gloss: 0.7 } as const;

function menu() {
  return paintTexture(256, 384, (ctx) => {
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(0, 0, 256, 384);
    ctx.strokeStyle = '#b06a34';
    ctx.lineWidth = 5;
    ctx.strokeRect(12, 12, 232, 360);
    ctx.fillStyle = '#1d5a48';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const face = '"Gill Sans", Futura, "Helvetica Neue", sans-serif';
    ctx.font = `700 42px ${face}`;
    ctx.fillText('MENU', 128, 62);
    ctx.font = `500 23px ${face}`;
    ['Cake', 'Smaller cake', 'Cake (tall)', 'Soup, if you must'].forEach((line, i) => {
      ctx.fillText(line, 128, 132 + i * 50, 210);
    });
    ctx.font = `italic 500 18px ${face}`;
    ctx.fillText('Hats dine free', 128, 340);
  });
}

function carriage(kit: CabinKit) {
  const opening = roundedOpening(WINDOW, 0.34);
  kit.shape(openedPanel([-1.7, -1.5, 1.7, 1.1], [opening], 0.06), WALNUT, [0, 0, FRONT], wood);
  kit.shape(seal(opening, 0.03), COPPER, [0, 0, FRONT + 0.06], metal);
  kit.shape(seal(opening, 0.012), 0x0e0d0c, [0, 0, FRONT + 0.02], { stuff: 'rubber', gloss: 0.3 });
  for (const side of [-1, 1]) {
    kit.block([0.06, 2.6, 2.6], WALNUT, [side * 1.5, -0.2, -0.5], wood);
    kit.block([0.03, 0.03, 2.5], COPPER, [side * 1.46, -0.3, -0.5], metal);
    kit.block([0.02, 0.62, 0.9], BURR, [side * 1.465, -0.7, -1.1], wood, undefined, 0.008);
    const cove = new THREE.CylinderGeometry(0.5, 0.5, 2.6, 18, 1, true, 0, Math.PI / 2);
    kit.shape(cove, LINEN, [side * 1.0, 0.45, -0.5], { gloss: 0.2 }, [Math.PI / 2, 0, 0], [side, 1, -1]);
    for (let i = 0; i < 5; i++) {
      const x = side * (0.98 + i * 0.055);
      kit.pipe(
        [
          [x, 0.72, FRONT + 0.16],
          [x + side * 0.02, 0.2, FRONT + 0.17 + (i % 2) * 0.03],
          [x + side * 0.12, -0.12, FRONT + 0.16],
          [x + side * 0.08, -0.5, FRONT + 0.16 + (i % 2) * 0.03],
        ],
        0.038,
        i % 2 ? 0x17483a : BOTTLE,
        cloth,
        10
      );
    }
    kit.shape(new THREE.TorusGeometry(0.15, 0.018, 8, 24), SAFFRON, [side * 1.2, -0.13, FRONT + 0.17], cloth, [
      Math.PI / 2 - 0.2,
      0,
      0,
    ]);
  }
  kit.block([2.3, 0.02, 2.6], LINEN, [0, 0.95, -0.5], { gloss: 0.2 });
  kit.block([2.6, 0.16, 0.05], BURR, [0, 0.74, FRONT + 0.1], wood, undefined, 0.02);
  for (const y of [0.65, 0.83]) kit.block([2.6, 0.014, 0.03], COPPER, [0, y, FRONT + 0.13], metal);
}

function cake(kit: CabinKit, [x, y, z]: Spot, tiers: number, colours: readonly number[]) {
  kit.shape(new THREE.CylinderGeometry(0.17, 0.1, 0.016, 32), LINEN, [x, y + 0.008, z], china);
  let top = y + 0.016;
  for (let i = 0; i < tiers; i++) {
    const radius = 0.135 - i * 0.037;
    const tall = 0.075;
    const at: Spot = [x, top + tall / 2, z];
    kit.shape(new THREE.CylinderGeometry(radius, radius, tall, 32), colours[i % colours.length], at, { gloss: 0.35 });
    kit.shape(new THREE.TorusGeometry(radius, 0.011, 8, 32), LINEN, [x, top + tall, z], { gloss: 0.3 }, [
      Math.PI / 2,
      0,
      0,
    ]);
    const dots = 12 - i * 3;
    for (let k = 0; k < dots; k++) {
      const turn = (k / dots) * Math.PI * 2;
      const at: Spot = [x + Math.cos(turn) * radius, top + tall * 0.45, z + Math.sin(turn) * radius];
      kit.shape(new THREE.SphereGeometry(0.01, 8, 6), k % 2 ? COPPER : CORAL, at, { gloss: 0.6 });
    }
    top += tall;
  }
  kit.shape(new THREE.SphereGeometry(0.024, 14, 10), CORAL, [x, top + 0.018, z], { gloss: 0.8 });
}

function table(kit: CabinKit, side: number) {
  const { x, y, z, half } = TABLE;
  const mid = side * x;
  kit.shape(new THREE.CylinderGeometry(half, half, 0.02, 40), LINEN, [mid, y, z], cloth);
  const skirt = new THREE.CylinderGeometry(half + 0.004, half + 0.05, 0.3, 60, 1, true);
  const { position } = skirt.attributes;
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) > 0) continue;
    const turn = Math.atan2(position.getZ(i), position.getX(i));
    const fold = 1 + 0.06 * Math.sin(turn * 11);
    position.setXYZ(i, position.getX(i) * fold, position.getY(i), position.getZ(i) * fold);
  }
  skirt.computeVertexNormals();
  kit.shape(skirt, LINEN, [mid, y - 0.15, z], cloth);
  kit.pipe(
    [
      [mid, y - 0.1, z],
      [mid, -1.5, z],
    ],
    0.05,
    COPPER,
    metal
  );
  const lamp: Spot = [mid + side * 0.16, y, z - 0.2];
  kit.shape(new THREE.CylinderGeometry(0.035, 0.055, 0.02, 20), COPPER, [lamp[0], y + 0.02, lamp[2]], metal);
  kit.pipe(
    [
      [lamp[0], y + 0.02, lamp[2]],
      [lamp[0], y + 0.24, lamp[2]],
    ],
    0.009,
    COPPER,
    metal,
    8
  );
  kit.glow(new THREE.CylinderGeometry(0.05, 0.1, 0.11, 24, 1, true), 0xffc98a, 1.25, [lamp[0], y + 0.27, lamp[2]]);
  kit.shape(
    new THREE.CylinderGeometry(0.036, 0.024, 0.055, 20, 1, true),
    LINEN,
    [mid - side * 0.22, y + 0.04, z + 0.12],
    china
  );
  kit.shape(new THREE.CylinderGeometry(0.065, 0.045, 0.01, 24), LINEN, [mid - side * 0.22, y + 0.014, z + 0.12], china);
}

/** The Comet Line's front saloon: the big window looks down the tunnel. */
export function saloonInside({ steady }: CabinTrip): CabinInside {
  const lamp = { reach: 0.75, colour: 0xffc68a, power: 0.85 };
  const { x, y, z } = TABLE;
  const light = cabinLight([
    { ...lamp, at: [-x - 0.16, y + 0.34, z - 0.12] },
    { ...lamp, at: [x + 0.16, y + 0.34, z - 0.12] },
    { at: [0, 0.8, -0.7], reach: 1.4, colour: 0xffe6bd, power: 0.6 },
  ]);
  light.air.value.setRGB(0.16, 0.14, 0.11);
  light.sky.value.setRGB(0.1, 0.1, 0.08);

  const kit = new CabinKit();
  carriage(kit);
  table(kit, -1);
  table(kit, 1);
  cake(kit, [-x + 0.06, y + 0.01, z + 0.02], 3, [SAFFRON, 0x2a9d8f, CORAL]);
  cake(kit, [x - 0.02, y + 0.01, z + 0.0], 2, [0x8a4a2c, LINEN]);
  const group = new THREE.Group();
  // The eye is at the origin, so half the size looks the same and fits inside the tunnel.
  group.scale.setScalar(0.5);
  group.add(...kit.raise(light));

  const sheet = menu();
  const card = printed(
    sheet,
    new THREE.PlaneGeometry(0.13, 0.195),
    [x - 0.27, y + 0.11, z + 0.02],
    [-0.16, -0.3, 0],
    0.8
  );
  card.material.color.setScalar(card.material.userData.shine);
  group.add(card.mesh);
  const [x0, y0, x1, y1] = WINDOW;
  const pane = new Pane(
    [
      [x0, y0, FRONT + 0.03],
      [x1, y0, FRONT + 0.03],
      [x1, y1, FRONT + 0.03],
      [x0, y1, FRONT + 0.03],
    ],
    light,
    { steady, glare: 0xb89a6a }
  );
  group.add(pane.mesh);

  return {
    group,
    light,
    prints: [],
    sheets: [sheet],
    depth: 0.95,
    sealed: true,
    tick: (seconds) => pane.tick(seconds),
  };
}

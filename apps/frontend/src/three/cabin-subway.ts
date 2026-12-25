import * as THREE from 'three';
import { cropped, Stowaway } from './cabin-city-props';
import { Pane } from './cabin-glass';
import { type CabinInside, type CabinTrip, openedPanel, printed, roundedOpening, seal } from './cabin-inside';
import { CabinKit, cabinLight } from './cabin-kit';
import { paintTexture } from './canvas-textures';

const STEEL = 0xaeb4b6;
const RED = 0xa81f2b;
const CREAM = 0xf1e6cc;
const FRONT = -1.75;
const WINDOW = [-1.05, -0.5, 1.05, 0.3] as const;
const BOARD = 0.45;
const SHEET = [1024, 512] as const;

const metal = { stuff: 'metal', gloss: 0.8 } as const;
const velvet = { stuff: 'cloth', gloss: 0.04 } as const;

function notices(place: string, hushed: boolean) {
  return paintTexture(...SHEET, (ctx) => {
    ctx.fillStyle = '#130c08';
    ctx.fillRect(0, 0, 1024, 128);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff9d2e';
    const face = '"DIN Condensed", "Arial Narrow", "Helvetica Neue", sans-serif';
    ctx.font = `700 92px ${face}`;
    ctx.fillText(hushed ? 'NOT STOPPING. PROBABLY.' : `NEXT: ${place.toUpperCase()}`, 512, 70, 970);
    ctx.fillStyle = '#f6efdc';
    ctx.fillRect(0, 128, 512, 384);
    ctx.fillStyle = '#1b8389';
    ctx.fillRect(0, 128, 512, 96);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 74px ${face}`;
    ctx.fillText('MIND THE TAIL', 256, 180, 470);
    ctx.fillStyle = '#23262b';
    ctx.font = `600 62px ${face}`;
    ['Doors close', 'when they feel', 'ready.'].forEach((line, i) => {
      ctx.fillText(line, 256, 286 + i * 74, 460);
    });
    ctx.fillStyle = '#f2c438';
    ctx.fillRect(512, 128, 512, 384);
    ctx.fillStyle = '#23262b';
    ctx.font = `800 82px ${face}`;
    ctx.fillText('LOST', 768, 194, 460);
    ctx.fillText('ONE TIMETABLE', 768, 416, 470);
    ctx.font = `600 50px ${face}`;
    ctx.fillText('Last seen in 1954', 768, 474, 460);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(688, 240, 160, 128);
    ctx.fillStyle = '#a81f2b';
    ctx.font = `800 110px ${face}`;
    ctx.fillText('?', 768, 310);
  });
}

function carriage(kit: CabinKit) {
  const opening = roundedOpening(WINDOW, 0.16);
  kit.shape(openedPanel([-1.8, -1.5, 1.8, 1.1], [opening], 0.06), STEEL, [0, 0, FRONT], metal);
  kit.shape(seal(opening, 0.03), 0x141517, [0, 0, FRONT + 0.06], { stuff: 'rubber', gloss: 0.35 });
  kit.block([2.6, 0.13, 0.03], RED, [0, -0.7, FRONT + 0.075], { gloss: 0.6 });
  kit.block([2.6, 0.03, 0.03], CREAM, [0, -0.62, FRONT + 0.075], { gloss: 0.6 });
  for (const side of [-1, 1]) {
    kit.block([0.06, 2.6, 2.6], CREAM, [side * 1.5, -0.2, -0.5], { gloss: 0.35 });
    const cove = new THREE.CylinderGeometry(0.5, 0.5, 2.6, 18, 1, true, 0, Math.PI / 2);
    kit.shape(cove, CREAM, [side * 1.0, 0.45, -0.5], { gloss: 0.3 }, [Math.PI / 2, 0, 0], [side, 1, -1]);
    kit.block([0.42, 0.13, 0.62], RED, [side * 1.24, -0.86, -1.22], velvet, undefined, 0.05);
    kit.block([0.11, 0.5, 0.62], RED, [side * 1.42, -0.58, -1.22], velvet, undefined, 0.05);
    kit.block([0.13, 0.05, 0.64], STEEL, [side * 1.41, -0.31, -1.22], metal, undefined, 0.02);
    kit.pipe(
      [
        [side * 1.2, -1.5, FRONT + 0.42],
        [side * 1.2, 0.5, FRONT + 0.42],
        [side * 1.14, 0.66, FRONT + 0.5],
        [side * 1.05, 0.72, -0.4],
      ],
      0.024,
      RED,
      { gloss: 0.75 }
    );
  }
  kit.block([2.3, 0.02, 2.6], CREAM, [0, 0.95, -0.5], { gloss: 0.25 });
  kit.block([1.72, 0.2, 0.1], 0x202327, [0, BOARD, FRONT + 0.11], { gloss: 0.4 }, undefined, 0.02);
  for (const [w, h, x, y] of [
    [0.33, 0.25, -1.27, 0.12],
    [0.33, 0.25, 1.27, 0.12],
  ])
    kit.block([w + 0.03, h + 0.03, 0.012], 0x202327, [x, y, FRONT + 0.066], { gloss: 0.4 }, undefined, 0.004);
  kit.block([2.1, 0.035, 0.13], STEEL, [0, -0.545, FRONT + 0.13], metal, undefined, 0.012);
}

/** The eye is at the origin, so half the size looks the same and fits inside the tunnel. */
const SCALE = 0.5;

export function subwayInside({ place, hushed, steady }: CabinTrip): CabinInside {
  const light = cabinLight([
    { at: [-0.7, 0.86, -1.0], reach: 1.1, colour: 0xfff0d2, power: 0.72 },
    { at: [0.7, 0.86, -1.0], reach: 1.1, colour: 0xfff0d2, power: 0.72 },
    { at: [0, 0.5, FRONT + 0.3], reach: 0.4, colour: 0xff9d2e, power: 0.2 },
  ]);
  light.air.value.setRGB(0.17, 0.165, 0.15);
  light.sky.value.setRGB(0.1, 0.1, 0.1);

  const kit = new CabinKit();
  carriage(kit);
  for (const x of [-0.6, 0.6]) kit.glow(new THREE.BoxGeometry(0.12, 0.016, 1.9), 0xfff0d2, 1.3, [x, 0.935, -0.6]);
  const group = new THREE.Group();
  group.scale.setScalar(SCALE);
  group.add(...kit.raise(light));

  const fan = new Stowaway(light, [-0.52, -0.53, FRONT + 0.24], { size: 1.25 });
  group.add(fan.group);

  const sheet = notices(place, hushed);
  const print = (
    [w, h]: readonly [number, number],
    crop: readonly [number, number, number, number],
    at: readonly [number, number, number],
    shine: number
  ) => {
    const made = printed(sheet, cropped(new THREE.PlaneGeometry(w, h), crop, SHEET), at, [0, 0, 0], shine);
    made.material.color.setScalar(shine);
    return made.mesh;
  };
  group.add(
    print([1.64, 0.17], [0, 10, 1024, 106], [0, BOARD, FRONT + 0.1615], 1.15),
    print([0.33, 0.25], [0, 128, 512, 384], [-1.27, 0.12, FRONT + 0.0735], 0.75),
    print([0.33, 0.25], [512, 128, 512, 384], [1.27, 0.12, FRONT + 0.0735], 0.75)
  );

  const [x0, y0, x1, y1] = WINDOW;
  const z = FRONT + 0.03;
  const pane = new Pane(
    [
      [x0, y0, z],
      [x1, y0, z],
      [x1, y1, z],
      [x0, y1, z],
    ],
    light,
    { steady, glare: 0x8f938c }
  );
  group.add(pane.mesh);

  return {
    group,
    light,
    prints: [],
    sheets: [sheet],
    depth: 0.95,
    sealed: true,
    tick: (seconds) => {
      pane.tick(seconds);
      const t = steady ? 0 : seconds;
      fan.head.rotation.set(-0.05, Math.sin(t * 1.7) * 0.7, Math.sin(t * 2.4) * 0.06);
      fan.arm.rotation.set(0.9 + Math.sin(t * 6) * 0.12, 0, 0);
    },
  };
}

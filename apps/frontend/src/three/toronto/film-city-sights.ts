import * as THREE from 'three';
import { floodlit, GABLE, PYRAMID } from '../aerial-sights';
import { paintTexture } from '../canvas-textures';
import type { CityStage } from '../city-look';
import { CONE, DISC, DRUM } from '../front-shapes';
import { makeRng, pickFloat } from '../rng';
import { DOME, lit, type Point, StreetKit } from '../street-kit';
import { CONDOS, SITES } from './film-city-map';
import { cnTower, condo, crane } from './pieces';

const WHOLE = [0, 0, 1, 1] as const;
const PANES = [0xffffff, 0xcfe4ee, 0xf4e3cc];
const TOWER_TOP = 8.4;
const BRICK = 0xa5553c;
const STONE = 0xc9b68c;
const PALE = 0xc3ccd2;
const SANDSTONE = 0xc48a64;
const COPPER = 0x86bd9f;

function condoAtNight() {
  const rng = makeRng(416);
  return paintTexture(64, 128, (ctx) => {
    ctx.fillStyle = '#16303f';
    ctx.fillRect(0, 0, 64, 128);
    for (let y = 0; y < 128; y += 8) {
      ctx.fillStyle = '#4d6675';
      ctx.fillRect(0, y, 64, 1.6);
      for (let x = 0; x < 64; x += 8) {
        const luck = rng();
        if (luck > 0.42) continue;
        ctx.globalAlpha = pickFloat(rng, 0.45, 1);
        ctx.fillStyle = luck < 0.3 ? '#ffcf8c' : '#bfeaf5';
        ctx.fillRect(x + 1, y + 2.4, 6, 5);
      }
      ctx.globalAlpha = 1;
    }
  });
}

function condos(kit: StreetKit) {
  CONDOS.forEach(({ x, z, turn, wide, tall, crane: unfinished }, i) => {
    const storeys = unfinished ? tall * 0.55 : tall;
    // A condo has no back, because no street ever sees it. The film flies round it.
    for (const half of [0, Math.PI])
      kit.at(x, 0, z, turn + half, () =>
        condo(kit, WHOLE, [0, 0, 0], [wide, storeys, wide * 0.9], PANES[i % PANES.length])
      );
    if (unfinished) crane(kit, [x + wide * 0.62, 0, z], tall, turn * 8, 0xd9962e);
  });
}

function dome(kit: StreetKit) {
  const { x, z } = SITES.dome;
  kit.at(x, 0, z, 0.6, () => {
    kit.shape(DRUM, 'trim', 0xc4ccd2, [0, 0, 0], [1.5, 0.34, 1.5]);
    kit.shape(DOME, 'trim', PALE, [0, 0.34, 0], [1.44, 0.8, 1.44]);
    for (let rib = 0; rib < 7; rib++) {
      const across = (rib - 3) * 0.4;
      const reach = Math.sqrt(1 - (across / 1.44) ** 2);
      kit.shape(DOME, 'trim', 0x9fb0ba, [across, 0.345, 0], [0.03, 0.83 * reach, 1.46 * reach]);
    }
    for (let i = 0; i < 30; i++) {
      const turn = (i / 30) * Math.PI * 2;
      kit.slab(
        'glow',
        lit(i % 5 ? 0x9fd4ff : 0xff5a46, 1.2),
        [Math.cos(turn) * 1.505, 0.2, Math.sin(turn) * 1.505],
        [0.07, 0.09, 0.07]
      );
    }
  });
}

function cityHall(kit: StreetKit) {
  const { x, z } = SITES.cityHall;
  kit.at(x, 0, z, 0.5, () => {
    for (const [side, tall] of [
      [-1, 2.5],
      [1, 2],
    ])
      for (let i = 0; i < 9; i++) {
        const turn = ((i - 4) / 9) * 2.1;
        const [px, pz] = [side * Math.cos(turn) * 0.98, Math.sin(turn) * 0.98];
        kit.slab('trim', PALE, [px, tall / 2, pz], [0.13, tall, 0.25], [0, side * -turn, 0]);
        for (let y = 0.2; y < tall; y += 0.17)
          if ((i * 5 + Math.round(y * 6)) % 4)
            kit.slab(
              'glow',
              lit(0xffd79a, 0.85),
              [px * 0.925, y, pz * 0.925],
              [0.012, 0.06, 0.17],
              [0, side * -turn, 0]
            );
      }
    kit.shape(DRUM, 'trim', 0xb9c2c8, [0, 0, 0], [0.16, 0.3, 0.16]);
    kit.shape(DOME, 'trim', PALE, [0, 0.3, 0], [0.5, 0.16, 0.5]);
    kit.shape(DRUM, 'glow', lit(0xfff0c8, 1.2), [0, 0.27, 0], [0.5, 0.035, 0.5]);
  });
}

function oldCityHall(kit: StreetKit) {
  const { x, z } = SITES.oldCityHall;
  const windows = (across: number, y: number, out: number, count: number, gap: number) => {
    for (let i = 0; i < count; i++)
      kit.slab(
        'glow',
        lit(0xffc27a, (i * 3 + Math.round(y * 10)) % 4 ? 1 : 0.25),
        [across + (i - (count - 1) / 2) * gap, y, out],
        [0.055, 0.13, 0.01]
      );
  };
  const wing = (turn: number, out: number, wide: number, tall: number) =>
    kit.at(0, 0, 0, turn, () => {
      kit.slab('trim', SANDSTONE, [0, tall / 2, out - 0.18], [wide, tall, 0.36]);
      kit.shape(GABLE, 'trim', COPPER, [0, tall, out - 0.18], [wide, 0.24, 0.4]);
      for (const y of [0.16, 0.38, 0.58]) windows(0, y, out + 0.003, Math.round(wide / 0.13) - 1, 0.13);
    });
  kit.at(x, 0, z, Math.PI / 4, () => {
    wing(0, 0.6, 1.8, 0.74);
    wing(Math.PI, 0.6, 1.8, 0.7);
    for (const side of [-1, 1]) {
      wing((side * Math.PI) / 2, 0.9, 1.2, 0.7);
      const gable = side * 0.56;
      kit.slab('trim', SANDSTONE, [gable, 0.45, 0.5], [0.42, 0.9, 0.32]);
      kit.shape(GABLE, 'trim', COPPER, [gable, 0.9, 0.5], [0.34, 0.3, 0.46], [0, Math.PI / 2, 0]);
      for (const y of [0.18, 0.44, 0.7]) windows(gable, y, 0.663, 3, 0.12);
      for (const edge of [-1, 1]) {
        kit.shape(DRUM, 'trim', SANDSTONE, [gable + edge * 0.21, 0, 0.64], [0.055, 1, 0.055]);
        kit.shape(CONE, 'trim', COPPER, [gable + edge * 0.21, 1, 0.64], [0.075, 0.24, 0.075]);
      }
    }
    kit.at(-0.06, 0, 0.62, 0, () => {
      kit.slab('trim', SANDSTONE, [0, 0.85, 0], [0.32, 1.7, 0.32]);
      kit.slab('trim', SANDSTONE, [0, 1.9, 0], [0.38, 0.42, 0.38]);
      kit.shape(PYRAMID, 'trim', COPPER, [0, 2.11, 0], [0.42, 0.52, 0.42]);
      for (let face = 0; face < 4; face++)
        kit.at(0, 0, 0, (face * Math.PI) / 2, () => {
          kit.shape(DISC, 'glow', lit(0xfff0c8, 1.5), [0, 1.9, 0.193], [0.145, 0.145, 1]);
          kit.slab('trim', 0x2a1c14, [0, 1.95, 0.197], [0.014, 0.1, 0.004]);
          kit.slab('trim', 0x2a1c14, [0.035, 1.9, 0.197], [0.07, 0.014, 0.004]);
          kit.slab('glow', lit(0xffc27a, 0.8), [0, 1.36, 0.162], [0.05, 0.4, 0.004]);
          for (const corner of [-1, 1])
            kit.shape(CONE, 'trim', COPPER, [corner * 0.17, 2.11, 0.17], [0.045, 0.2, 0.045]);
        });
    });
  });
}

function castle(kit: StreetKit) {
  const { x, z } = SITES.castle;
  const tower = (px: number, pz: number, r: number, tall: number, roof: number) => {
    kit.shape(DRUM, 'trim', STONE, [px, 0, pz], [r, tall, r]);
    if (roof) kit.shape(DOME, 'trim', 0xb0482f, [px, tall, pz], [r * 1.12, roof, r * 1.12]);
    else kit.shape(DRUM, 'trim', STONE, [px, tall, pz], [r * 1.16, 0.09, r * 1.16]);
    for (let y = 0.24; y < tall - 0.1; y += 0.3)
      for (const turn of [0.4, 2.5, 4.6])
        kit.slab('glow', lit(0xffb765, 1), [px + Math.cos(turn) * r, y, pz + Math.sin(turn) * r], [0.05, 0.1, 0.05]);
  };
  kit.at(x, 0, z, 0.3, () => {
    kit.slab('trim', STONE, [0, 0.34, 0], [2.4, 0.68, 0.9]);
    kit.slab('trim', BRICK, [0, 0.74, 0], [2.2, 0.12, 0.7]);
    tower(-1.2, 0.4, 0.3, 1.5, 0.55);
    tower(1.2, 0.36, 0.26, 1.9, 0);
    tower(0.5, -0.42, 0.2, 1.1, 0.4);
    for (let i = 0; i < 9; i++)
      for (const side of [-1, 1])
        kit.slab('glow', lit(0xffc27a, i % 3 ? 0.9 : 0.3), [(i - 4) * 0.21, 0.36, side * 0.452], [0.07, 0.24, 0.01]);
  });
}

function hearn(kit: StreetKit) {
  const { x, z } = SITES.hearn;
  kit.at(x, 0, z, 0.15, () => {
    kit.slab('trim', 0x7d6a5e, [0, 0.6, 0], [4.2, 1.2, 1.7]);
    kit.slab('trim', 0x6b5a50, [0.3, 1.32, 0], [3, 0.3, 1.1]);
    kit.shape(DRUM, 'trim', 0xb9b2a8, [-1.1, 0, -1.5], [0.24, 5.2, 0.24]);
    for (const y of [2.4, 4.1, 5.1]) kit.shape(DRUM, 'pulse', lit(0xff3b30, 1.8), [-1.1, y, -1.5], [0.25, 0.04, 0.25]);
    for (let i = 0; i < 5; i++) kit.slab('glow', lit(0xffb765, 0.5), [i * 0.7 - 1.4, 0.7, 0.853], [0.3, 0.5, 0.01]);
  });
}

function fort(kit: StreetKit) {
  const { x, z } = SITES.fort;
  kit.at(x, 0, z, 0.2, () => {
    for (const side of [-1, 1]) {
      kit.slab('trim', 0x9a6a42, [0, 0.12, side * 0.95], [1.9, 0.24, 0.06]);
      kit.slab('trim', 0x9a6a42, [side * 0.95, 0.12, 0], [0.06, 0.24, 1.9]);
      kit.slab('trim', 0xb98254, [side * 0.45, 0.2, side * 0.3], [0.44, 0.4, 0.44]);
      kit.slab('trim', 0xb98254, [side * 0.45, 0.46, side * 0.3], [0.54, 0.16, 0.54]);
      kit.slab('glow', lit(0xffb765, 1.2), [side * 0.45, 0.22, side * 0.3 + 0.223], [0.1, 0.12, 0.01]);
    }
    kit.rod('trim', 0xffffff, [0, 0, 0], [0, 0.9, 0], 0.012);
    kit.slab('glow', lit(0xd8322a, 0.9), [0.14, 0.82, 0], [0.26, 0.14, 0.01]);
  });
}

function liftBridge(kit: StreetKit, plan: CityStage['plan']) {
  const spot = plan?.sights.find(({ name }) => name === 'bridge');
  if (!spot) return;
  const red = 0xd8402e;
  kit.at(spot.x, 0, spot.z, spot.turn, () => {
    for (const side of [-1, 1]) {
      for (const end of [-0.95, 0.95]) {
        kit.slab('trim', red, [side * 0.34, 0.85, end], [0.09, 1.7, 0.12]);
        kit.ball('pulse', lit(0xff4a3a, 2), [side * 0.34, 1.76, end], [0.035, 0.035, 0.035]);
      }
      kit.slab('trim', red, [side * 0.34, 1.6, 0], [0.06, 0.07, 1.9]);
      kit.slab('trim', red, [side * 0.34, 1.24, 0], [0.05, 0.05, 1.9]);
      for (let i = 0; i < 6; i++)
        kit.slab('trim', red, [side * 0.34, 1.42, -0.8 + i * 0.32], [0.035, 0.44, 0.04], [i % 2 ? 0.7 : -0.7, 0, 0]);
    }
    kit.slab('trim', 0x8a9096, [0, 1.2, 0], [0.62, 0.05, 1.86]);
    for (let i = 0; i < 8; i++) kit.slab('glow', lit(0xffd79a, 1.3), [0, 1.17, -0.8 + i * 0.23], [0.5, 0.012, 0.03]);
  });
}

function stripes(kit: StreetKit) {
  const { x, z } = SITES.tower;
  for (let i = 0; i < 3; i++) {
    const turn = 0.5 + ((i + 0.5) / 3) * Math.PI * 2;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const foot: Point = [x + c * 0.3, 0.2, z + s * 0.3];
    const top: Point = [x + c * 0.13, TOWER_TOP * 0.6, z + s * 0.13];
    kit.rod('glow', lit(0xff4a3a, 1.5), foot, top, 0.022);
  }
}

export function buildSights({ group, plan, keep }: CityStage) {
  const [kit, tall] = [new StreetKit(), new StreetKit()];
  const { x, z } = SITES.tower;
  cnTower(tall, [x, 0, z], TOWER_TOP);
  stripes(tall);
  dome(kit);
  cityHall(kit);
  oldCityHall(kit);
  castle(kit);
  hearn(kit);
  fort(kit);
  condos(kit);
  liftBridge(kit, plan);

  const add = (name: string, geometry: THREE.BufferGeometry, paint: THREE.MeshBasicMaterialParameters) => {
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, ...paint });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    group.add(mesh);
    return material;
  };
  add('sights', floodlit(kit.layer('trim').geometry()), {});
  add('cn-tower', floodlit(tall.layer('trim').geometry()), { color: new THREE.Color(1.5, 1.55, 1.7) });
  add('condos', kit.layer('pane').geometry(), { map: keep(condoAtNight()) });
  add('sight-lights', kit.layer('glow').geometry(), {});
  add('tower-lights', tall.layer('glow').geometry(), {});
  const beacons = [kit, tall].map((lamps) => add('beacons', lamps.layer('pulse').geometry(), {}));
  return (t: number) => {
    for (const { color } of beacons) color.setScalar(0.35 + 0.65 * Math.max(0, Math.sin(t * 2.4)));
  };
}

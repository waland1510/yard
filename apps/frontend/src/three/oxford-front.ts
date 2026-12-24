import * as THREE from 'three';
import { carvedFront, raiseFronts } from './carved-front';
import { BALUSTER, columnShaft } from './classical-parts';
import { DISC } from './front-shapes';
import { lathed, type Profile } from './lathe';
import { CENTRE, RADIUS } from './oxford-lights';
import { DRESSED, groundFloor, QUARTER, STONE } from './oxford-shops';
import { makeRng } from './rng';
import { raiseDisplays, showcase } from './shop-window';
import { lit, type Shade, StreetKit } from './street-kit';

const FRAME = 0x2b2a30;
const BRASS = 0x6f5024;
const UPPER = 8.3;
const BAYS = 15;

const PINK = lit(0xff2a86, 3.4);
const BLUE = lit(0x24b6ff, 3.2);
const GOLD = lit(0xffb55c, 3.6);

/** Each point comes twice, or the lathe would round off the arrises. */
function swept(profile: Profile, span = QUARTER): THREE.LatheGeometry {
  return new THREE.LatheGeometry(
    profile.flatMap(([out, y]) => [new THREE.Vector2(RADIUS + out, y), new THREE.Vector2(RADIUS + out, y)]),
    Math.max(6, Math.round((span / QUARTER) * 60)),
    -span / 2,
    span
  );
}

function tube(out: number, y: number, thick: number, span: number, middle: number) {
  return new THREE.TorusGeometry(RADIUS + out, thick, 5, 48, span)
    .rotateX(QUARTER)
    .rotateY(middle + span / 2 - QUARTER)
    .translate(0, y, 0);
}

type Sweep = (layer: 'trim' | 'glow', colour: Shade, shape: THREE.BufferGeometry) => void;

const WHOLE = [1, 1, 1] as const;
const MIDDLE = [0, 0, -CENTRE] as const;

function theatre(kit: StreetKit, goods: StreetKit, sweep: Sweep) {
  const [span, out] = [0.46, 1.6];
  sweep(
    'trim',
    0x33242c,
    swept(
      [
        [0, 3.1],
        [out, 3.1],
        [out, 3.2],
        [out + 0.04, 3.2],
      ],
      span
    )
  );
  sweep(
    'trim',
    0x33242c,
    swept(
      [
        [out + 0.04, 4.16],
        [out, 4.18],
        [out, 4.3],
        [0, 4.4],
      ],
      span
    )
  );
  for (const y of [3.17, 4.2]) sweep('glow', GOLD, tube(out + 0.05, y, 0.026, span, 0));
  const front = RADIUS - CENTRE;
  for (const side of [-1, 1]) {
    kit.at(side * 3.62, 0, front + 0.35, (side * span) / 2, () => {
      kit.box('trim', 0x33242c, [0, 3.1, 0.5], [0.08, 1.3, 2.3]);
    });
  }
  for (let row = 0; row < 3; row++) {
    for (let i = -7; i <= 7; i++) {
      const angle = i * 0.028;
      const r = RADIUS + 0.45 + row * 0.42;
      kit.ball('glow', GOLD, [Math.sin(angle) * r, 3.07, Math.cos(angle) * r - CENTRE], [0.05, 0.04, 0.05]);
    }
  }
  const [half, depth] = [3.3, 5.2];
  kit.at(0, 0, front - 1.1, 0, () => {
    kit.box('trim', 0x5a2a30, [0, 2.62, -0.1], [half * 2, 0.7, 0.3]);
    for (const side of [-1, 1]) {
      kit.box('wall', STONE, [side * (half + 0.12), 0, 0.5], [0.3, 3.3, 1.6]);
      kit.box('trim', 0xa9843f, [side * (half - 0.1), 0.9, 0.5], [0.06, 1.5, 1.02]);
    }
    const leaf = (half * 2) / 6;
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * leaf;
      for (const edge of [-1, 1]) kit.box('trim', BRASS, [x + edge * (leaf / 2 - 0.03), 0.1, 0], [0.055, 2.52, 0.09]);
      kit.box('trim', BRASS, [x, 0.04, 0], [leaf, 0.22, 0.09]);
      kit.box('trim', BRASS, [x, 2.16, 0], [leaf, 0.05, 0.09]);
      kit.box('trim', BRASS, [x, 2.54, 0], [leaf, 0.1, 0.09]);
      kit.rod('trim', 0xe8c987, [x - leaf * 0.32, 1.06, 0.1], [x + leaf * 0.32, 1.06, 0.1], 0.022);
    }
    goods.at(0, 0, front - 1.1, 0, () => {
      showcase(goods, { width: half * 2, height: 3.3, depth, sill: 0.03, back: 0x7c2f2a, floor: 0x6d1f24 });
      for (const x of [-2.3, 2.3]) {
        goods.sheet('solid', 0xc79a4a, [x - 0.56, 0.9, -depth + 0.06], [1.12, 0, 0], [0, 1.62, 0]);
        goods.sheet(
          'solid',
          x < 0 ? 0x1f3a55 : 0x5c2a4c,
          [x - 0.5, 0.96, -depth + 0.07],
          [1, 0, 0],
          [0, 1.5, 0],
          0xd9a868
        );
      }
      goods.box('solid', 0x4a2a1c, [0, 0, -3.1], [1.9, 1.05, 0.7], 0x8a5f3a);
      goods.box('solid', 0xb98a3e, [0, 1.05, -3.1], [2, 0.06, 0.8]);
      for (const x of [-0.98, 0.98]) goods.box('solid', 0xb98a3e, [x, 1.05, -3.1], [0.07, 1.3, 0.5]);
      goods.box('solid', 0x6a2430, [0, 2.3, -3.1], [2.1, 0.34, 0.8]);
      for (const x of [-1.7, 0, 1.7]) {
        goods.rod('solid', BRASS, [x, 2.6, -2.1], [x, 3.3, -2.1], 0.012);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const spot = [x + Math.sin(a) * 0.2, 2.42 + (i % 2) * 0.08, -2.1 + Math.cos(a) * 0.2] as const;
          goods.ball('glow', lit(0xffd9a0, 3.4), spot, [0.045, 0.06, 0.045]);
        }
      }
    });
  });
}

function shopNames(group: THREE.Group, lettering: THREE.Texture) {
  for (const side of [-1, 1]) {
    const name = new THREE.CylinderGeometry(RADIUS + 0.12, RADIUS + 0.12, 0.92, 24, 1, true, side * 0.5 - 0.15, 0.3);
    const uv = name.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + (side < 0 ? 0 : 1)) / 2, uv.getY(i) * 0.5);
    const glow = new THREE.Mesh(
      name,
      new THREE.MeshBasicMaterial({
        map: lettering,
        color: new THREE.Color(2.1, 2.1, 2.1),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
    );
    glow.name = 'oxford-shop-name';
    glow.position.set(0, 3.82, -CENTRE);
    group.add(glow);
  }
}

export function oxfordCorner(group: THREE.Group, lettering: THREE.Texture) {
  const rng = makeRng(1910);
  const kit = new StreetKit(true, makeRng(1911));
  const goods = new StreetKit(true, makeRng(1912));
  const around = (angle: number, out: number, draw: () => void) => {
    const [x, z] = [Math.sin(angle) * (RADIUS + out), Math.cos(angle) * (RADIUS + out) - CENTRE];
    kit.at(x, 0, z, angle, () => goods.at(x, 0, z, angle, draw));
  };
  const sweep: Sweep = (layer, colour, shape) => {
    kit.shape(shape, layer, colour, MIDDLE, WHOLE);
    shape.dispose();
  };

  sweep(
    'trim',
    STONE,
    swept([
      [-0.1, 3.2],
      [0.06, 3.2],
      [0.06, 4.42],
      [0.2, 4.5],
      [0.2, 4.62],
      [0.34, 4.7],
      [0.34, 4.78],
      [0, 4.86],
    ])
  );
  sweep(
    'trim',
    0x5b5450,
    swept([
      [0, 4.7],
      [0, 8.3],
    ])
  );
  sweep(
    'trim',
    DRESSED,
    swept([
      [0, 8.02],
      [0.3, 8.1],
      [0.3, 8.22],
      [0.46, 8.3],
      [0.46, 8.38],
      [0.02, 8.46],
    ])
  );
  sweep(
    'trim',
    DRESSED,
    swept([
      [0.02, 11.72],
      [0.1, 11.72],
      [0.1, 12.02],
      [0.16, 12.06],
      [0.16, 12.34],
      [0.52, 12.44],
      [0.74, 12.5],
      [0.74, 12.64],
      [0.82, 12.72],
      [0.1, 12.86],
    ])
  );
  sweep(
    'trim',
    DRESSED,
    swept([
      [0.02, 12.84],
      [0.12, 12.84],
      [0.12, 13.02],
      [-0.3, 13.02],
    ])
  );
  sweep(
    'trim',
    DRESSED,
    swept([
      [-0.3, 13.66],
      [0.16, 13.66],
      [0.16, 13.84],
      [-0.3, 13.84],
    ])
  );

  const housing = 1.516;
  sweep(
    'trim',
    0x232228,
    swept(
      [
        [0, 4.86],
        [0.4, 4.86],
        [0.4, 4.97],
        [0.27, 4.99],
      ],
      housing
    )
  );
  sweep(
    'trim',
    0x232228,
    swept(
      [
        [0.27, 7.95],
        [0.4, 7.97],
        [0.4, 8.08],
        [0, 8.08],
      ],
      housing
    )
  );
  for (const side of [-1, 1]) {
    around(side * (housing / 2 + 0.002), 0, () => kit.box('trim', 0x232228, [0, 4.86, 0.2], [0.1, 3.22, 0.4]));
  }
  const shaft = columnShaft(0);
  const baluster = lathed(BALUSTER, 6);
  for (let i = 0; i < BAYS; i++) {
    const angle = ((i + 0.5) / BAYS - 0.5) * QUARTER;
    around(angle, 0, () => {
      kit.at(0, UPPER, 0, 0, () =>
        carvedFront(
          kit,
          {
            width: 1.574,
            storeys: [
              {
                height: 3.5,
                columns: 1,
                opening: {
                  width: 0.96,
                  height: 2.62,
                  sill: 0.42,
                  arched: true,
                  panes: [2, 4],
                  head: 'keystone',
                  kind: i % 4 === 1 ? 'office' : 'home',
                },
              },
            ],
            wall: STONE,
            trim: DRESSED,
            frame: FRAME,
            reveal: 0.3,
            home: 0.42,
            drapes: 0.5,
            cornice: 'none',
          },
          rng
        )
      );
    });
  }
  for (let i = 0; i <= BAYS; i++) {
    around((i / BAYS - 0.5) * QUARTER, 0.1, () => {
      kit.box('trim', DRESSED, [0, 8.42, 0.02], [0.46, 0.2, 0.42]);
      kit.shape(shaft, 'trim', DRESSED, [0, 8.62, 0], [0.165, 2.86, 0.165]);
      kit.box('trim', DRESSED, [0, 11.44, 0.02], [0.42, 0.1, 0.38]);
      for (const side of [-1, 1]) kit.shape(DISC, 'trim', DRESSED, [side * 0.17, 11.42, 0.2], [0.09, 0.09, 1]);
      kit.box('trim', DRESSED, [0, 11.54, 0.02], [0.5, 0.18, 0.44]);
      kit.box('trim', DRESSED, [0, 13.02, -0.12], [0.4, 0.94, 0.4]);
    });
  }
  for (let i = 0; i < 66; i++) {
    const angle = ((i + 0.5) / 66 - 0.5) * QUARTER;
    around(angle, 0.3, () => kit.box('trim', DRESSED, [0, 12.2, 0], [0.16, 0.2, 0.42]));
    if (i % 4.4 > 0.6)
      around(angle, 0, () => kit.shape(baluster, 'trim', DRESSED, [0, 13.02, -0.08], [0.2, 0.64, 0.2]));
  }
  for (const [out, y] of [
    [0.4, 4.6],
    [0.5, 8.24],
    [0.8, 12.42],
  ]) {
    sweep('glow', PINK, tube(out, y, 0.03, QUARTER / 2, -QUARTER / 4));
    sweep('glow', BLUE, tube(out, y, 0.03, QUARTER / 2, QUARTER / 4));
  }
  for (let i = 0; i <= 90; i++) {
    const angle = (i / 90 - 0.5) * QUARTER;
    around(angle, 0.48, () => kit.ball('glow', GOLD, [0, 8.42, 0], [0.042, 0.042, 0.042]));
  }

  groundFloor(kit, goods, around);
  theatre(kit, goods, sweep);
  shopNames(group, lettering);
  raiseFronts(kit, { recipe: { kind: 'stone', seed: 1675, wear: 0.7 }, shine: 1 }, group);
  raiseDisplays(goods, new THREE.Color(1.15, 1, 0.86), group);
}

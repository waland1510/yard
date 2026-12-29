import * as THREE from 'three';
import { carvedFront, raiseFronts } from './carved-front';
import { BALUSTER, columnShaft } from './classical-parts';
import { DISC } from './front-shapes';
import { lathed, type Profile } from './lathe';
import { NAMES } from './oxford-bills';
import { type Band, closeEnd } from './oxford-ends';
import { lobby } from './oxford-hall';
import { CENTRE, RADIUS } from './oxford-lights';
import { DRESSED, groundFloor, QUARTER, STONE } from './oxford-shops';
import { makeRng } from './rng';
import { raiseDisplays } from './shop-window';
import { lit, type Shade, StreetKit } from './street-kit';

const FRAME = 0x2b2a30;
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

const BANDS: readonly Band[] = [
  {
    colour: STONE,
    profile: [
      [-0.1, 3.2],
      [0.06, 3.2],
      [0.06, 4.42],
      [0.2, 4.5],
      [0.2, 4.62],
      [0.34, 4.7],
      [0.34, 4.78],
      [0, 4.86],
    ],
  },
  {
    colour: 0x5b5450,
    profile: [
      [0, 4.7],
      [0, 8.3],
    ],
  },
  {
    colour: DRESSED,
    profile: [
      [0, 8.02],
      [0.3, 8.1],
      [0.3, 8.22],
      [0.46, 8.3],
      [0.46, 8.38],
      [0.02, 8.46],
    ],
  },
  {
    colour: DRESSED,
    profile: [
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
    ],
  },
  {
    colour: DRESSED,
    profile: [
      [0.02, 12.84],
      [0.12, 12.84],
      [0.12, 13.02],
      [-0.3, 13.02],
    ],
  },
  {
    colour: DRESSED,
    profile: [
      [-0.3, 13.66],
      [0.16, 13.66],
      [0.16, 13.84],
      [-0.3, 13.84],
    ],
  },
];

type Sweep = (layer: 'trim' | 'glow', colour: Shade, shape: THREE.BufferGeometry) => void;

const WHOLE = [1, 1, 1] as const;
const MIDDLE = [0, 0, -CENTRE] as const;

function canopy(kit: StreetKit, around: (angle: number, out: number, draw: () => void) => void, sweep: Sweep) {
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
  for (const side of [-1, 1])
    around((side * span) / 2, 0, () => {
      kit.box('trim', 0x33242c, [0, 3.1, out / 2 - 0.13], [0.08, 1.26, out + 0.3]);
      kit.box('trim', 0x5a2a30, [side * 0.04, 3.3, out / 2 - 0.1], [0.03, 0.82, out - 0.1]);
      for (let i = 0; i < 6; i++)
        for (const y of [3.21, 4.21]) kit.ball('glow', GOLD, [side * 0.06, y, 0.12 + i * 0.28], [0.03, 0.04, 0.04]);
    });
  for (let row = 0; row < 3; row++) {
    for (let i = -7; i <= 7; i++) {
      const angle = i * 0.028;
      const r = RADIUS + 0.45 + row * 0.42;
      kit.ball('glow', GOLD, [Math.sin(angle) * r, 3.07, Math.cos(angle) * r - CENTRE], [0.05, 0.04, 0.05]);
    }
  }
}

function shopNames(group: THREE.Group, lettering: THREE.Texture) {
  for (const side of [-1, 1]) {
    const name = new THREE.CylinderGeometry(RADIUS + 0.12, RADIUS + 0.12, 0.92, 24, 1, true, side * 0.5 - 0.15, 0.3);
    const uv = name.getAttribute('uv');
    const [u0, v0, u1, v1] = NAMES[side < 0 ? 0 : 1];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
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

function printed(group: THREE.Group, bills: StreetKit, lettering: THREE.Texture) {
  const sheet = new THREE.Mesh(
    bills.layer('pane').geometry(),
    new THREE.MeshBasicMaterial({ map: lettering, color: new THREE.Color(0.92, 0.88, 0.82) })
  );
  sheet.name = 'oxford-bills';
  group.add(sheet);
}

export function oxfordCorner(group: THREE.Group, lettering: THREE.Texture) {
  const rng = makeRng(1910);
  const kit = new StreetKit(true, makeRng(1911));
  const goods = new StreetKit(true, makeRng(1912));
  const bills = new StreetKit(true);
  const at = (x: number, z: number, yaw: number, draw: () => void) =>
    kit.at(x, 0, z, yaw, () => goods.at(x, 0, z, yaw, () => bills.at(x, 0, z, yaw, draw)));
  const around = (angle: number, out: number, draw: () => void) =>
    at(Math.sin(angle) * (RADIUS + out), Math.cos(angle) * (RADIUS + out) - CENTRE, angle, draw);
  const sweep: Sweep = (layer, colour, shape) => {
    kit.shape(shape, layer, colour, MIDDLE, WHOLE);
    shape.dispose();
  };

  for (const { colour, profile } of BANDS) sweep('trim', colour, swept(profile));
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
  canopy(kit, around, sweep);
  at(0, RADIUS - CENTRE - 1.1, 0, () => lobby({ kit, goods, bills }));
  for (const side of [-1, 1] as const)
    around((side * QUARTER) / 2, 0, () => closeEnd({ kit, goods, bills }, side, BANDS, rng));
  shopNames(group, lettering);
  printed(group, bills, lettering);
  raiseFronts(kit, { recipe: { kind: 'stone', seed: 1675, wear: 0.7 }, shine: 1 }, group);
  raiseDisplays(goods, new THREE.Color(1.15, 1, 0.86), group);
}

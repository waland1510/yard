import * as THREE from 'three';
import { Pane } from './cabin-glass';
import { type CabinInside, type CabinTrip, openedPanel, printed, roundedOpening, seal } from './cabin-inside';
import { CabinKit, cabinLight, type Spot } from './cabin-kit';
import { paintTexture } from './canvas-textures';

interface Trim {
  panel: number;
  surround: number;
  ceiling: number;
  rail: number;
  timber: number;
  letters: string;
  serif: boolean;
  notice: string;
  candles: boolean;
}

const LONDON: Trim = {
  panel: 0x5d1417,
  surround: 0x7a1c1c,
  ceiling: 0xd9cda8,
  rail: 0xd9a522,
  timber: 0x6e4122,
  letters: '#f8e9b6',
  serif: false,
  notice: 'STOPPING',
  candles: false,
};

const KNIGHTLY: Trim = {
  panel: 0x33205c,
  surround: 0x432a73,
  ceiling: 0x9c8450,
  rail: 0xc29a45,
  timber: 0x4a2f1c,
  letters: '#f2d88c',
  serif: true,
  notice: 'BRACE',
  candles: true,
};

const DREAMY: Trim = {
  panel: 0xe976ae,
  surround: 0xf6d5e2,
  ceiling: 0xfaf1f3,
  rail: 0xf7eef0,
  timber: 0xffd0e0,
  letters: '#ffffff',
  serif: false,
  notice: 'STOPPING',
  candles: false,
};

const PEACEKEEPING: Trim = {
  panel: 0xd9dde2,
  surround: 0xeef0f2,
  ceiling: 0xf4f5f6,
  rail: 0x8a9098,
  timber: 0x3a3d44,
  letters: '#1d2026',
  serif: false,
  notice: 'HALT',
  candles: false,
};

const TRIMS: Record<string, Trim> = {
  classic: LONDON,
  'harry-potter': KNIGHTLY,
  barbie: DREAMY,
  'hunger-games': PEACEKEEPING,
};

const FRONT = -1.24;
const PANES = [
  [-1.13, -0.42, -0.035, 0.47],
  [0.035, -0.42, 1.13, 0.47],
] as const;
const ROUTES = [9, 11, 14, 24, 38, 73, 88];
const BELL = 0.73;

function blindSheet({ letters, serif, notice }: Trim, { place, stop, hushed, theme }: CabinTrip) {
  return paintTexture(1024, 256, (ctx) => {
    ctx.fillStyle = '#0b0a0a';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const face = serif
      ? 'Georgia, "Times New Roman", serif'
      : '"Gill Sans", "Gill Sans MT", "Helvetica Neue", Arial, sans-serif';
    const where = hushed ? 'Not in service' : place;
    const route = theme === 'classic' ? (hushed ? 'N' : String(ROUTES[stop % ROUTES.length])) : '';
    ctx.fillStyle = '#ffcf3f';
    ctx.font = `700 92px ${face}`;
    if (route) ctx.fillText(route, 110, 68);
    ctx.fillStyle = letters;
    const room = route ? 760 : 940;
    ctx.font = `700 78px ${face}`;
    const wide = ctx.measureText(where).width;
    if (wide > room) ctx.font = `700 ${Math.floor((78 * room) / wide)}px ${face}`;
    ctx.fillText(where, route ? 610 : 512, 66);
    for (const [i, [ground, ink]] of (
      [
        ['#1f0c0a', '#4c221d'],
        ['#c7281b', '#fff3e6'],
      ] as const
    ).entries()) {
      ctx.fillStyle = ground;
      ctx.fillRect(i * 512, 128, 512, 128);
      ctx.fillStyle = ink;
      ctx.font = '800 74px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(notice, i * 512 + 256, 196);
    }
  });
}

function crop(geometry: THREE.PlaneGeometry, u0: number, v0: number, u1: number, v1: number) {
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
  return geometry;
}

function front(kit: CabinKit, trim: Trim) {
  const hide = { stuff: 'hide', gloss: 0.32 } as const;
  const enamel = { gloss: 0.5 } as const;
  const openings = PANES.map((pane) => roundedOpening(pane, 0.1));
  kit.shape(openedPanel([-1.5, -0.5, 1.5, 0.72], openings, 0.055), trim.surround, [0, 0, FRONT], enamel);
  for (const opening of openings) {
    kit.shape(seal(opening, 0.013), 0x0c0c0d, [0, 0, FRONT + 0.05], { stuff: 'rubber', gloss: 0.35 });
    kit.shape(seal(opening, 0.007), 0xa9a69c, [0, 0, FRONT + 0.064], { stuff: 'metal', gloss: 0.8 });
  }
  kit.block([2.7, 0.75, 0.05], trim.panel, [0, -0.86, FRONT + 0.03], hide, [0, 0, 0], 0.01);
  kit.block(
    [2.7, 0.035, 0.15],
    trim.timber,
    [0, -0.475, FRONT + 0.09],
    { stuff: 'wood', gloss: 0.55 },
    [0.05, 0, 0],
    0.012
  );
  for (const x of [-0.75, 0, 0.75]) {
    kit.block(
      [0.012, 0.6, 0.012],
      0xa9a69c,
      [x, -0.82, FRONT + 0.06],
      { stuff: 'metal', gloss: 0.7 },
      [0, 0, 0],
      0.003
    );
  }
  const screws = [-1.05, -0.4, 0.4, 1.05];
  for (const x of screws) {
    kit.shape(
      new THREE.SphereGeometry(0.0085, 8, 6),
      0xb7b4aa,
      [x, 0.56, FRONT + 0.056],
      { stuff: 'metal', gloss: 0.8 },
      [0, 0, 0],
      [1, 1, 0.5]
    );
  }
}

function winder(kit: CabinKit) {
  const chrome = { stuff: 'metal', gloss: 0.9 } as const;
  const at: Spot = [-0.56, -0.6, FRONT + 0.075];
  kit.shape(new THREE.CylinderGeometry(0.035, 0.04, 0.02, 20), 0xb7b4aa, at, chrome, [Math.PI / 2, 0, 0]);
  kit.pipe(
    [
      [at[0], at[1], at[2] + 0.02],
      [at[0] + 0.07, at[1] + 0.035, at[2] + 0.028],
      [at[0] + 0.115, at[1] + 0.052, at[2] + 0.03],
    ],
    0.008,
    0xb7b4aa,
    chrome,
    8
  );
  kit.shape(new THREE.SphereGeometry(0.017, 12, 8), 0x141414, [at[0] + 0.118, at[1] + 0.054, at[2] + 0.052], {
    gloss: 0.7,
  });
}

function grille(kit: CabinKit) {
  kit.block([0.46, 0.13, 0.03], 0x2b2624, [0.52, -0.62, FRONT + 0.065], { gloss: 0.3 }, [0, 0, 0], 0.012);
  for (let i = 0; i < 6; i++) {
    kit.block(
      [0.42, 0.007, 0.014],
      0x9a978d,
      [0.52, -0.669 + i * 0.0195, FRONT + 0.083],
      { stuff: 'metal', gloss: 0.7 },
      [0.5, 0, 0],
      0.002
    );
  }
}

function sides(kit: CabinKit, trim: Trim) {
  const enamel = { gloss: 0.5 } as const;
  for (const side of [-1, 1]) {
    const wall = openedPanel(
      [-1.4, -1.2, 1.6, 0.62],
      [roundedOpening([-1.12, -0.36, -0.12, 0.46], 0.09), roundedOpening([-0.02, -0.36, 1.2, 0.46], 0.09)],
      0.05
    );
    kit.shape(
      wall,
      trim.surround,
      [side * 1.32, 0, 0],
      enamel,
      [0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0],
      [side > 0 ? 1 : -1, 1, 1]
    );
    kit.shape(
      new THREE.CylinderGeometry(0.13, 0.13, 1.7, 14, 1, true),
      trim.surround,
      [side * 1.27, -0.1, FRONT + 0.04],
      enamel
    );
    kit.pipe(
      [
        [side * 1.2, -0.43, FRONT + 0.1],
        [side * 1.24, -0.43, 0.6],
      ],
      0.02,
      trim.timber,
      { stuff: 'wood', gloss: 0.5 }
    );
    const cove = new THREE.CylinderGeometry(0.42, 0.42, 2.4, 14, 1, true, 0, Math.PI / 2);
    kit.shape(cove, trim.ceiling, [side * 0.92, 0.34, -0.06], { gloss: 0.3 }, [Math.PI / 2, 0, 0], [side, 1, -1]);
  }
}

function ceiling(kit: CabinKit, trim: Trim) {
  const roof = new THREE.PlaneGeometry(1.9, 2.4, 12, 1);
  const { position } = roof.attributes;
  for (let i = 0; i < position.count; i++) position.setZ(i, 0.03 * (1 - (position.getX(i) / 0.95) ** 2));
  roof.computeVertexNormals();
  kit.shape(roof, trim.ceiling, [0, 0.755, -0.06], { gloss: 0.34 }, [Math.PI / 2, 0, 0], [1, 1, -1]);
  for (const z of [-1.0, -0.45]) {
    kit.block([2.1, 0.014, 0.05], 0xa9a69c, [0, 0.762, z], { stuff: 'metal', gloss: 0.6 }, [0, 0, 0], 0.005);
  }
  const sill = new THREE.CylinderGeometry(0.2, 0.2, 2.6, 12, 1, true, 0, Math.PI / 2);
  kit.shape(sill, trim.ceiling, [0, 0.57, FRONT + 0.24], { gloss: 0.34 }, [0, 0, Math.PI / 2], [1, 1, -1]);
}

function lights(kit: CabinKit, trim: Trim) {
  for (const x of [-0.78, -0.4, 0.4, 0.78]) {
    const z = -0.86;
    if (trim.candles) {
      kit.pipe(
        [
          [x, 0.76, z],
          [x + 0.02, 0.66, z],
        ],
        0.006,
        trim.rail,
        { stuff: 'metal', gloss: 0.8 },
        6
      );
      kit.shape(new THREE.CylinderGeometry(0.034, 0.02, 0.014, 14), trim.rail, [x + 0.02, 0.565, z], {
        stuff: 'metal',
        gloss: 0.8,
      });
      kit.shape(new THREE.CylinderGeometry(0.012, 0.013, 0.085, 10), 0xefe4c6, [x + 0.02, 0.61, z], { gloss: 0.4 });
      kit.glow(new THREE.SphereGeometry(0.011, 8, 10).scale(1, 2.1, 1), 0xffc56a, 5, [x + 0.02, 0.672, z]);
    } else {
      kit.shape(new THREE.CylinderGeometry(0.036, 0.042, 0.02, 18), 0xa9a69c, [x, 0.752, z], {
        stuff: 'metal',
        gloss: 0.8,
      });
      kit.glow(new THREE.SphereGeometry(0.031, 16, 12), 0xffe2ac, 2.6, [x, 0.722, z]);
    }
  }
}

export function busInside(trip: CabinTrip): CabinInside {
  const { theme, hushed, raining, steady } = trip;
  const trim = TRIMS[theme] ?? LONDON;
  const lamp = { reach: 1, colour: trim.candles ? 0xffb765 : 0xffdca6, power: trim.candles ? 0.62 : 0.66 };
  const light = cabinLight([
    { ...lamp, at: [-0.6, 0.66, -0.8] },
    { ...lamp, at: [0.6, 0.66, -0.8] },
    { ...lamp, at: [0, 0.5, 0.5] },
  ]);
  const kit = new CabinKit();
  front(kit, trim);
  sides(kit, trim);
  ceiling(kit, trim);
  lights(kit, trim);
  winder(kit);
  grille(kit);
  const brass = { stuff: 'metal', gloss: 0.85 } as const;
  kit.pipe(
    [
      [-1.2, -0.335, FRONT + 0.2],
      [1.2, -0.335, FRONT + 0.2],
    ],
    0.0165,
    trim.rail,
    { gloss: 0.75 },
    14
  );
  for (const x of [-1.05, 0, 1.05]) {
    kit.pipe(
      [
        [x, -0.335, FRONT + 0.2],
        [x, -0.39, FRONT + 0.15],
        [x, -0.44, FRONT + 0.1],
      ],
      0.011,
      0xb7b4aa,
      brass,
      8
    );
    kit.shape(new THREE.TorusGeometry(0.019, 0.006, 8, 16), 0xb7b4aa, [x, -0.335, FRONT + 0.2], brass, [
      0,
      Math.PI / 2,
      0,
    ]);
  }
  const cord: Spot[] = Array.from({ length: 9 }, (_, i) => [-1.2 + i * 0.3, 0.64 - (i % 2) * 0.022, -0.98]);
  kit.pipe(cord, 0.0042, 0xc9b27a, { stuff: 'cloth', gloss: 0.1 }, 6);
  for (let i = 0; i < cord.length; i += 2) {
    kit.shape(new THREE.TorusGeometry(0.009, 0.003, 6, 12), 0xb7b4aa, cord[i], brass, [0, Math.PI / 2, 0]);
  }
  kit.block([0.82, 0.115, 0.05], 0x15120f, [0, 0.5, -1.03], { gloss: 0.5 }, [0.12, 0, 0], 0.014);
  for (const x of [-0.3, 0.3])
    kit.block([0.03, 0.16, 0.02], 0x15120f, [x, 0.62, -1.05], { gloss: 0.4 }, [0.12, 0, 0], 0.006);
  kit.block([0.19, 0.062, 0.03], 0x15120f, [0, 0.452, -1.15], { gloss: 0.5 }, [0, 0, 0], 0.01);

  const group = new THREE.Group();
  group.add(...kit.raise(light));
  const sheet = blindSheet(trim, trip);
  const blind = printed(
    sheet,
    crop(new THREE.PlaneGeometry(0.78, 0.0955), 0, 0.51, 1, 1),
    [0, 0.499, -1.0025],
    [0.12, 0, 0],
    1
  );
  blind.material.color.setScalar(0.95);
  const dark = printed(
    sheet,
    crop(new THREE.PlaneGeometry(0.17, 0.0425), 0, 0, 0.5, 0.49),
    [0, 0.452, -1.133],
    [0, 0, 0],
    1
  );
  const lit = printed(
    sheet,
    crop(new THREE.PlaneGeometry(0.17, 0.0425), 0.5, 0, 1, 0.49),
    [0, 0.452, -1.1325],
    [0, 0, 0],
    1
  );
  lit.material.color.setScalar(1.7);
  group.add(blind.mesh, dark.mesh, lit.mesh);

  const panes = PANES.map(
    ([x0, y0, x1, y1]) =>
      new Pane(
        [
          [x0, y0, FRONT + 0.02],
          [x1, y0, FRONT + 0.02],
          [x1, y1, FRONT + 0.02],
          [x0, y1, FRONT + 0.02],
        ],
        light,
        { raining, steady }
      )
  );
  group.add(...panes.map(({ mesh }) => mesh));

  return {
    group,
    light,
    prints: [dark.material],
    sheets: [sheet],
    depth: 1.34,
    roll: trim.candles ? [0.009, 0.86] : undefined,
    tick: (seconds) => {
      for (const pane of panes) pane.tick(seconds);
      lit.mesh.visible = !hushed && seconds > BELL;
    },
  };
}

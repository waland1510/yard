import * as THREE from 'three';
import { settled } from './cabin-city-props';
import type { CabinInside, CabinTrip } from './cabin-inside';
import { CabinKit, cabinLight, type Spot } from './cabin-kit';
import { paintTexture } from './canvas-textures';
import { makeRng, pickFloat } from './rng';
import { sternGoose } from './toronto/vehicle-critters';

interface Livery {
  hull: number;
  line: number;
  rail: number;
  post: number;
  deck: number;
  band: string;
  name: string;
  home: string;
  lantern: boolean;
  goose?: boolean;
}

const LIVERIES: Record<string, Livery> = {
  classic: {
    hull: 0x1d3a49,
    line: 0xd9d1bd,
    rail: 0x7c4424,
    post: 0xdcd6c6,
    deck: 0x7d6248,
    band: '#b23a2a',
    name: 'QUIET TIDE',
    home: 'LONDON',
    lantern: true,
  },
  barbie: {
    hull: 0xe667a6,
    line: 0xfdf4f6,
    rail: 0xf7eef0,
    post: 0xf4e6ea,
    deck: 0xd9b48c,
    band: '#e0458f',
    name: 'PINK PEARL',
    home: 'LONDON',
    lantern: false,
  },
  'hunger-games': {
    hull: 0xa86f26,
    line: 0xf0e6cf,
    rail: 0x7a4d2c,
    post: 0x3f6b4c,
    deck: 0x9a7650,
    band: '#d9573a',
    name: 'MARIGOLD',
    home: 'DISTRICT 4',
    lantern: true,
  },
  toronto: {
    hull: 0xf1eee4,
    line: 0x1f5b45,
    rail: 0x1f5b45,
    post: 0xf6f3ea,
    deck: 0x9b7a52,
    band: '#e8622c',
    name: 'SLOW GOOSE',
    home: 'TORONTO',
    lantern: false,
    goose: true,
  },
};

const BEAM = 2.05;
const TIP = -3.35;
const SHOULDER = -0.9;
const DECK = -1.5;
const RAIL = -0.6;

/** `along` is -1 at the port shoulder, 0 at the tip and 1 at the starboard shoulder. */
function bow(along: number, inset = 0): readonly [x: number, z: number] {
  const x = Math.sin((along * Math.PI) / 2) * (BEAM - inset);
  return [x, TIP + inset * 1.4 + (SHOULDER - TIP) * Math.abs(along) ** 2.3];
}

const POLE = bow(2 / 4.35, 0.05);
const LAMP: Spot = [POLE[0] - 0.22, RAIL + 0.9, POLE[1] + 0.09];

const sheer = (along: number) => 0.09 * (1 - along * along);

function round(inset: number, y: number, steps = 24): Spot[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const along = (i / steps) * 2 - 1;
    const [x, z] = bow(along, inset);
    return [x, y + sheer(along), z];
  });
}

function strake(low: number, high: number, inset: number, flare: number) {
  const steps = 40;
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const along = (i / steps) * 2 - 1;
    for (const [k, y] of [low, high].entries()) {
      const [x, z] = bow(along, inset + (k === 0 ? flare : 0));
      position.push(x, y + sheer(along), z);
    }
    if (i < steps) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

function deck() {
  const outline = new THREE.Shape(
    round(0.06, 0, 32)
      .map(([x, , z]) => new THREE.Vector2(x, -z))
      .concat([new THREE.Vector2(BEAM, -1), new THREE.Vector2(-BEAM, -1)])
  );
  return new THREE.ShapeGeometry(outline).rotateX(-Math.PI / 2);
}

function ringSheet({ band, name, home }: Livery) {
  return paintTexture(512, 512, (ctx) => {
    ctx.clearRect(0, 0, 512, 512);
    const between = (colour: string, from: number, to: number) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = 122;
      ctx.beginPath();
      ctx.arc(256, 256, 190, from, to);
      ctx.stroke();
    };
    between('#ece6d6', 0, Math.PI * 2);
    for (let i = 0; i < 4; i++) between(band, (i + 0.32) * (Math.PI / 2), (i + 0.68) * (Math.PI / 2));
    ctx.fillStyle = '#17212c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 50px "Gill Sans", "Helvetica Neue", Arial, sans-serif';
    [name, home].forEach((word, half) => {
      const spread = 0.23 * (half === 0 || word.length > 7 ? 0.62 : 0.8);
      [...word].forEach((letter, i) => {
        const turn = (i - (word.length - 1) / 2) * spread;
        ctx.save();
        ctx.translate(256, 256);
        ctx.rotate(half === 0 ? turn : -turn);
        ctx.fillText(letter, 0, half === 0 ? -192 : 192);
        ctx.restore();
      });
    });
    const rng = makeRng(0xb0a7);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(70, 60, 45, ${pickFloat(rng, 0.03, 0.12)})`;
      ctx.fillRect(rng() * 512, rng() * 512, pickFloat(rng, 3, 30), 2);
    }
  });
}

function fittings(kit: CabinKit, livery: Livery) {
  const brass = { stuff: 'metal', gloss: 0.8 } as const;
  const iron = { stuff: 'metal', gloss: 0.35 } as const;
  for (const x of [-0.13, 0.13])
    kit.shape(new THREE.CylinderGeometry(0.045, 0.055, 0.2, 16), 0x23282d, [x, DECK + 0.1, -2.45], iron);
  kit.pipe(
    [
      [-0.26, DECK + 0.15, -2.45],
      [0.26, DECK + 0.15, -2.45],
    ],
    0.022,
    0x23282d,
    iron
  );
  kit.block([0.5, 0.03, 0.2], 0x23282d, [0, DECK + 0.015, -2.45], iron);
  for (let i = 0; i < 6; i++) {
    const size = 0.24 - i * 0.021;
    kit.shape(
      new THREE.TorusGeometry(size, 0.02, 8, 30),
      i % 2 ? 0xa08a62 : 0xb39c72,
      [0.92, DECK + 0.02 + i * 0.027, -1.75],
      { stuff: 'cloth' },
      [Math.PI / 2 + 0.03 * Math.sin(i * 2.1), 0, 0]
    );
  }
  kit.pipe(
    [
      [0.72, DECK + 0.03, -1.86],
      [0.44, DECK + 0.03, -2.12],
      [0.24, DECK + 0.09, -2.4],
      [0.13, DECK + 0.13, -2.45],
    ],
    0.02,
    0xb39c72,
    { stuff: 'cloth' },
    8
  );
  if (!livery.lantern) return;
  const lamp = LAMP;
  const [x, z] = POLE;
  kit.pipe(
    [
      [x, RAIL, z],
      [x, RAIL + 0.9, z],
      [x - 0.04, RAIL + 1.05, z + 0.02],
      [lamp[0], lamp[1] + 0.17, lamp[2]],
    ],
    0.019,
    0x23282d,
    iron
  );
  kit.shape(new THREE.CylinderGeometry(0.02, 0.062, 0.045, 8), 0x23282d, [lamp[0], lamp[1] + 0.095, lamp[2]], iron);
  kit.shape(new THREE.CylinderGeometry(0.058, 0.05, 0.026, 8), 0x23282d, [lamp[0], lamp[1] - 0.08, lamp[2]], iron);
  for (let i = 0; i < 6; i++) {
    const turn = (i / 6) * Math.PI * 2;
    kit.pipe(
      [
        [lamp[0] + Math.cos(turn) * 0.05, lamp[1] - 0.075, lamp[2] + Math.sin(turn) * 0.05],
        [lamp[0] + Math.cos(turn) * 0.052, lamp[1] + 0.078, lamp[2] + Math.sin(turn) * 0.052],
      ],
      0.0036,
      0x23282d,
      brass,
      5
    );
  }
  kit.glow(new THREE.CylinderGeometry(0.043, 0.041, 0.138, 14), 0xffc273, 2.4, lamp);
}

function gull(light: ReturnType<typeof cabinLight>) {
  const body = new CabinKit();
  body.shape(new THREE.SphereGeometry(0.075, 12, 8), 0xe9e7e0, [0, 0, 0], {}, [0, 0, 0], [1, 0.86, 2.7]);
  body.shape(
    new THREE.ConeGeometry(0.052, 0.17, 8),
    0xf2f0ea,
    [0, 0.005, 0.24],
    {},
    [Math.PI / 2, 0, 0],
    [1.3, 1, 0.4]
  );
  body.shape(new THREE.SphereGeometry(0.05, 10, 8), 0xf4f2ec, [0, 0.024, -0.2]);
  body.shape(new THREE.ConeGeometry(0.012, 0.06, 6), 0xd39a2d, [0, 0.016, -0.27], {}, [-Math.PI / 2, 0, 0]);
  const panel = (from: number, to: number, tip: number) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.1);
    shape.lineTo(from, -0.12 + tip * 0.02);
    shape.lineTo(from, -0.12 + tip * 0.14 + to);
    shape.lineTo(0, 0.1);
    return new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2);
  };
  const bird = new THREE.Group();
  bird.add(...body.raise(light));
  const joints = [1, -1].flatMap((side) => {
    const inner = new THREE.Group();
    const outer = new THREE.Group();
    const near = new CabinKit();
    near.shape(panel(0.34, 0.2, 0), 0xc9ccd0, [0, 0, 0], {}, [0, 0, 0], [side, 1, 1]);
    const far = new CabinKit();
    far.shape(panel(0.44, 0.04, 1), 0xb9bdc4, [0, 0, 0], {}, [0, 0, 0], [side, 1, 0.8]);
    far.shape(new THREE.PlaneGeometry(0.1, 0.05).rotateX(Math.PI / 2), 0x23252a, [side * 0.41, 0.001, 0.0], {});
    inner.position.x = side * 0.04;
    outer.position.x = side * 0.34;
    inner.add(...near.raise(light), outer);
    outer.add(...far.raise(light));
    bird.add(inner);
    return [{ inner, outer, side }];
  });
  return {
    bird,
    flap: (phase: number) => {
      const beat = Math.sin(phase);
      for (const { inner, outer, side } of joints) {
        inner.rotation.z = side * (0.18 + beat * 0.42);
        outer.rotation.z = side * (-0.2 + Math.sin(phase - 0.9) * 0.38);
      }
    },
  };
}

const FLOCK = [
  { at: [-3.4, 1.7, -9], size: 1.35, pace: 9.4, drift: [-0.55, 0.14] },
  { at: [1.6, 2.9, -15], size: 1.3, pace: 8.3, drift: [-0.8, 0.05] },
  { at: [4.6, 2.2, -19], size: 1.3, pace: 8.9, drift: [-0.7, 0.1] },
] as const;

export function boatInside({ theme, steady }: CabinTrip): CabinInside {
  const livery = LIVERIES[theme] ?? LIVERIES.classic;
  const light = cabinLight([{ at: LAMP, reach: 0.6, colour: 0xffb45e, power: livery.lantern ? 0.9 : 0 }], 1);
  const kit = new CabinKit();
  const enamel = { gloss: 0.55 } as const;
  kit.shape(deck(), livery.deck, [0, DECK, 0], { stuff: 'planks', gloss: 0.28 });
  kit.shape(strake(DECK - 0.02, DECK + 0.3, 0.03, 0.06), livery.hull, [0, 0, 0], enamel);
  kit.shape(strake(DECK + 0.21, DECK + 0.235, 0.05, 0), livery.line, [0, 0, 0], enamel);
  kit.pipe(round(0.035, DECK + 0.315), 0.034, livery.rail, { stuff: 'wood', gloss: 0.6 }, 10);
  kit.pipe(round(0.05, RAIL), 0.033, livery.rail, { stuff: 'wood', gloss: 0.8 }, 12);
  for (const y of [DECK + 0.5, DECK + 0.7])
    kit.pipe(round(0.05, y), 0.0075, 0xb9bcc0, { stuff: 'metal', gloss: 0.8 }, 6);
  for (let i = -4; i <= 4; i++) {
    const along = i / 4.35;
    const [x, z] = bow(along, 0.05);
    const lift = sheer(along);
    kit.pipe(
      [
        [x, DECK + 0.3 + lift, z],
        [x, RAIL + lift, z],
      ],
      0.017,
      livery.post,
      enamel,
      10
    );
    for (const y of [DECK + 0.33, DECK + 0.5, DECK + 0.7]) {
      kit.shape(new THREE.SphereGeometry(0.026, 12, 8), livery.post, [x, y + lift, z], enamel);
    }
  }
  fittings(kit, livery);
  if (livery.goose) {
    const [x, z] = bow(0.3, 0.05);
    settled(kit, sternGoose, [x, RAIL + sheer(0.3) + 0.03, z], { turn: [0, -0.9, 0], size: 0.62 });
  }

  const [ringX, ringZ] = bow(-0.5, 0.02);
  const facing = 0.62;
  const ring: Spot = [ringX + 0.09, RAIL - 0.3, ringZ + 0.13];
  kit.shape(
    new THREE.TorusGeometry(0.235, 0.062, 14, 44),
    0xe6dfce,
    ring,
    { stuff: 'hide', gloss: 0.3 },
    [0, facing, 0],
    [1, 1, 0.8]
  );
  for (const turn of [0.7, 2.44, 3.84, 5.58]) {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    kit.shape(
      new THREE.TorusGeometry(0.066, 0.009, 8, 18),
      0xcfc3a4,
      [ring[0] + cos * 0.235 * Math.cos(facing), ring[1] + sin * 0.235, ring[2] - cos * 0.235 * Math.sin(facing)],
      { stuff: 'cloth' },
      [Math.PI / 2, facing, turn],
      [1, 1, 1]
    );
  }

  const group = new THREE.Group();
  group.add(...kit.raise(light));
  const sheet = ringSheet(livery);
  const label = new THREE.Mesh(
    new THREE.RingGeometry(0.183, 0.287, 44, 6),
    Object.assign(new THREE.MeshBasicMaterial({ map: sheet, transparent: true, depthWrite: false, fog: false }), {
      userData: { shine: 1 },
    })
  );
  const { position, uv } = label.geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const [x, y] = [position.getX(i), position.getY(i)];
    const across = (Math.hypot(x, y) - 0.235) / 0.052;
    position.setZ(i, 0.014 + 0.05 * Math.sqrt(Math.max(0, 1 - across * across * 0.75)));
    uv.setXY(i, 0.5 + x / 0.6, 0.5 + y / 0.6);
  }
  label.position.set(...ring);
  label.rotation.y = facing;
  label.renderOrder = 3;
  group.add(label);

  const flock = FLOCK.map(({ at, size, pace, drift }) => {
    const { bird, flap } = gull(light);
    bird.scale.setScalar(size);
    bird.rotation.y = 1.15;
    group.add(bird);
    return (seconds: number) => {
      const t = steady ? 1.6 : seconds;
      const glide = Math.max(0, Math.sin(t * 0.9 + at[0]));
      flap(t * pace * (1 - 0.35 * glide));
      bird.position.set(
        at[0] + drift[0] * (t - 2.2) * 1.5,
        at[1] + drift[1] * t + Math.sin(t * 1.3 + at[2]) * 0.12,
        at[2]
      );
      bird.rotation.z = Math.sin(t * 1.1 + at[0]) * 0.14;
    };
  });

  return {
    group,
    light,
    prints: [label.material],
    sheets: [sheet],
    depth: 3.6,
    roll: [0.018, 3.4],
    tick: (seconds) => {
      for (const fly of flock) fly(seconds);
    },
  };
}

import * as THREE from 'three';
import { cut } from './whirl-boot';

const KNOTS = 14;
const LONG = 1;
const LINK = LONG / (KNOTS - 1);
const STEP = 1 / 120;
const FALL = -9;
const DRAG = 9;

const TIED = [-1, 1].map((side) => ({
  from: new THREE.Vector3(side * 0.085, 0.37, 0.16),
  past: new THREE.Vector3(side * 0.93, -0.12, 0.35).normalize(),
}));
const SHAFT = { radius: 0.245, top: 0.55, behind: 0.13 };
const FOOT = { middle: new THREE.Vector3(0, -0.1, 0.08), half: new THREE.Vector3(0.2, 0.18, 0.39) };

const SIDES = 5;
const RINGS = 40;
const THICK = 0.0098;
const TIP = [
  [-0.004, 0.0125],
  [0.036, 0.0115],
  [0.042, 0.0001],
] as const;

interface Lace {
  at: THREE.Vector3[];
  was: THREE.Vector3[];
}

export class Laces {
  private readonly ends: Lace[];
  private rest = 0;
  private clock = 0;

  constructor(turn: THREE.Quaternion) {
    this.ends = TIED.map(({ from, past }) => {
      const hanging = Array.from({ length: KNOTS }, (_, i) =>
        from
          .clone()
          .addScaledVector(past, Math.min(i, 2) * LINK)
          .applyQuaternion(turn)
          .add(new THREE.Vector3(0, -Math.max(0, i - 2) * LINK, 0))
      );
      return { at: hanging, was: hanging.map((knot) => knot.clone()) };
    });
  }

  blow(dt: number, turn: THREE.Quaternion, wind: THREE.Vector3): void {
    this.rest += dt;
    const back = turn.clone().invert();
    const aside = new THREE.Vector3(wind.z, 0, -wind.x).normalize();
    const speed = wind.length();
    for (; this.rest >= STEP; this.rest -= STEP) {
      this.clock += STEP;
      for (const [nth, { at, was }] of this.ends.entries()) {
        const { from, past } = TIED[nth];
        at[0].copy(from).applyQuaternion(turn);
        at[1].copy(past).applyQuaternion(turn).multiplyScalar(LINK).add(at[0]);
        for (let i = 2; i < KNOTS; i++) this.drift(at[i], was[i], wind, aside, speed, i / (KNOTS - 1), nth);
        for (let round = 0; round < 6; round++) hold(at);
        for (let i = 2; i < KNOTS; i++) keepOff(at[i], back, turn);
      }
    }
  }

  private drift(
    at: THREE.Vector3,
    was: THREE.Vector3,
    wind: THREE.Vector3,
    aside: THREE.Vector3,
    speed: number,
    share: number,
    nth: number
  ) {
    const wave = this.clock * (11 + nth * 1.7) - share * 6 + nth * 2.1;
    const flutter = speed * Math.sqrt(share);
    const { x, y, z } = at;
    const push = (now: number, before: number, blows: number, falls = 0) =>
      2 * now - before + (falls + DRAG * (blows - (now - before) / STEP)) * STEP * STEP;
    at.set(
      push(x, was.x, wind.x + aside.x * flutter * 0.6 * Math.sin(wave)),
      push(y, was.y, wind.y + flutter * 0.42 * Math.cos(wave * 0.83), FALL),
      push(z, was.z, wind.z + aside.z * flutter * 0.6 * Math.sin(wave))
    );
    was.set(x, y, z);
  }

  draw({ attributes: { position, normal } }: THREE.BufferGeometry): void {
    let nth = 0;
    const ring = (middle: THREE.Vector3, side: THREE.Vector3, over: THREE.Vector3, thick: number) => {
      for (let k = 0; k < SIDES; k++) {
        const angle = (k / SIDES) * Math.PI * 2;
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        const [nx, ny, nz] = [side.x * c + over.x * s, side.y * c + over.y * s, side.z * c + over.z * s];
        normal.setXYZ(nth, nx, ny, nz);
        position.setXYZ(nth, middle.x + nx * thick, middle.y + ny * thick, middle.z + nz * thick);
        nth += 1;
      }
    };
    for (const { at } of this.ends) {
      const curve = new THREE.CatmullRomCurve3(at, false, 'catmullrom');
      const [way, over] = [new THREE.Vector3(), new THREE.Vector3()];
      const side = new THREE.Vector3(0.31, 0.2, 0.93);
      const spot = new THREE.Vector3();
      for (let i = 0; i <= RINGS; i++) {
        curve.getPoint(i / RINGS, spot);
        curve.getTangent(i / RINGS, way);
        side.addScaledVector(way, -side.dot(way)).normalize();
        over.crossVectors(way, side);
        ring(spot, side, over, THICK);
      }
      for (const [along, thick] of TIP) ring(spot.clone().addScaledVector(way, along), side, over, thick);
    }
    position.needsUpdate = true;
    normal.needsUpdate = true;
  }
}

function hold(at: THREE.Vector3[]) {
  const off = new THREE.Vector3();
  for (let i = 1; i + 1 < KNOTS; i++) {
    off.subVectors(at[i + 1], at[i]);
    const far = off.length() || 1;
    off.multiplyScalar((far - LINK) / far);
    if (i === 1) at[i + 1].sub(off);
    else {
      at[i].addScaledVector(off, 0.5);
      at[i + 1].addScaledVector(off, -0.5);
    }
  }
}

function keepOff(knot: THREE.Vector3, back: THREE.Quaternion, turn: THREE.Quaternion) {
  const own = knot.applyQuaternion(back);
  const z = own.z + SHAFT.behind;
  const across = Math.hypot(own.x, z);
  if (own.y < SHAFT.top && own.y > -0.1 && across < SHAFT.radius) {
    const out = SHAFT.radius / (across || 1);
    own.x *= out;
    own.z = z * out - SHAFT.behind;
  }
  const inFoot = own.clone().sub(FOOT.middle).divide(FOOT.half);
  const far = inFoot.length();
  if (far < 1)
    own.copy(
      inFoot
        .divideScalar(far || 1)
        .multiply(FOOT.half)
        .add(FOOT.middle)
    );
  own.applyQuaternion(turn);
}

export function looseLaces(): THREE.BufferGeometry {
  const each = RINGS + 1 + TIP.length;
  const corners = TIED.length * each * SIDES;
  const uv = (many: number, name: 'lace' | 'brass') => {
    const patch = new THREE.BufferGeometry();
    patch.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(many * SIDES * 2).fill(0.5), 2));
    return cut(patch, name).getAttribute('uv').array;
  };
  const one = [...uv(RINGS + 1, 'lace'), ...uv(TIP.length, 'brass')];
  const geometry = new THREE.BufferGeometry();
  for (const name of ['position', 'normal'])
    geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(corners * 3), 3));
  geometry.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(
      TIED.flatMap(() => one),
      2
    )
  );
  const index: number[] = [];
  for (const nth of TIED.keys()) {
    for (let i = 0; i + 1 < each; i++) {
      for (let k = 0; k < SIDES; k++) {
        const [a, b] = [(nth * each + i) * SIDES + k, (nth * each + i) * SIDES + ((k + 1) % SIDES)];
        index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
    }
  }
  geometry.setIndex(index);
  return geometry;
}

import * as THREE from 'three';
import { PASSING } from './room-tube';
import { lining, type Passing, passingMaterial, TubeKit, tubeLight } from './tube-light';
import { cables } from './tube-line';
import { BORE } from './tube-platform';

const PITCH = PASSING.gap;
/** Half the length of the tunnel: far enough that the next cars hide its ends. */
export const SIGHT = 3 * PITCH;
const REACH = SIGHT;
const BED = -0.72;
const SHUTTER = 0.014;
const LAMP_LONG = 0.17;
/** Must match the beams in the `lining` shader of tube-light.ts, and divide a ring evenly. */
const BEAM = 0.86;

const IRON = 0x45423f;
const RUST = 0x5a3a28;
const STEEL = 0xb8babd;

export interface BoreSize {
  x: number;
  r: number;
}

const LAMP = { turn: 0.34, inset: 0.1 };
const lampAt = ({ x, r }: BoreSize, side: number) =>
  [x + side * Math.cos(LAMP.turn) * (r - LAMP.inset), BORE.y + Math.sin(LAMP.turn) * (r - LAMP.inset)] as const;
const LAMPS = [1, -1].flatMap((side) =>
  Array.from({ length: 7 }, (_, i) => ({ side, z: (i - 3) * PITCH + (side > 0 ? 0 : PITCH / 2) }))
);

const built = new Map<string, THREE.BufferGeometry>();

export function boreShape({ x, r }: BoreSize, fine: boolean): THREE.BufferGeometry {
  const id = `${x} ${r} ${fine}`;
  const known = built.get(id);
  if (known) return known;
  const kit = new TubeKit(fine);
  const whole = [-REACH, REACH] as const;
  const low = Math.asin((BED - BORE.y) / r);
  kit.shape(lining(r, [low, Math.PI - low], whole, fine ? 48 : 24), IRON, [x, BORE.y, 0], {
    ground: 'lining',
    gloss: 0.4,
  });
  kit.shape(new THREE.PlaneGeometry(2 * Math.cos(low) * r, 2 * REACH).rotateX(-Math.PI / 2), 0x3a342d, [x, BED, 0], {
    ground: 'ballast',
    gloss: 0.05,
  });
  for (const [off, wide, high] of [
    [0.72, 0.066, 0.15],
    [-0.72, 0.066, 0.15],
    [0, 0.085, 0.11],
  ]) {
    kit.box([wide, high, 2 * REACH], RUST, [x + off, BED + high / 2, 0], { gloss: 0.2 });
    kit.box([wide * 0.8, 0.012, 2 * REACH], STEEL, [x + off, BED + high + 0.004, 0], { ground: 'steel', gloss: 0.92 });
  }
  const wires = new TubeKit(false);
  for (const side of [1, -1])
    cables(fine ? kit : wires, whole, (turn, inset) => [
      x + side * Math.cos(turn) * (r - inset),
      BORE.y + Math.sin(turn) * (r - inset),
    ]);
  for (const { side, z } of LAMPS) {
    const [lx, ly] = lampAt({ x, r }, side);
    kit.block([0.05, 0.14, 0.26], 0x2d2f31, [lx + side * 0.045, ly, z], { gloss: 0.3 }, undefined, 0.02);
    for (const dz of [-0.05, 0.05])
      kit.shape(new THREE.TorusGeometry(0.05, 0.004, 5, 10), 0x2d2f31, [lx - side * 0.004, ly, z + dz]);
  }
  const [solid] = kit.geometries();
  built.set(id, solid);
  return solid;
}

export interface Bore {
  group: THREE.Group;
  run: (metres: number, speed: number, open: readonly [number, number]) => void;
}

export function createBore(size: BoreSize, fine: boolean, calm: boolean): Bore {
  const group = new THREE.Group();
  const lamp = {
    gap: PITCH,
    span: [-REACH - PITCH, REACH + PITCH] as const,
    colour: 0xffcf96,
    power: 2.3,
    reach: 1.15,
  };
  const glow = { gap: 0, first: 0, span: [-20, 20] as const, colour: 0xffdca8, power: 0.3, reach: 0.55 };
  const light = tubeLight(
    [
      { ...lamp, at: lampAt(size, 1), first: 0 },
      { ...lamp, at: lampAt(size, -1), first: PITCH / 2 },
      { ...glow, at: [size.x + size.r - 0.6, 1.4] },
      { ...glow, at: [size.x - size.r + 0.6, 1.4] },
    ],
    0x1f1d1c,
    [size.x, BORE.y, (Math.round((2 * Math.PI * size.r) / BEAM) * BEAM) / (2 * Math.PI)]
  );
  const passing: Passing = { slide: { value: 0 }, cut: { value: new THREE.Vector2(0, 0) } };
  const walls = new THREE.Mesh(boreShape(size, fine), passingMaterial(light, passing));
  walls.onBeforeRender = (_, __, camera) => {
    walls.worldToLocal(light.eye.value.setFromMatrixPosition(camera.matrixWorld));
  };
  const shine = new THREE.MeshBasicMaterial({ color: 0xffd7a0 });
  const bulbs = new THREE.InstancedMesh(
    new THREE.CapsuleGeometry(0.036, 0.1, 4, 8).rotateX(Math.PI / 2),
    shine,
    LAMPS.length
  );
  bulbs.frustumCulled = false;
  group.add(walls, bulbs);
  const [place, spot, still, length] = [
    new THREE.Matrix4(),
    new THREE.Vector3(),
    new THREE.Quaternion(),
    new THREE.Vector3(1, 1, 1),
  ];
  return {
    group,
    run(metres, speed, [from, to]) {
      const over = ((metres % PITCH) + PITCH) % PITCH;
      group.position.z = -over;
      passing.slide.value = metres - over;
      passing.cut.value.set(from + over, to + over);
      const rush = calm ? 0 : Math.abs(speed) * SHUTTER;
      light.rush.value = Math.max(rush, calm ? Math.min(0.3, Math.abs(speed) * 0.03) : 0);
      const smear = (LAMP_LONG + rush) / LAMP_LONG;
      shine.color.set(0xffd7a0).multiplyScalar((calm ? 1.6 : 3.4) / Math.sqrt(smear));
      for (const [i, { side, z }] of LAMPS.entries()) {
        const hidden = z > from + over && z < to + over;
        const [x, y]: readonly number[] = lampAt(size, side);
        spot.set(x, y, z);
        bulbs.setMatrixAt(i, place.compose(spot, still, length.set(1, 1, smear).multiplyScalar(hidden ? 0 : 1)));
      }
      bulbs.instanceMatrix.needsUpdate = true;
    },
  };
}

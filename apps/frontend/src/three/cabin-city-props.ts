import * as THREE from 'three';
import { CabinKit, type CabinLight, type Spot } from './cabin-kit';
import { ShowKit } from './panem-vehicles';
import { passenger } from './toronto/vehicle-critters';

const CLOTH = { stuff: 'cloth', gloss: 0.08 } as const;

export function settled(
  kit: CabinKit,
  draw: (own: ShowKit) => void,
  at: Spot,
  { turn = [0, 0, 0], size = 1 }: { turn?: Spot; size?: number } = {}
) {
  const own = new ShowKit(true);
  draw(own);
  const place = new THREE.Matrix4().compose(
    new THREE.Vector3(...at),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
    new THREE.Vector3(size, size, size)
  );
  const { satin, lacquer } = own.done();
  if (satin) kit.painted(satin.applyMatrix4(place), CLOTH);
  if (lacquer) kit.painted(lacquer.applyMatrix4(place), { gloss: 0.7 });
}

const ICING = [0xf08bb4, 0x6b3f24, 0xf6e7c4, 0xf08bb4, 0xe9c873, 0x6b3f24] as const;

export function donutBox(kit: CabinKit, [x, y, z]: Spot, size = 1) {
  const card = { gloss: 0.15 } as const;
  const [w, d, h] = [0.3 * size, 0.2 * size, 0.06 * size];
  kit.block([w, 0.006, d], 0xf3d7c4, [x, y, z], card, undefined, 0.002);
  for (const side of [-1, 1]) {
    kit.block([w, h, 0.005], 0xf0b9a4, [x, y + h / 2, z + (side * d) / 2], card, undefined, 0.002);
    kit.block([0.005, h, d], 0xf0b9a4, [x + (side * w) / 2, y + h / 2, z], card, undefined, 0.002);
  }
  kit.block([w, d * 0.9, 0.005], 0xf0b9a4, [x, y + h + d * 0.2, z - d * 0.86], card, [-1.05, 0, 0], 0.002);
  ICING.forEach((colour, i) => {
    if (i === 4) return;
    const at: Spot = [x + ((i % 3) - 1) * w * 0.31, y + 0.022 * size, z + (i < 3 ? -1 : 1) * d * 0.24];
    const flat: Spot = [Math.PI / 2, 0, 0];
    kit.shape(new THREE.TorusGeometry(0.027 * size, 0.017 * size, 10, 22), 0xc98d4e, at, { gloss: 0.3 }, flat);
    const top: Spot = [at[0], at[1] + 0.007 * size, at[2]];
    kit.shape(new THREE.TorusGeometry(0.027 * size, 0.0155 * size, 10, 22), colour, top, { gloss: 0.75 }, flat);
  });
}

export class Stowaway {
  readonly group = new THREE.Group();
  readonly head = new THREE.Group();
  readonly arm = new THREE.Group();

  constructor(light: CabinLight, at: Spot, { size = 1, turn = 0 } = {}) {
    const parts = passenger();
    const raise = (draw: (own: ShowKit) => void) => {
      const kit = new CabinKit();
      settled(kit, draw, [0, 0, 0]);
      return kit.raise(light);
    };
    this.head.position.set(0, 0.25, -0.02);
    this.arm.position.set(0.09, 0.15, -0.02);
    this.head.add(...raise(parts.head));
    this.arm.add(...raise(parts.arm));
    this.group.add(...raise(parts.body), this.head, this.arm);
    this.group.position.set(...at);
    this.group.rotation.y = turn;
    this.group.scale.setScalar(size);
  }
}

/** `x`, `y` and the size in pixels of a sheet this wide and high, from its top left corner. */
export function cropped(
  shape: THREE.BufferGeometry,
  [x, y, w, h]: readonly [number, number, number, number],
  [wide, high]: readonly [number, number]
) {
  const { uv } = shape.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (x + uv.getX(i) * w) / wide, 1 - (y + (1 - uv.getY(i)) * h) / high);
  }
  return shape;
}

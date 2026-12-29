import * as THREE from 'three';
import { limb } from './stagecraft/bank-limb';
import { bevelled } from './street-furniture';
import type { Layer, Point, StreetKit } from './street-kit';

const [BRASS, BRIGHT, STEEL, HOLE] = [0xc99542, 0xecc678, 0x8d8a94, 0x120c08];

export function padlock(kit: StreetKit, at: Point, size: number, layer: Layer = 'solid') {
  const all: Point = [size, size, size];
  kit.at(...at, 0, () => {
    const s = (share: number) => share * size;
    kit.shape(bevelled(1, 0.95, 0.43, 0.14), layer, BRASS, [0, 0, 0], all);
    kit.shape(bevelled(0.58, 0.62, 0.06, 0.024), layer, BRIGHT, [0, 0, s(0.225)], all);
    kit.ball(layer, HOLE, [0, s(0.09), s(0.258)], [s(0.09), s(0.09), s(0.02)]);
    kit.slab(layer, HOLE, [0, s(-0.07), s(0.258)], [s(0.066), s(0.24), s(0.03)]);
    for (const x of [-0.36, 0.36])
      for (const y of [-0.34, 0.34]) kit.ball(layer, BRIGHT, [s(x), s(y), s(0.215)], [s(0.05), s(0.05), s(0.03)]);
    const arch = Array.from({ length: 7 }, (_, i) => {
      const turn = (i / 6) * Math.PI;
      return [-0.3 * Math.cos(turn), 0.68 + 0.3 * Math.sin(turn), 0, 0.072] as const;
    });
    const bow = limb([[-0.3, 0.4, 0, 0.072], ...arch, [0.3, 0.4, 0, 0.072]], { sides: 7, steps: 16 });
    kit.shape(bow, layer, STEEL, [0, 0, 0], all);
    bow.dispose();
    for (const x of [-0.3, 0.3]) kit.shape(bevelled(0.22, 0.08, 0.22, 0.03), layer, BRIGHT, [s(x), s(0.5), 0], all);
  });
}

const LINK = new THREE.TorusGeometry(1, 0.27, 5, 10);
const PLAIN_LINK = new THREE.TorusGeometry(1, 0.27, 3, 7);

interface Links {
  size: number;
  colour: number;
  layer?: Layer;
  near?: boolean;
  closed?: boolean;
}

export function chain(
  kit: StreetKit,
  line: readonly THREE.Vector3[],
  { size, colour, layer = 'solid', near = kit.fine, closed = false }: Links
) {
  const curve = new THREE.CatmullRomCurve3([...line], closed, 'centripetal');
  const count = Math.round(curve.getLength() / (size * (near ? 1.9 : 3)) / 2) * 2;
  const long = near ? 1.45 : 2.2;
  const axis = new THREE.Vector3(1, 0, 0);
  const way = new THREE.Quaternion();
  for (let i = 0; i < count + (closed ? 0 : 1); i++) {
    way.setFromUnitVectors(axis, curve.getTangentAt(i / count));
    way.multiply(new THREE.Quaternion().setFromAxisAngle(axis, (i % 2) * (Math.PI / 2) + 0.4));
    const stretched = new THREE.Vector3(size * long, size, size);
    kit.within(new THREE.Matrix4().compose(curve.getPointAt(i / count), way, stretched), () =>
      kit.shape(near ? LINK : PLAIN_LINK, layer, colour, [0, 0, 0], [1, 1, 1])
    );
  }
}

import * as THREE from 'three';
import { DISC } from './front-shapes';
import { BULB, type Point, StreetKit } from './street-kit';

/** Every stretch where both sides of the road have a wall at this height to hang from. */
const STRETCHES = [19, 31, 41, 62] as const;
const WALL = 8.24;
const ANCHOR = 9;
const SAG = 0.4;
const SWAGS = 8;
const STAR = 7.45;

const WARM = new THREE.Color(4.6, 2.3, 0.67);
const COOL = new THREE.Color(0.62, 1.83, 3.8);

const wire = (x: number) => ANCHOR - SAG * (1 - (x / WALL) ** 2);

type Bulb = readonly [x: number, y: number, colour: THREE.Color];

export function garlandBulbs(): Bulb[] {
  const bulbs: Bulb[] = [];
  const width = (WALL * 2) / SWAGS;
  for (let j = -33; j <= 33; j++) {
    const x = j * 0.248;
    const along = (((x + WALL) % width) / width) * 2 - 1;
    bulbs.push([x, wire(x) - 0.52 * (1 - along * along) - 0.03, j % 5 === 0 ? COOL : WARM]);
    if (j % 4 === 2) bulbs.push([x, wire(x) - 0.05, COOL]);
  }
  for (let i = 0; i < 16; i++) {
    const [a, b] = [(i * Math.PI) / 8, ((i + 1) * Math.PI) / 8];
    const [r, s] = i % 2 === 0 ? [1.12, 0.44] : [0.44, 1.12];
    for (let k = 0; k < 5; k++) {
      const t = k / 5;
      bulbs.push([
        Math.sin(a) * r * (1 - t) + Math.sin(b) * s * t,
        STAR + Math.cos(a) * r * (1 - t) + Math.cos(b) * s * t,
        WARM,
      ]);
    }
  }
  bulbs.push([0, STAR, COOL]);
  return bulbs;
}

function hangings(kit: StreetKit) {
  const steel = 0x24222a;
  for (let i = 0; i < 12; i++) {
    const [a, b] = [(i / 6 - 1) * WALL, ((i + 1) / 6 - 1) * WALL];
    kit.rod('iron', steel, [a, wire(a), 0], [b, wire(b), 0], 0.016);
  }
  for (const side of [-1, 1]) {
    kit.shape(DISC, 'iron', steel, [side * WALL, ANCHOR, 0], [0.11, 0.11, 1], [0, (-side * Math.PI) / 2, 0]);
    kit.box('iron', steel, [side * (WALL - 0.08), ANCHOR - 0.05, 0], [0.18, 0.1, 0.06]);
    kit.rod('iron', steel, [side * 0.42, wire(0.4), 0], [side * 0.17, STAR + 0.95, 0], 0.01);
  }
  for (let i = 0; i < 16; i++) {
    const at = (k: number): Point => {
      const r = k % 2 === 0 ? 1.12 : 0.44;
      return [Math.sin((k * Math.PI) / 8) * r, STAR + Math.cos((k * Math.PI) / 8) * r, -0.03];
    };
    kit.rod('iron', steel, at(i), at(i + 1), 0.014);
  }
}

export function garlands(roads: THREE.Group, fine: boolean) {
  const bulbs = garlandBulbs();
  if (fine) {
    const kit = new StreetKit(true);
    for (let arm = 0; arm < 4; arm++) {
      for (const z of STRETCHES) {
        kit.at(0, 0, 0, (arm * Math.PI) / 2, () =>
          kit.at(0, 0, z, 0, () => {
            hangings(kit);
            for (const [x, y, colour] of bulbs) kit.shape(BULB, 'glow', colour, [x, y, 0], [0.042, 0.05, 0.042]);
          })
        );
      }
    }
    for (const [layer, batch] of kit.layers) {
      const finish =
        layer === 'glow'
          ? new THREE.MeshBasicMaterial({ vertexColors: true })
          : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4 });
      roads.add(new THREE.Mesh(batch.geometry(), finish));
    }
    return;
  }
  const up = new THREE.Vector3(0, 1, 0);
  const point = new THREE.Vector3();
  const [places, colours]: [number[], number[]] = [[], []];
  for (let arm = 0; arm < 4; arm++) {
    for (const z of STRETCHES) {
      for (const [x, y, colour] of bulbs) {
        point.set(x, y, z).applyAxisAngle(up, (arm * Math.PI) / 2);
        places.push(point.x, point.y, point.z);
        colours.push(colour.r, colour.g, colour.b);
      }
    }
  }
  const dots = new THREE.BufferGeometry();
  dots.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  dots.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  roads.add(new THREE.Points(dots, new THREE.PointsMaterial({ size: 0.09, vertexColors: true })));
}

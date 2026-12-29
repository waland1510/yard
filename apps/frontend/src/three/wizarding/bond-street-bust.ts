import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { around, Sculpt, type Station, station } from '../figure-sculpt';
import { modelled } from '../modelled';
import { bevelled } from '../street-furniture';
import { lit, type Point, type StreetKit } from '../street-kit';
import { inlaid, ringed } from '../wizard-lathe';

const SIZE = 1.34;
const [GOLD, PIPING] = [0xb8842c, 0x9a6c24];
const [NECK, RISE] = [1.24, 0.08];

const CHEST: readonly Station[] = [
  [0, 0.235, 0.165, 0.15],
  [0.12, 0.25, 0.18, 0.155],
  [0.34, 0.295, 0.225, 0.165],
  [0.52, 0.335, 0.262, 0.17],
  [0.68, 0.362, 0.235, 0.172],
  [0.82, 0.385, 0.185, 0.165],
  [0.905, 0.345, 0.155, 0.15],
  [0.965, 0.225, 0.13, 0.13],
  [1.01, 0.145, 0.118, 0.12],
  [1.08, 0.112, 0.108, 0.108],
  [NECK, 0.1, 0.1, 0.1],
];

function onChest(angle: number, y: number, out: number) {
  const spot = (a: number, up: number) => {
    const [x, z] = around(station(CHEST, up), a);
    return new THREE.Vector3(x, up, z);
  };
  const [at, step] = [spot(angle, y), 0.01];
  const way = spot(angle + step, y)
    .sub(spot(angle - step, y))
    .cross(spot(angle, y + step).sub(spot(angle, y - step)))
    .normalize();
  return { at: at.addScaledVector(way, out), way };
}

const KNOB = inlaid(
  [
    [0.1, 0, 0x8a6428],
    [0.125, 0.01, 0xd8a040],
    [0.125, 0.035, 0xf0cc7c],
    [0.04, 0.05, 0x8a6428],
    [0.03, 0.075, 0xd8a040],
    [0.058, 0.105, 0xf0cc7c],
    [0.046, 0.145, 0xd8a040],
    [0, 0.16, 0xf0cc7c],
  ],
  16
);

export function bust(kit: StreetKit, at: Point) {
  const near = kit.fine;
  const [rows, columns] = near ? [26, 32] : [12, 14];
  kit.at(...at, 0, () => {
    kit.shape(bevelled(0.92, RISE, 0.66, 0.024), 'solid', 0x2a1838, [0, RISE / 2, 0], WHOLE);
    const velvet = new Sculpt()
      .sheet(rows, columns, (r, c) => {
        const y = (r / (rows - 1)) * NECK;
        const angle = (c / columns) * Math.PI * 2;
        const [x, z] = around(station(CHEST, y), angle);
        return { x, y, z, tone: 0.86 + 0.24 * Math.sin(y * 5 + Math.cos(angle * 2)) };
      })
      .finish();
    const size: Point = [SIZE, SIZE, SIZE];
    kit.shape(velvet, 'solid', 0x532a72, [0, RISE, 0], size);
    velvet.dispose();
    kit.shape(KNOB, 'solid', 0xffffff, [0, RISE + NECK * SIZE - 0.008, 0], size);
    if (!near) return;
    for (const angle of [-2.45, -0.72, 0.72, 2.45]) {
      const seam = ringed(
        Array.from({ length: 11 }, (_, i) => {
          const y = 0.01 + (i / 10) * 1.21;
          return [...onChest(angle, y, 0.001).at.toArray(), 0.0042] as const;
        }),
        [PIPING, GOLD],
        { rings: 40, sides: 4 }
      );
      kit.shape(seam, 'solid', 0xffffff, [0, RISE, 0], size);
      seam.dispose();
    }
  });
}

function brilliant(sides: number) {
  const [spots, tones]: number[][] = [[], []];
  const ring = (i: number, r: number, z: number, half = 0) => {
    const a = ((i + half) / sides) * Math.PI * 2;
    return [Math.sin(a) * r, Math.cos(a) * r, z];
  };
  const facet = (tone: number, ...corners: number[][]) => {
    spots.push(...corners.flat());
    for (let i = 0; i < 3; i++) tones.push(tone, tone, tone);
  };
  for (let i = 0; i < sides; i++) {
    const [a, b] = [ring(i, 0.5, 0.42, 0.5), ring(i + 1, 0.5, 0.42, 0.5)];
    const [c, d] = [ring(i, 1, 0.1), ring(i + 1, 1, 0.1)];
    const shine = 0.55 + 0.6 * (0.5 + 0.5 * Math.cos((i / sides) * Math.PI * 2 - 0.7));
    facet(1.3 - (i % 3) * 0.12, [0, 0, 0.42], b, a);
    facet(shine, c, a, d);
    facet(shine * (i % 2 ? 0.7 : 1.25), d, a, b);
    facet(0.4, c, d, [0, 0, -0.3]);
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.computeVertexNormals();
  return made;
}

const SETTING = inlaid(
  [
    [0, -0.4, 0x6a4818],
    [0.8, -0.2, 0x9a6c24],
    [1.12, 0.02, 0xd8a040],
    [1.18, 0.12, 0xffe08a],
    [1.02, 0.14, 0xc08a30],
  ],
  12
);

const BEADS = 17;

export function cursedNecklace(group: THREE.Group, [x, y, z]: Point) {
  const [stone, drop] = [brilliant(8), brilliant(12)];
  const set = (
    kit: StreetKit,
    gem: THREE.BufferGeometry,
    hue: THREE.Color,
    place: ReturnType<typeof onChest>,
    [w, h]: readonly [number, number]
  ) => {
    const facing = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), place.way);
    kit.within(new THREE.Matrix4().compose(place.at, facing, new THREE.Vector3(1, 1, 1)), () => {
      kit.shape(SETTING, 'solid', 0xffffff, [0, 0, 0], [w, w, h], [Math.PI / 2, 0, 0]);
      kit.shape(gem, 'solid', hue, [0, 0, 0], [w, h, w]);
    });
  };
  const gems = new THREE.Mesh(
    modelled((kit) => {
      const line = Array.from({ length: BEADS }, (_, i) => {
        const t = (i / (BEADS - 1)) * 2 - 1;
        return onChest(1.32 * Math.sign(t) * Math.abs(t) ** 1.25, 0.665 + 0.325 * Math.abs(t) ** 1.5, 0.014);
      });
      const behind = Array.from({ length: 9 }, (_, i) => onChest(1.32 + ((i + 1) / 10) * 3.64, 0.99, 0.008));
      const round = [...line, ...behind];
      round.forEach(({ at }, i) => {
        const next = round[(i + 1) % round.length].at;
        kit.rod('solid', GOLD, at.toArray(), next.toArray(), 0.0045);
      });
      line.forEach((place, i) => {
        const size = 0.019 + 0.021 * (1 - Math.abs((i / (BEADS - 1)) * 2 - 1));
        set(kit, stone, i % 2 ? lit(0xfff0b0, 1.1) : lit(0x4dffa4, 1.3), place, [size, size]);
      });
      set(kit, drop, lit(0x4dffa4, 1.7), onChest(0, 0.535, 0.02), [0.078, 0.1]);
      set(kit, stone, lit(0xfff0b0, 1.2), onChest(0, 0.4, 0.016), [0.02, 0.03]);
    }),
    new THREE.MeshBasicMaterial({ vertexColors: true })
  );
  for (const shape of [stone, drop]) shape.dispose();
  gems.name = 'cursed-necklace';
  gems.scale.setScalar(SIZE);
  group.add(gems);
  return (t: number) => {
    const at = t % 7;
    const leap = at > 5 ? Math.abs(Math.sin((at - 5) * Math.PI * 1.5)) * (1 - (at - 5) / 2) : 0;
    gems.position.set(x + leap * Math.sin(t * 31) * 0.05, y + RISE + leap * 0.12, z + leap * 0.12);
    gems.rotation.z = leap * Math.sin(t * 23) * 0.12;
    gems.material.color.setScalar(0.72 + 0.28 * Math.sin(t * 2.3) + leap * 0.8);
  };
}

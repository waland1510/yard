import * as THREE from 'three';
import { PIAZZA_BEAT } from '../../core/piazza-waltz';
import { smooth } from '../figure-sculpt';
import type { Stage } from '../world-set';

const SPRING = 6.39;
const WAX = [0xfff0d2, 0xffe6bd, 0xf8dfb4];

/** The wax is painted as its own flame would light it: bright at the top and dim at the foot. */
function candle(sides: number, blaze: number) {
  const profile = [
    [0, 0, 0.16],
    [0.05, 0, 0.24],
    [0.048, 0.22, 0.52],
    [0.05, 0.36, 1.05],
    [0.036, 0.385, 1.5],
    [0, 0.37, 2],
  ] as const;
  const wick = 0.37;
  const flame = [
    [0, 0, [1.4, 0.5, 0.2]],
    [0.022, 0.035, [6, 3, 0.9]],
    [0.017, 0.075, [7, 4.2, 1.4]],
    [0, 0.16, [4.4, 1.9, 0.5]],
  ] as const;
  const [positions, colours, order]: number[][] = [[], [], []];
  const turn = (rows: readonly { r: number; y: number; tone: readonly number[] }[]) => {
    const first = positions.length / 3;
    for (const { r, y, tone } of rows)
      for (let i = 0; i <= sides; i++) {
        const angle = (i / sides) * Math.PI * 2;
        positions.push(Math.cos(angle) * r, y, Math.sin(angle) * r);
        colours.push(...tone);
      }
    for (let row = 0; row < rows.length - 1; row++)
      for (let i = 0; i < sides; i++) {
        const a = first + row * (sides + 1) + i;
        const b = a + sides + 1;
        order.push(a, b, a + 1, a + 1, b, b + 1);
      }
  };
  turn(profile.map(([r, y, light]) => ({ r, y, tone: [light, light * 0.78, light * 0.52] })));
  turn(flame.map(([r, y, tone]) => ({ r: r * 1.5, y: wick + y * 1.25, tone: tone.map((part) => part * blaze) })));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setIndex(order);
  return geometry;
}

/** The market roof carries on over the square in candles, so that the arch seems to open out of them. */
export function floatingCandles({ kit, group, rng, fine, onTick }: Stage) {
  const [arches, each, indoors] = fine ? [14, 21, 48] : [8, 11, 18];
  const spots: { x: number; y: number; z: number; tall: number; late: number }[] = [];
  const add = (x: number, y: number, z: number) =>
    spots.push({ x, y, z, tall: 0.75 + rng() * 0.75, late: rng() * Math.PI * 2 });
  for (let i = 0; i < arches; i++) {
    const z = -18.9 + (i / (arches - 1)) * 12.6;
    for (let k = 0; k < each; k++) {
      const angle = 0.13 + ((k + 0.5 + (rng() - 0.5) * 0.7) / each) * (Math.PI - 0.26);
      const r = 5.5 + (rng() - 0.35) * 0.9;
      add(Math.cos(angle) * r, SPRING + Math.sin(angle) * r, z + (rng() - 0.5) * 0.9);
    }
  }
  for (let i = 0; i < indoors; i++) add((rng() - 0.5) * 9.4, 3.3 + rng() * 1.7, -21.2 - rng() * 8);

  const wax = new THREE.MeshBasicMaterial({ vertexColors: true });
  wax.userData.surface = 'none';
  const mesh = new THREE.InstancedMesh(fine ? candle(9, 1) : candle(6, 0.32), wax, spots.length);
  mesh.name = 'floating-candles';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  spots.forEach((_, i) => {
    mesh.setColorAt(i, new THREE.Color(WAX[i % WAX.length]));
  });
  group.add(mesh);
  const pose = new THREE.Object3D();
  onTick((t, seconds = t) => {
    const bar = seconds / PIAZZA_BEAT / 3;
    spots.forEach(({ x, y, z, tall, late }, i) => {
      const u = (((bar + (z + 6) * 0.09) % 1) + 1) % 1;
      const wave = smooth(0, 0.22, u) * (1 - smooth(0.22, 0.95, u));
      pose.position.set(x, y + 0.09 * Math.sin(seconds * 0.9 + late) + 0.26 * wave, z);
      pose.rotation.set(0.04 * Math.sin(seconds * 0.7 + late), 0, 0.04 * Math.cos(seconds * 0.8 + late));
      pose.scale.set(1.15, tall * 1.15, 1.15);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  for (const [x, y, z] of [
    [-4.6, 8.4, -10.5],
    [4.6, 8.4, -10.5],
    [0, 4.4, -22.5],
  ] as const)
    kit.light({ colour: 0xffb464, intensity: 0.5, reach: 11, size: 1.6 }, [x, y, z]);
}

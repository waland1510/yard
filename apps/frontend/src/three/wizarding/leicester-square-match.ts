import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { modelled } from '../modelled';
import { lit } from '../street-kit';
import { SWIFTS, WYVERNS } from './leicester-square-art';

export const HOOPS = [
  { x: -5, y: 16.6, r: 1.45 },
  { x: 0, y: 18.6, r: 1.65 },
  { x: 5, y: 16.6, r: 1.45 },
] as const;
export const HOOP_Z = -25;

type Way = (t: number, into: THREE.Vector3) => THREE.Vector3;

/** In and out of all three hoops, again and again. */
const threaded: Way = (t, into) => {
  const a = t * 0.62 + 4.3;
  return into.set(5 * Math.sin(a), 17.6 + Math.cos(2 * a), HOOP_Z + 4.2 * Math.sin(2 * a));
};

const round =
  (seat: number, way: number, from: number): Way =>
  (t, into) => {
    const a = way * t * (0.56 + seat * 0.035) + from;
    return into.set(
      (13.4 - seat * 1.1) * Math.sin(a),
      15.6 + 2 * Math.sin(2 * a + seat * 1.9) + 0.6 * Math.sin(t * 1.3 + seat),
      -26.4 + (4.6 + seat * 0.5) * Math.cos(a)
    );
  };

const rider = ({ field, trim }: { field: number; trim: number }) =>
  modelled((kit) => {
    kit.rod('solid', 0x8a5a32, [0, 0, 1.4], [0, 0, -0.75], 0.035);
    kit.shape(CONE, 'solid', 0xc99a52, [0, 0, -1.6], [0.24, 1, 0.24], [Math.PI / 2, 0, 0]);
    kit.shape(CONE, 'solid', field, [0, 0.02, -0.3], [0.34, 1.02, 0.36], [0.8, 0, 0]);
    kit.slab('solid', field, [0, 0.28, -0.98], [0.74, 0.05, 1.3], [-0.12, 0, 0]);
    kit.slab('solid', trim, [0, 0.315, -1.08], [0.28, 0.05, 1.1], [-0.12, 0, 0]);
    for (const side of [-1, 1]) {
      kit.rod('solid', field, [side * 0.16, 0.58, 0.32], [side * 0.05, 0.06, 0.86], 0.075);
      kit.rod('solid', 0xf3ead6, [side * 0.14, 0.05, -0.2], [side * 0.16, -0.3, -0.62], 0.075);
      kit.rod('solid', 0x3a2418, [side * 0.16, -0.3, -0.62], [side * 0.16, -0.22, -0.95], 0.08);
    }
    kit.ball('solid', 0xe2b592, [0, 0.82, 0.52], [0.16, 0.18, 0.17]);
    kit.ball('solid', trim, [0, 0.93, 0.48], [0.18, 0.13, 0.2]);
    for (let i = 0; i < 4; i++)
      kit.slab(
        'solid',
        i % 2 ? field : trim,
        [0.05, 0.68 + i * 0.03, 0.2 - i * 0.36],
        [0.17, 0.05, 0.38],
        [0.1, 0.06, 0]
      );
  });

const flier = (paint: THREE.Material, shape: THREE.BufferGeometry, count: number, name: string) => {
  const mesh = new THREE.InstancedMesh(shape, paint, count);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return mesh;
};

/** The final, all round the building. The ball is as hard to see as it should be, but it leaves sparks. */
export function match(group: THREE.Group, spark: THREE.Texture, fine: boolean) {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  const size = fine ? 5 : 3;
  const teams = [SWIFTS, WYVERNS].map((colours, side) => ({
    mesh: flier(paint, rider(colours), size, ['soho-swifts', 'wapping-wyverns'][side]),
    ways: Array.from({ length: size }, (_, seat): Way => {
      if (seat) return round(seat + side * 0.5, side ? -1 : 1, 0.3 + (seat + side * 0.5) * (Math.PI / 2));
      return (t, into) =>
        threaded(t - 0.75 - side * 0.5, into).add({ x: side ? 0.5 : -0.4, y: side ? -0.2 : 0.3, z: 0 });
    }),
  }));
  const gold = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const ball = new THREE.Mesh(
    modelled((kit) => kit.ball('solid', lit(0xffc64a, 2.6), [0, 0, 0], [0.2, 0.2, 0.2])),
    gold
  );
  ball.name = 'golden-ball';
  const wings = flier(
    gold,
    modelled((kit) => {
      kit.ball('solid', lit(0xfff0c0, 1.6), [0.5, 0.06, 0], [0.42, 0.03, 0.13]);
      kit.ball('solid', lit(0xffe08a, 1.5), [0.36, 0.02, -0.12], [0.26, 0.03, 0.1]);
    }),
    2,
    'golden-ball-wings'
  );
  const crumbs = 26;
  const trail = new THREE.BufferAttribute(new Float32Array(crumbs * 3), 3);
  const fading = new Float32Array(crumbs * 3);
  for (let i = 0; i < crumbs; i++) {
    const glow = lit(0xffc04a, 2.4 * (1 - i / crumbs) ** 1.6);
    fading.set([glow.r, glow.g, glow.b], i * 3);
  }
  const dust = new THREE.BufferGeometry().setAttribute('position', trail);
  dust.setAttribute('color', new THREE.BufferAttribute(fading, 3));
  const sparks = new THREE.Points(
    dust,
    new THREE.PointsMaterial({
      size: 0.42,
      map: spark,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  sparks.name = 'golden-ball-sparks';
  sparks.frustumCulled = false;
  group.add(ball, wings, sparks, ...teams.map(({ mesh }) => mesh));
  const [here, ahead, seat] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Object3D()];
  return (t: number) => {
    for (const { mesh, ways } of teams) {
      for (const [i, way] of ways.entries()) {
        way(t, here);
        way(t + 0.12, ahead);
        const turn = Math.atan2(ahead.x - here.x, ahead.z - here.z);
        const climb = Math.asin((ahead.y - here.y) / Math.max(0.01, ahead.distanceTo(here)));
        way(t + 0.5, ahead);
        const later = Math.atan2(ahead.x - here.x, ahead.z - here.z);
        const lean = Math.atan2(Math.sin(later - turn), Math.cos(later - turn));
        seat.position.copy(here);
        seat.rotation.set(-climb * 0.5, turn, THREE.MathUtils.clamp(-lean * 1.3, -0.6, 0.6), 'YXZ');
        seat.scale.setScalar(1.35);
        seat.updateMatrix();
        mesh.setMatrixAt(i, seat.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    threaded(t, ball.position);
    ball.position.y += 0.25 * Math.sin(t * 5.3);
    for (const [i, side] of [-1, 1].entries()) {
      seat.position.copy(ball.position);
      seat.rotation.set(0, side < 0 ? Math.PI : 0, 0.3 + 0.7 * Math.sin(t * 24), 'YXZ');
      seat.scale.setScalar(1.3);
      seat.updateMatrix();
      wings.setMatrixAt(i, seat.matrix);
    }
    wings.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < crumbs; i++) {
      threaded(t - i * 0.045, here);
      trail.setXYZ(i, here.x, here.y + 0.25 * Math.sin((t - i * 0.045) * 5.3) - (i / crumbs) ** 2 * 0.8, here.z);
    }
    trail.needsUpdate = true;
  };
}

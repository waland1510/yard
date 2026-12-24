import * as THREE from 'three';
import { CENTRE, RADIUS } from '../oxford-lights';
import { makeRng } from '../rng';
import { LONG, skin, stiletto } from './oxford-circus-stiletto';

const sequinned = () => {
  const paint = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.3,
    side: THREE.DoubleSide,
  });
  paint.userData.surface = 'none';
  return paint;
};

/** Goes round on its stand and winks at whoever looks. */
export function starShoe(group: THREE.Group, spark: THREE.Texture, fine: boolean, y: number, z: number) {
  const [steps, around] = fine ? [84, 42] : [28, 14];
  const shape = stiletto({ leather: 0xff3d97, steps, around, bow: true });
  const shoe = new THREE.Mesh(shape, sequinned());
  shoe.name = 'giant-stiletto';
  shoe.castShadow = fine;
  const tilted = new THREE.Group();
  tilted.position.set(0, y, z);
  tilted.rotation.x = 0.42;
  tilted.scale.setScalar(1.04);
  tilted.add(shoe);
  group.add(tilted);
  const rng = makeRng(77);
  const winks = Array.from({ length: 16 }, () => skin(0.06 + rng() * 0.92, (rng() - 0.5) * 1.5, -0.06));
  const colours = new THREE.BufferAttribute(new Float32Array(winks.length * 3), 3);
  const sky = new THREE.BufferGeometry().setFromPoints(winks);
  sky.setAttribute('color', colours);
  const twinkles = new THREE.Points(
    sky,
    new THREE.PointsMaterial({
      size: 1.5,
      map: spark,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  twinkles.name = 'shoe-twinkles';
  shoe.add(twinkles);
  return (t: number) => {
    shoe.rotation.y = 0.32 * Math.sin(t * 0.34) + 0.12;
    for (let i = 0; i < winks.length; i++) {
      const shine = 2.4 * Math.max(0, Math.sin(t * 1.7 + i * 2.4)) ** 8;
      colours.setXYZ(i, shine, shine * 0.9, shine * 0.86);
    }
    colours.needsUpdate = true;
  };
}

const LINE = { from: -0.8, to: 0.8, size: 0.21 };
/** The two settings do not have the same cornice. */
const LEDGE = { fine: { y: 12.88, out: 0.46 }, plain: { y: 13.14, out: -0.5 } };

/** Pairs of shoes with nobody in them, high-stepping along the cornice. */
export function chorusLine(group: THREE.Group, fine: boolean) {
  const pairs = fine ? 9 : 5;
  const ledge = LEDGE[fine ? 'fine' : 'plain'];
  const count = pairs * 2;
  const shoes = new THREE.InstancedMesh(
    stiletto({ leather: 0xffffff, steps: 14, around: 8, bow: false }),
    sequinned(),
    count
  );
  shoes.name = 'chorus-line';
  shoes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shoes.frustumCulled = false;
  const tints = [0xff8fc0, 0x8fe0d0, 0xffd77a, 0xc9b0f8].map((colour) => new THREE.Color(colour));
  for (let i = 0; i < count; i++) shoes.setColorAt(i, tints[Math.floor(i / 2) % tints.length]);
  group.add(shoes);
  const shoe = new THREE.Object3D();
  shoe.rotation.order = 'YXZ';
  shoe.scale.setScalar(LINE.size);
  const long = (LONG * LINE.size) / RADIUS;
  return (t: number) => {
    for (let i = 0; i < count; i++) {
      const [pair, foot] = [Math.floor(i / 2), i % 2];
      const step = t * 1.6 + foot * 0.5 + pair * 0.08;
      const walked = Math.floor(step) + THREE.MathUtils.smoothstep(step % 1, 0.4, 1);
      const lift = Math.sin(THREE.MathUtils.clamp(((step % 1) - 0.4) / 0.6, 0, 1) * Math.PI);
      const along = (walked * 0.028 - foot * 0.014 + (pair / pairs) * (LINE.to - LINE.from)) % (LINE.to - LINE.from);
      const angle = LINE.from + along;
      const edge = Math.min(1, Math.min(along, LINE.to - LINE.from - along) / long);
      const r = RADIUS + ledge.out + (foot - 0.5) * 0.36;
      shoe.position.set(Math.sin(angle) * r, ledge.y + lift * 0.34, Math.cos(angle) * r - CENTRE);
      shoe.rotation.set(0, angle + Math.PI, -lift * 0.42);
      shoe.scale.setScalar(LINE.size * Math.max(0.01, edge));
      shoe.updateMatrix();
      shoes.setMatrixAt(i, shoe.matrix);
    }
    shoes.instanceMatrix.needsUpdate = true;
  };
}

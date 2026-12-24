import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { markLamp } from '../lamp-light';
import { modelled } from '../modelled';
import { makeRng } from '../rng';
import type { Point, StreetKit } from '../street-kit';

const { smoothstep, lerp } = THREE.MathUtils;
const [CORE, FLAME, EMBER] = [0xffe27a, 0xff7f1f, 0xb8142c].map((colour) => new THREE.Color(colour));
const FEATHER = new THREE.SphereGeometry(1, 6, 6);
const [SMOOTH, ROUGH] = [new THREE.SphereGeometry(1, 14, 10), new THREE.SphereGeometry(1, 8, 5)];
/** Where the long tail feathers end. */
const TAIL = [
  [-2.7, 0.5],
  [-2.15, -0.55],
  [-1.15, -1.1],
  [1.15, -1.1],
  [2.15, -0.55],
  [2.7, 0.5],
] as const;
const LIFE = 24;
const EMBERS = 44;

/** 0 is white hot, 1 the dark red of a dying coal. */
function flame(cool: number): THREE.Color {
  const at = THREE.MathUtils.clamp(cool, 0, 1);
  return at < 0.45 ? CORE.clone().lerp(FLAME, at / 0.45) : FLAME.clone().lerp(EMBER, (at - 0.45) / 0.55);
}

function feather(kit: StreetKit, [x, y, z]: Point, angle: number, length: number, width: number, cool = 0) {
  const [dx, dy] = [Math.cos(angle) * length * 0.5, Math.sin(angle) * length * 0.5];
  const size: Point = [width, length * 0.52, 0.035];
  kit.shape(FEATHER, 'solid', flame(cool), [x + dx, y + dy, z], size, [0, 0, angle - Math.PI / 2]);
}

/** It lights itself, so its shading is painted on: a little darker underneath. */
function selfLit(shape: THREE.BufferGeometry, heat?: (x: number, y: number) => number) {
  const { position, normal, color } = shape.attributes;
  const tone = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    if (heat) tone.copy(flame(heat(position.getX(i), position.getY(i))));
    else tone.fromBufferAttribute(color, i);
    tone.multiplyScalar(0.66 + 0.34 * normal.getY(i) + 0.2 * Math.abs(normal.getZ(i)));
    color.setXYZ(i, tone.r, tone.g, tone.b);
  }
  return shape;
}

const bird = (fine: boolean) =>
  modelled((kit) => {
    const barbs = fine ? 14 : 8;
    const round = fine ? SMOOTH : ROUGH;
    const lump = (cool: number, at: Point, size: Point, tilt: Point = [0, 0, 0]) =>
      kit.shape(round, 'solid', flame(cool), at, size, tilt);
    lump(0.2, [0, 1.35, 0], [0.44, 0.68, 0.46], [0.18, 0, 0]);
    lump(0.06, [0, 1.6, 0.17], [0.36, 0.46, 0.34]);
    lump(0.24, [0.02, 2.08, 0.2], [0.23, 0.42, 0.24], [0.12, 0, 0.06]);
    lump(0.42, [-0.06, 2.52, 0.24], [0.17, 0.34, 0.18], [0.2, 0, 0.24]);
    lump(0.62, [-0.16, 2.86, 0.3], [0.27, 0.22, 0.21], [0, 0, 0.16]);
    kit.shape(CONE, 'solid', CORE, [-0.36, 2.87, 0.32], [0.11, 0.42, 0.11], [0, 0, 1.86]);
    kit.shape(CONE, 'solid', CORE, [-0.7, 2.79, 0.32], [0.06, 0.17, 0.07], [0, 0, 2.9]);
    kit.shape(round, 'solid', 0x140508, [-0.25, 2.91, 0.49], [0.055, 0.055, 0.03]);
    for (let i = 0; i < 5; i++)
      feather(kit, [-0.06 + i * 0.03, 2.98, 0.26], 1.75 - i * 0.32, 0.72 - i * 0.05, 0.055, 0.95);
    for (const side of [-1, 1]) {
      kit.rod('solid', FLAME, [side * 0.15, 0.9, 0.05], [side * 0.17, 0.3, 0.1], 0.055);
      for (const toe of [-1, 0, 1])
        kit.rod('solid', FLAME, [side * 0.17, 0.32, 0.1], [side * 0.17 + toe * 0.1, 0.2, 0.32], 0.035);
    }
    for (const [i, [x, y]] of TAIL.entries()) {
      const plume = new THREE.CatmullRomCurve3(
        [
          [x * 0.08, 1.1, -0.28],
          [x * 0.5, 0.62 - (i % 3) * 0.1, -0.9],
          [x * 0.86, y * 0.5 + 0.1, -1.25],
          [x, y, -1.2],
        ].map(([px, py, pz]) => new THREE.Vector3(px, py, pz))
      );
      for (let k = 1; k <= barbs; k++) {
        const [at, way] = [plume.getPoint(k / barbs), plume.getTangent(k / barbs)];
        const wide = 0.03 + 0.2 * Math.sin((k / barbs) ** 1.5 * 2.95);
        lump(
          0.25 + (k / barbs) * 0.77,
          at.toArray(),
          [wide, 4.2 / barbs, 0.03],
          [0, 0, Math.atan2(way.y, way.x) - Math.PI / 2]
        );
      }
    }
  });

const wing = () =>
  modelled((kit) => {
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      feather(kit, [0.1 + t * 0.2, 0.1 + (1 - t) * 0.5, -0.02], lerp(1.32, -0.42, t), lerp(2.5, 1.15, t), 0.15);
    }
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      feather(kit, [0.08 + t * 0.12, 0.12 + (1 - t) * 0.34, 0.04], lerp(1.24, -0.3, t), lerp(1.6, 0.8, t), 0.15);
    }
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      feather(kit, [0.04, 0.12 + (1 - t) * 0.2, 0.09], lerp(1.16, -0.2, t), lerp(0.95, 0.5, t), 0.15);
    }
  });

/** Swells with light, burns out, and is born again from its own embers. */
export function phoenix(group: THREE.Group, [x, y, z]: Point, fine: boolean) {
  const perch = new THREE.Group();
  perch.position.set(x, y, z);
  group.add(perch);
  const fire = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const body = new THREE.Mesh(selfLit(bird(fine)), fire);
  body.name = 'phoenix';
  const wings = new THREE.InstancedMesh(
    selfLit(wing(), (px, py) => Math.hypot(px, py) * 0.4 - 0.04),
    fire,
    2
  );
  wings.name = 'phoenix-wings';
  wings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  wings.frustumCulled = false;
  perch.add(body, wings);

  const rng = makeRng(451);
  const sparks = Array.from({ length: EMBERS }, () => ({
    angle: rng() * Math.PI * 2,
    out: 0.3 + rng() * 1.5,
    speed: 0.09 + rng() * 0.1,
    from: rng(),
  }));
  const places = new THREE.BufferAttribute(new Float32Array(EMBERS * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const glints = new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, depthWrite: false });
  const embers = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', places), glints);
  embers.name = 'phoenix-embers';
  embers.frustumCulled = false;
  perch.add(embers);
  const lamp = markLamp(
    group,
    { colour: 0xff9a3c, intensity: 2, reach: 15, size: 1.2, key: true },
    { x, y: y + 1.8, z: z + 0.9 }
  );

  const joint = new THREE.Object3D();
  return (t: number) => {
    const age = (t + 7) % LIFE;
    const lit = smoothstep(age, 0, 5) * (1 - smoothstep(age, 18.5, 21));
    const burst = Math.exp(-(((age - 18.3) / 0.7) ** 2));
    const blaze = 0.16 + lit * (1.15 + 0.12 * Math.sin(t * 7.3) * Math.sin(t * 2.9)) + burst * 1.6;
    fire.color.setRGB(blaze, blaze * lerp(0.5, 1, lit), blaze * lerp(0.42, 1, lit));
    const spread = lerp(0.12, 1, lit);
    for (const [i, side] of [-1, 1].entries()) {
      joint.position.set(side * 0.24, 1.62, 0);
      joint.rotation.set(
        0,
        side * lerp(-1.1, -0.18, spread),
        side * (lerp(-0.95, 0.06, spread) + 0.1 * Math.sin(t * 1.9))
      );
      joint.scale.set(side, 1, 1);
      joint.updateMatrix();
      wings.setMatrixAt(i, joint.matrix);
    }
    wings.instanceMatrix.needsUpdate = true;
    body.rotation.y = 0.16 * Math.sin(t * 0.6);
    sparks.forEach(({ angle, out, speed, from }, i) => {
      const rise = (from + t * speed) % 1;
      const turn = angle + rise * 2.4;
      const wide = out * (0.5 + rise * 0.8);
      places.setXYZ(i, Math.cos(turn) * wide, 0.4 + rise * 4.6, Math.sin(turn) * wide);
    });
    places.needsUpdate = true;
    glints.color.setRGB(3.2 * blaze, 1.3 * blaze, 0.35 * blaze);
    lamp.intensity = 0.25 + blaze * 1.7;
  };
}

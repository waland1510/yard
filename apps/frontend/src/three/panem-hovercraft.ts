import * as THREE from 'three';
import { mount, type ShowKit, showPaints, showpiece, whileDrawn } from './panem-vehicles';
import type { Point } from './street-kit';
import { type Chassis, dress, hitBox } from './vehicle-assembly';
import { lampsMat, partsMat, swatch } from './vehicle-atlas';
import { type CoachKit, coachwork } from './vehicle-coach';
import { eveningLamp, makeHandle, paintMat, type VehicleHandle } from './vehicle-kit';
import { every, rectangle, rounded, Shell, type ShellFace } from './vehicle-shell';
import { type CabinPlan, cabinGlass, Glazier } from './vehicle-windows';

const BOTTLE = 0x1d5a48;
const CREAM = 0xf0e3c8;
const QUILT = 0xd98b2b;
const SEAM = 0x9c5a1c;
const COPPER = 0xd98a52;
const WALNUT = 0x5b3521;

const SIDES = [1, -1] as const;
const { clamp, smoothstep } = THREE.MathUtils;
const flank = (side: 1 | -1): ShellFace => (side === 1 ? 'left' : 'right');

const CABIN_REAR = -2.35;
const DECK = 0.98;

const HULL = new Shell({
  width: 2.36,
  bottom: 0.82,
  top: 3.05,
  rear: CABIN_REAR,
  front: 4.05,
  round: [0.5, 0.42, 0.6],
  shape: (p) => {
    const fore = clamp((p.z - 1.2) / 2.85, 0, 1);
    const up = clamp((p.y - 1.6) / 1.45, 0, 1);
    p.x *= (1 - 0.34 * fore ** 2.2) * (1 - 0.1 * up ** 2);
    p.z -= 0.95 * up ** 1.5 * fore ** 1.5;
    p.y -= 0.2 * smoothstep(p.z, 2.4, 4.1) * up;
  },
});

const SALOON: CabinPlan = {
  key: 'skimmer',
  halfWidth: 1.08,
  rear: CABIN_REAR + 0.1,
  front: 3.4,
  decks: [[DECK, 2.95]],
  aisle: 0.6,
  rows: [0.6, 0.95],
  lining: 0xb97a45,
  ceiling: 0xf6e6c4,
  upholstery: '#1f6d62',
  lit: true,
  riders: 0.35,
};

function bodywork(kit: CoachKit) {
  const { fine } = kit;
  kit.add(
    'paint',
    HULL.skin({
      x: fine ? [-0.5, 0, 0.5] : [0],
      y: fine ? [1.1, 1.4, 1.7, 2.0, 2.3] : [1.4, 2.1],
      z: fine ? every(-1.8, 3.4, 0.4) : [-0.5, 1.2, 2.4],
      curve: fine ? 5 : 2,
    })
  );
  const band = (y: number, radius: number, name: 'brass' | 'cream') => {
    const [step, sides] = fine ? [0.32, 5] : [0.8, 3];
    const along = every(CABIN_REAR + 0.2, 4.04, step).map((z): [number, number] => [z, y]);
    for (const side of SIDES) kit.trim(name, HULL.bead(flank(side), along, radius, { sides, lift: 0.008 }));
    const across = every(-1.17, 1.17, fine ? 0.234 : 0.585).map((x): [number, number] => [x, y]);
    kit.trim(name, HULL.bead('front', across, radius, { sides, lift: 0.008 }));
  };
  band(1.5, 0.03, 'brass');
  band(1.36, 0.045, 'cream');
  band(2.52, 0.022, 'brass');
  const glazier = new Glazier(kit, SALOON);
  const cut = (a0: number, b0: number, a1: number, b1: number, r = 0.2) =>
    rounded(rectangle(a0, b0, a1, b1), r, fine ? 4 : 2, 0.5);
  for (const side of SIDES) {
    for (const z of every(-1.9, 1.3, 0.8)) glazier.pane(HULL, flank(side), cut(z, 1.64, z + 0.66, 2.36), 0.018, 1);
    glazier.pane(HULL, flank(side), cut(2.1, 1.66, 3.0, 2.28), 0.018, 2);
    kit.lamp(
      { layer: 'lamps', lens: 'headlamp', bezel: 'brass', radius: 0.15 },
      HULL.seat('front', side * 0.52, 1.2, 0.02)
    );
    kit.lamp(
      { layer: 'lamps', lens: 'tail', bezel: 'brass', radius: 0.07 },
      new THREE.Matrix4().makeRotationY(Math.PI).setPosition(side * 1.0, 1.16, -4.06)
    );
  }
  glazier.pane(HULL, 'front', cut(-0.9, 1.72, -0.03, 2.4), 0.02, 2);
  glazier.pane(HULL, 'front', cut(0.03, 1.72, 0.9, 2.4), 0.02, 2);
  glazier.pane(HULL, 'rear', cut(0.3, 1.64, 0.86, 2.3, 0.1), 0.02, 1);
  kit.trim('wood', HULL.patch('rear', cut(-0.62, 0.98, 0.16, 2.5, 0.16), 0.018, 1));
  kit.add('lamps', swatch(HULL.patch('rear', cut(-0.46, 1.7, 0, 2.3, 0.1), 0.026, 1), 'cream'));
}

const SKIRT = { front: 3.86, rear: -3.86, half: 1.12 };

/** `share` runs once round the hull from the middle of the stern; `out` points away from it. */
function outline(share: number) {
  const { front, rear, half } = SKIRT;
  const angle = share * Math.PI * 2;
  const [sin, cos] = [Math.sin(angle), -Math.cos(angle)];
  const square = (v: number, power: number) => Math.sign(v) * Math.abs(v) ** power;
  const z = (front + rear) / 2 + ((front - rear) / 2) * square(cos, 0.3);
  const nose = 1 - 0.34 * clamp((z - 1.2) / 2.8, 0, 1) ** 2;
  const x = half * nose * square(sin, 0.34);
  return { x, z };
}

/** The same outline in equal steps, so that every pleat is as wide as the next. */
function evenly(steps: number) {
  const dense = Array.from({ length: 1201 }, (_, i) => outline(i / 1200));
  const run = [0];
  for (let i = 1; i < dense.length; i++) {
    run.push(run[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].z - dense[i - 1].z));
  }
  let k = 0;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const wanted = (i / steps) * run[run.length - 1];
    while (k < run.length - 1 && run[k] < wanted) k++;
    return dense[k];
  });
}

function cushion(kit: ShowKit) {
  const { fine } = kit;
  const [around, high] = fine ? [192, 5] : [64, 3];
  const path = evenly(around);
  const position: number[] = [];
  const tone: number[] = [];
  const index: number[] = [];
  const [cloth, seam] = [new THREE.Color(QUILT), new THREE.Color(SEAM)];
  const hue = new THREE.Color();
  for (let i = 0; i <= around; i++) {
    const { x, z } = path[i];
    const long = Math.hypot(x, z * 0.3) || 1;
    const pleat = Math.abs(Math.sin((i / around) * Math.PI * (fine ? 48 : 16)));
    for (let j = 0; j <= high; j++) {
      const up = j / high;
      const bulge = Math.sin(Math.PI * (0.14 + up * 0.72)) * (0.12 + 0.07 * pleat);
      position.push(x + (x / long) * bulge, 0.4 + up * 0.46, z + ((z * 0.3) / long) * bulge);
      hue.copy(seam).lerp(cloth, 0.25 + 0.75 * pleat ** 0.6);
      tone.push(hue.r, hue.g, hue.b);
    }
    if (i === around) break;
    for (let j = 0; j < high; j++) {
      const a = i * (high + 1) + j;
      index.push(a, a + 1, a + high + 1, a + 1, a + high + 2, a + high + 1);
    }
  }
  const skirt = new THREE.BufferGeometry();
  skirt.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  skirt.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  skirt.setIndex(index);
  skirt.computeVertexNormals();
  kit.put('satin', 0xffffff, skirt);
  kit.box('satin', 0x2a1c12, [1.9, 0.06, 7.0], [0, 0.44, -0.2], undefined, 0);
  kit.box('lacquer', CREAM, [2.36, 0.1, 1.72], [0, DECK - 0.06, -3.2], undefined, 0.04);
  kit.box('metal', COPPER, [2.4, 0.03, 1.76], [0, DECK - 0.12, -3.2]);
}

function balcony(kit: ShowKit) {
  const { fine } = kit;
  kit.box('satin', WALNUT, [2.2, 0.03, 1.6], [0, DECK, -3.2]);
  for (const side of SIDES) {
    for (const z of [-2.5, -3.95]) kit.rod('metal', COPPER, [side * 1.08, DECK, z], [side * 1.02, 2.72, z], 0.026);
    for (const y of [1.3, 1.62])
      kit.rod('metal', COPPER, [side * 1.07, y, -2.45], [side * 1.07, y, -3.95], y > 1.5 ? 0.028 : 0.014);
    kit.rod('metal', COPPER, [side * 1.05, 1.62, -3.95], [side * 0.46, 1.62, -3.98], 0.028);
    kit.rod('metal', COPPER, [side * 0.46, DECK, -3.98], [side * 0.46, 1.62, -3.98], 0.022);
    kit.rod('metal', COPPER, [side * 0.42, 0.24, -4.5], [side * 0.46, 1.3, -4.0], 0.016);
    fan(kit, side);
  }
  for (const [i, y] of [0.28, 0.5, 0.74].entries()) {
    kit.box('satin', WALNUT, [0.8, 0.05, 0.22], [0, y, -4.46 + i * 0.12]);
    kit.box('glow', 0xffffff, [0.74, 0.022, 0.012], [0, y - 0.03, -4.575 + i * 0.12], undefined, 0);
  }
  const stripes = fine ? 12 : 6;
  for (let i = 0; i < stripes; i++) {
    const wide = 2.32 / stripes;
    const x = -1.16 + (i + 0.5) * wide;
    const drop = 0.09 * (x / 1.16) ** 2;
    const colour = i % 2 ? CREAM : 0xe2603f;
    kit.box('satin', colour, [wide, 0.03, 1.72], [x, 2.8 - drop, -3.2], [0.05, 0, 0], 0);
    if (fine)
      kit.put('satin', colour, new THREE.CircleGeometry(wide / 2, 8, Math.PI, Math.PI), [x, 2.73 - drop, -4.07]);
  }
  for (const x of fine ? [-0.72, 0, 0.72] : [0]) kit.ball('glow', 0xffffff, [x, 2.62, -3.96], 0.055);
}

const FAN = { x: 0.62, y: 3.36, z: -2.0, radius: 0.36 };

function fan(kit: ShowKit, side: 1 | -1) {
  const { x, y, z, radius } = FAN;
  const at: Point = [side * x, y, z];
  const duct = new THREE.CylinderGeometry(radius + 0.03, radius + 0.06, 0.42, kit.fine ? 24 : 10, 1, true);
  kit.put('lacquer', CREAM, duct.rotateX(Math.PI / 2), at);
  for (const dz of [-0.21, 0.21]) kit.hoop('metal', COPPER, radius + 0.04, 0.028, [at[0], y, z + dz]);
  kit.box('lacquer', BOTTLE, [0.12, 0.4, 0.34], [at[0], y - 0.5, z]);
}

function blades(kit: ShowKit) {
  for (let i = 0; i < 5; i++) {
    const turn = (i / 5) * Math.PI * 2;
    const blade = new THREE.BoxGeometry(0.11, 0.3, 0.012).rotateY(0.5).translate(0, 0.17, 0).rotateZ(turn);
    kit.put('metal', COPPER, blade);
  }
  kit.ball('metal', COPPER, [0, 0, 0], [0.07, 0.07, 0.1]);
}

const GLOW_FRAGMENT = /* glsl */ `
  varying vec2 spot;
  uniform float power;
  void main() {
    vec2 away = abs(spot - 0.5) * 2.0;
    float edge = 1.0 - smoothstep(0.45, 1.0, max(away.x, away.y * 0.98));
    float ripple = 0.86 + 0.14 * sin(spot.y * 60.0);
    gl_FragColor = vec4(vec3(1.0, 0.62, 0.24) * edge * edge * ripple * power, 1.0);
  }`;

function warmAir() {
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 9).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { power: { value: 0.42 } },
      vertexShader: /* glsl */ `
        varying vec2 spot;
        void main() {
          spot = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: GLOW_FRAGMENT,
    })
  );
  pool.name = 'warm-air';
  pool.position.y = 0.095;
  pool.renderOrder = 3;
  return pool;
}

const CHASSIS: Chassis = { width: 2.2, length: 7.7, wheels: [{ x: 0, z: 0 }], tail: { y: 1.1, z: -4.05 } };

/** The Skimmer: a ferry that floats on a quilted cushion of warm air. Boarding is over the stern. */
export function createSkimmer(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `skimmer-${targetNodeId}`;
  const float = new THREE.Group();
  group.add(float);
  const paint = paintMat(BOTTLE, 0.2);
  const lamps = lampsMat(fine, 1.6, 0.5);
  dress(float, coachwork('skimmer', fine, bodywork), {
    paint,
    parts: partsMat(fine),
    lamps,
    glass: cabinGlass(SALOON, fine),
  });
  const paints = showPaints(0xffc06a, 1.7, 0.9);
  mount(
    float,
    showpiece('skimmer-trim', fine, (kit) => {
      cushion(kit);
      balcony(kit);
    }),
    paints
  );
  const props = SIDES.map((side) => {
    const prop = new THREE.Group();
    prop.position.set(side * FAN.x, FAN.y, FAN.z);
    prop.rotation.z = side * 0.4;
    mount(prop, showpiece('skimmer-blades', fine, blades), paints);
    float.add(prop);
    return prop;
  });
  const pool = warmAir();
  group.add(pool);
  const phase = targetNodeId % 9;
  whileDrawn(pool, (seconds) => {
    const t = seconds + phase;
    float.position.y = Math.sin(t * 1.1) * 0.045;
    float.rotation.z = Math.sin(t * 0.7) * 0.006;
    float.rotation.x = Math.sin(t * 0.9 + 1) * 0.004;
    for (const [i, prop] of props.entries()) prop.rotation.z = t * (i ? -5 : 5);
    pool.material.uniforms.power.value = 0.42 + Math.sin(t * 1.1) * 0.05;
  });
  eveningLamp(group, { colour: 0xffb458, intensity: 0.1, reach: 5, size: 0.8 }, { x: 0, y: 2.2, z: -3.4 });

  const handle = makeHandle(
    group,
    hitBox(group, [2.8, 3.8, 8.6], 1.95, -0.15),
    'bus',
    targetNodeId,
    { tint: [paint], tintColor: 0xffb458, glow: [lamps, paints.glow] },
    { rideOffsetY: 2, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = CHASSIS;
  return handle;
}

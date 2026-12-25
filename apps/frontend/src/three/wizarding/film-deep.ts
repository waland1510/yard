import * as THREE from 'three';
import { ALL_EDGES } from '../../game/london-coords';
import { SPIRE } from '../aerial-sights';
import type { CityPaint, CityStage } from '../city-look';
import { glsl } from '../city-look';
import { RIVER } from '../night-river';
import { cityPosition, hazeUniforms } from '../night-scale';
import { makeRng } from '../rng';
import { Course } from './film-course';
import { CASTLE, LAKE } from './film-site';
import { FAR_HAZE, Stonework } from './film-stonework';

const HIDE = 0x2f6a64;
const SEGMENTS = 30;
const SPACING = 0.21;
const PACE = 0.62;
/** Along the river, measured from its western end. */
const START = 166;

function lake({ haze, river, pond }: CityPaint) {
  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, ...hazeUniforms(haze, FAR_HAZE), pond: { value: new THREE.Color(pond) } },
    vertexShader: `
      varying vec3 vAt;
      varying float vDepth;
      void main() {
        vAt = (modelMatrix * vec4(position, 1.0)).xyz;
        vec4 view = viewMatrix * vec4(vAt, 1.0);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec3 haze;
      uniform vec2 hazeRange;
      uniform vec3 pond;
      varying vec3 vAt;
      varying float vDepth;
      const vec2 MIDDLE = vec2(${LAKE.x.toFixed(1)}, ${LAKE.z.toFixed(1)});
      const vec2 REACH = vec2(${LAKE.wide.toFixed(1)}, ${LAKE.deep.toFixed(1)});
      const vec2 CRAG = vec2(${CASTLE.x.toFixed(1)}, ${CASTLE.z.toFixed(1)});
      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec2 off = (vAt.xz - MIDDLE) / REACH;
        float shore = length(off) + (noise(vAt.xz * 0.5) - 0.5) * 0.13;
        if (shore > 0.95) discard;
        float ripple = noise(vAt.xz * vec2(1.6, 2.3) + vec2(time * 0.35, -time * 0.22));
        float chop = noise(vAt.xz * vec2(5.2, 4.1) + vec2(-time * 0.6, time * 0.4));
        vec3 colour = mix(${glsl(river.deep)}, pond, 0.35 + 0.5 * ripple);
        vec3 eye = normalize(vAt - cameraPosition);
        vec3 face = normalize(vec3((ripple - 0.5) * 0.16 + (chop - 0.5) * 0.2, 1.0, (chop - 0.5) * 0.26));
        vec3 back = reflect(eye, face);
        float moon = max(0.0, dot(back, normalize(vec3(-0.58, 0.2, -0.78))));
        colour += vec3(0.62, 0.5, 0.66) * smoothstep(0.965, 1.0, moon) * (0.1 + 0.6 * smoothstep(0.45, 0.8, chop));
        vec2 seen = normalize(cameraPosition.xz - CRAG), from = vAt.xz - CRAG;
        float out1 = dot(from, seen), side = seen.x * from.y - seen.y * from.x + (chop - 0.5) * 0.5;
        float column = smoothstep(0.25, 0.85, noise(vec2(side * 1.3 + chop * 0.7, out1 * 0.35)));
        float reach = smoothstep(4.2, 6.0, out1) * (1.0 - smoothstep(7.0, 12.0, out1)) * (1.0 - smoothstep(3.6, 6.2, abs(side)));
        colour += vec3(0.95, 0.46, 0.16) * column * reach * (0.07 + 0.36 * smoothstep(0.42, 0.85, chop));
        colour = mix(colour, vec3(0.09, 0.1, 0.12), smoothstep(0.88, 0.95, shore) * 0.7);
        gl_FragColor = vec4(mix(colour, haze, smoothstep(hazeRange.x, hazeRange.y, vDepth)), 1.0);
      }`,
  });
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), material);
  water.name = 'lake';
  water.position.set(LAKE.x, 0.035, LAKE.z);
  water.scale.set(LAKE.wide, 1, LAKE.deep);
  return water;
}

const ARMS = [
  { x: -55.4, z: -47, tall: 2.5, curl: 1 },
  { x: -57, z: -38.8, tall: 1.7, curl: -1 },
  { x: -59.2, z: -36.4, tall: 2.9, curl: 1 },
  { x: -61.2, z: -35.4, tall: 1.4, curl: -1 },
];

function arms(stone: THREE.ShaderMaterial, moon: THREE.Vector3) {
  const m = new Stonework(makeRng(3));
  m.stand({ x: 0, z: 0, turn: 0 });
  for (const { x, z, tall, curl } of ARMS) {
    const spine = new THREE.CatmullRomCurve3(
      [
        [0, -0.3, 0],
        [0.05, tall * 0.35, 0.1],
        [curl * 0.2, tall * 0.75, 0.05],
        [curl * 0.62, tall, 0],
        [curl * 0.92, tall * 0.82, 0.05],
        [curl * 0.74, tall * 0.62, 0.1],
      ].map((at) => new THREE.Vector3(...at))
    );
    const steps = 16;
    const limb = new THREE.TubeGeometry(spine, steps, 0.2, 7);
    const { position } = limb.attributes;
    const [centre, corner] = [new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < position.count; i++) {
      const along = Math.floor(i / 8) / steps;
      spine.getPointAt(along, centre);
      corner.fromBufferAttribute(position, i).lerp(centre, along * 0.82);
      position.setXYZ(i, corner.x, corner.y, corner.z);
    }
    m.put(limb, 0x8a5a86, [x, 0, z], [1, 1, 1]);
    limb.dispose();
  }
  const mesh = new THREE.Mesh(m.finish(moon, 0.1), stone);
  mesh.name = 'arms';
  return mesh;
}

function serpentHead() {
  const m = new Stonework(makeRng(4));
  m.stand({ x: 0, z: 0, turn: 0 });
  const ball = new THREE.SphereGeometry(1, 9, 6);
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    m.put(
      ball,
      HIDE,
      [0, -0.06 + Math.sin(t * 1.5) * 0.62, t * t * 0.42 - 0.1],
      [0.12 - t * 0.03, 0.15, 0.13 - t * 0.02]
    );
  }
  m.put(ball, HIDE, [0, 0.6, 0.42], [0.12, 0.1, 0.21]);
  m.put(ball, 0x5a9a88, [0, 0.56, 0.58], [0.075, 0.055, 0.09]);
  for (const side of [-1, 1]) {
    m.put(SPIRE, 0xc8b490, [side * 0.075, 0.66, 0.3], [0.026, 0.2, 0.026], [-0.7, 0, side * -0.3]);
    m.put(SPIRE, 0x5a9a88, [side * 0.11, 0.6, 0.3], [0.05, 0.17, 0.02], [-0.5, 0, side * -1.3]);
    m.lamp([side * 0.09, 0.62, 0.5], [0.03, 0.035, 0.03], 0, 0xffe27a);
  }
  ball.dispose();
  return m;
}

function serpentBody() {
  const m = new Stonework(makeRng(5));
  m.stand({ x: 0, z: 0, turn: 0 });
  const ball = new THREE.SphereGeometry(1, 9, 6);
  m.put(ball, HIDE, [0, 0, 0], [0.17, 0.17, 0.22]);
  ball.dispose();
  m.put(SPIRE, 0x5a9a88, [0, 0.13, 0.02], [0.02, 0.13, 0.07], [-0.35, 0, 0]);
  return m;
}

/** How freely something can put its back out of the water: 0 under a bridge, 1 well away from one. */
function headroom(course: Course) {
  const decks = ALL_EDGES.filter(({ kind }) => kind === 'taxi' || kind === 'bus').map(({ a, b }) => {
    return new THREE.Line3(cityPosition(a), cityPosition(b));
  });
  const [here, near] = [new THREE.Vector3(), new THREE.Vector3()];
  const clear = Float32Array.from({ length: Math.ceil(course.length) * 2 + 1 }, (_, i) => {
    course.at(i / 2, here).setY(0);
    const away = decks.reduce(
      (least, deck) => Math.min(least, deck.closestPointToPoint(here, true, near).distanceTo(here)),
      9
    );
    return THREE.MathUtils.smoothstep(away, 0.55, 1.5);
  });
  return (distance: number) => {
    const along = THREE.MathUtils.clamp(distance * 2, 0, clear.length - 1.001);
    const from = Math.floor(along);
    return THREE.MathUtils.lerp(clear[from], clear[from + 1], along - from);
  };
}

export function raiseDeep({ group }: CityStage, stone: THREE.ShaderMaterial, moon: THREE.Vector3, paint: CityPaint) {
  const water = lake(paint);
  const course = new Course(RIVER);
  const room = headroom(course);
  const body = new THREE.InstancedMesh(serpentBody().finish(moon, 0), stone, SEGMENTS);
  const head = new THREE.Mesh(serpentHead().finish(moon, 0), stone);
  body.name = 'serpent';
  head.name = 'serpent-head';
  body.frustumCulled = false;
  group.add(water, arms(stone, moon), body, head);

  const [here, ahead] = [new THREE.Vector3(), new THREE.Vector3()];
  const pose = new THREE.Object3D();
  const swim = course.length - START - 40;

  const stand = (part: THREE.Object3D, distance: number, t: number, height: number, girth: number) => {
    course.at(distance, here);
    course.at(distance + 0.3, ahead);
    const sway = Math.sin(distance * 0.9 - t * 0.7) * 0.35;
    const dx = ahead.x - here.x;
    const dz = ahead.z - here.z;
    const long = Math.hypot(dx, dz) || 1;
    part.position.set(here.x - (dz / long) * sway, height, here.z + (dx / long) * sway);
    part.rotation.set(0, Math.atan2(dx, dz), 0);
    part.scale.setScalar(girth);
    part.updateMatrix();
  };

  return (t: number) => {
    water.material.uniforms.time.value = t;
    const lead = START + ((t * PACE) % swim);
    stand(head, lead, t, -0.75 + 0.75 * room(lead), 1);
    for (let i = 0; i < SEGMENTS; i++) {
      const distance = lead - 0.35 - i * SPACING;
      const hump = Math.sin(i * 0.72 - t * 1.1) * 0.24 + 0.02;
      const taper = Math.min(1, (SEGMENTS - i) / 11) ** 0.7;
      stand(pose, distance, t, -0.3 + (0.3 + hump) * room(distance), 0.35 + 0.75 * taper);
      body.setMatrixAt(i, pose.matrix);
    }
    body.instanceMatrix.needsUpdate = true;
  };
}

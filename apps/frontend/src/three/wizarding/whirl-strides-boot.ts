import * as THREE from 'three';
import { coachwork } from '../vehicle-coach';
import type { VehicleHandle } from '../vehicle-kit';
import type { Whirl } from './whirl';
import { bootTexture, buildBoot } from './whirl-boot';
import { WHIRL_ORDER } from './whirl-shell';
import { THUD } from './whirl-strides';
import { bend, gait, lift, STAMP } from './whirl-strides-gait';
import { Laces, looseLaces } from './whirl-strides-laces';

const EYE = 1.7;
const { smoothstep, clamp, lerp } = THREE.MathUtils;

const VERTEX = /* glsl */ `
  varying vec2 at;
  varying vec3 facing;
  varying vec3 away;
  void main() {
    at = uv;
    facing = normalMatrix * normal;
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    away = eye.xyz;
    gl_Position = projectionMatrix * eye;
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D leather;
  uniform float stirred;
  uniform vec3 lamp;
  varying vec2 at;
  varying vec3 facing;
  varying vec3 away;
  void main() {
    vec3 skin = texture2D(leather, at).rgb;
    float height = dot(skin, vec3(0.3, 0.6, 0.1));
    vec3 n = normalize(facing);
    vec3 dx = dFdx(away);
    vec3 dy = dFdy(away);
    vec3 r1 = cross(dy, n);
    vec3 r2 = cross(n, dx);
    float det = dot(dx, r1);
    vec3 slope = sign(det) * (dFdx(height) * r1 + dFdy(height) * r2);
    n = normalize(abs(det) * n - 0.018 * slope);
    vec3 v = normalize(-away);
    float key = max(dot(n, normalize(vec3(-0.5, 0.8, 0.45))), 0.0);
    float shine = pow(max(dot(reflect(-v, n), lamp), 0.0), 14.0);
    float edge = pow(1.0 - max(dot(n, v), 0.0), 2.6) * smoothstep(-0.35, 0.6, dot(n, lamp));
    vec3 light = mix(vec3(0.3, 0.38, 0.62), vec3(0.46, 0.34, 0.5), stirred) + key * vec3(1.9, 1.55, 1.3);
    light += max(dot(n, lamp), 0.0) * vec3(2.3, 1.25, 0.6) * stirred;
    vec3 colour = (skin + 0.012) * light + (shine * 0.16 + edge * 0.85) * vec3(1.0, 0.56, 0.26) * stirred;
    gl_FragColor = vec4(colour, 1.0);
  }`;

interface Boot {
  parked: THREE.Object3D;
  held: THREE.Group;
  stirred: { value: number };
}

const boots = new WeakMap<VehicleHandle, Boot>();
export const keep = (vehicle: VehicleHandle, boot: Boot) => boots.set(vehicle, boot);

export function heldBoot(fine: boolean, stirred: { value: number }): THREE.Group {
  const held = new THREE.Group();
  held.name = 'held';
  held.visible = false;
  const material = new THREE.ShaderMaterial({
    uniforms: { leather: { value: bootTexture() }, stirred, lamp: { value: new THREE.Vector3(0, 0, -1) } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.DoubleSide,
    transparent: true,
  });
  for (const shape of [coachwork('old-boot', fine, buildBoot).accent, looseLaces()]) {
    const part = new THREE.Mesh(shape, material);
    part.frustumCulled = false;
    part.renderOrder = WHIRL_ORDER + 2;
    held.add(part);
  }
  return held;
}

/** The held boot is hidden until one leaves, so a street that has this gets its shader ready. */
export function bootUnderstudy(held: THREE.Group): THREE.Mesh {
  const [{ material }] = held.children as THREE.Mesh[];
  const waiting = new THREE.Mesh(looseLaces().setIndex([0, 1, 2]), material);
  waiting.frustumCulled = false;
  waiting.onAfterRender = () => {
    waiting.visible = false;
  };
  return waiting;
}

const SCALE = 0.46;
const ASIDE = 0.55;
const CLEAR = 0.12;

function stepped(clock: number) {
  const { down, air, done } = gait(clock);
  if (air === 0) {
    const push = done > 0 || clock > STAMP - 0.2 ? smoothstep(down, 0.45, 1) : 0;
    return { ahead: 0.88 - 0.05 * push, below: 0.55 + 0.05 * bend(down), toe: 0.5 * push };
  }
  const swing = Math.sin(Math.PI * air);
  const toe = 0.5 * (1 - smoothstep(air, 0, 0.3)) - 0.42 * smoothstep(air, 0.2, 0.62) * (1 - smoothstep(air, 0.86, 1));
  return { ahead: 0.83 + 0.05 * air + 0.13 * swing, below: 0.55 - 0.2 * swing ** 0.7, toe };
}

function windOf(clock: number, { x: cos, y: sin }: THREE.Vector2): THREE.Vector3 {
  const { air } = gait(clock);
  const flying = smoothstep(air, 0, 0.08) * (1 - smoothstep(air, 0.94, 1));
  const across = -1.7;
  return new THREE.Vector3(5.2 * sin + across * cos, -0.85 * lift(air), 5.2 * cos - across * sin).multiplyScalar(
    flying
  );
}

interface Flight {
  facing: THREE.Vector3;
  turn: THREE.Quaternion;
  laces: Laces;
}

const flights = new WeakMap<THREE.Object3D, Flight>();

export const striding: NonNullable<Whirl['join']> = (vehicle, coming, { set, look, own }) => {
  const boot = boots.get(vehicle);
  if (!boot) return { stir: () => undefined, end: () => undefined };
  const { parked, held, stirred } = boot;
  const [leather, cords] = held.children as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];
  const { material } = leather;
  const start = new THREE.Quaternion();
  const flight = flights.get(set) ?? { facing: look(), turn: start, laces: new Laces(start) };
  flights.set(set, flight);
  const { facing, turn, laces } = flight;
  const [there, size, lit] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const home = new THREE.Quaternion();

  let round = 0;
  /** The straight way goes through the eyes, the post of the gangplank and the signpost. */
  function walkRound(at: THREE.Vector3, to: THREE.Vector3, share: number) {
    const start = Math.atan2(at.x, at.z);
    const way = Math.atan2(to.x, to.z) - start;
    round = way - Math.PI * 2 * Math.round((way - round) / (Math.PI * 2));
    const far = lerp(Math.hypot(at.x, at.z), Math.hypot(to.x, to.z), share) + CLEAR * Math.sin(Math.PI * share);
    at.set(Math.sin(start + round * share) * far, lerp(at.y, to.y, share), Math.cos(start + round * share) * far);
  }

  function place(onStone: number, dt: number) {
    const clock: number = own.clock.value;
    const { x: cos, y: sin } = own.heading.value;
    const { ahead, below, toe } = stepped(clock);
    const { x, y, z } = facing;
    const across = Math.hypot(x, z) || 1;
    held.position.set(x / across, clamp(y, -0.4, 0.2), z / across).multiplyScalar(ahead);
    held.position.y += EYE - below;
    turn.setFromEuler(new THREE.Euler(toe, Math.atan2(-sin, -cos) + ASIDE, 0.05 * Math.sin(clock * 3), 'YXZ'));
    held.scale.setScalar(SCALE);
    if (onStone > 0) {
      parked.updateWorldMatrix(true, false);
      set.updateWorldMatrix(true, false);
      set.matrixWorld.clone().invert().multiply(parked.matrixWorld).decompose(there, home, size);
      walkRound(held.position, there, onStone);
      turn.slerp(home, onStone);
      held.scale.setScalar(lerp(SCALE, size.x, onStone ** 3));
    }
    leather.quaternion.copy(turn);
    cords.visible = onStone < 0.7;
    cords.scale.setScalar(1 - smoothstep(onStone, 0, 0.7));
    laces.blow(dt, turn, windOf(clock, own.heading.value));
    if (cords.visible) laces.draw(cords.geometry);
    lit.set(0.23 * cos - sin, 0.32, -0.23 * sin - cos).transformDirection(set.matrixWorld);
  }

  leather.onBeforeRender = (_renderer, _scene, camera) => {
    material.uniforms.lamp.value.copy(lit).transformDirection(camera.matrixWorldInverse);
    material.uniformsNeedUpdate = true;
  };
  parked.visible = false;
  held.visible = true;
  set.add(held);
  stirred.value = coming ? 1 : 0;
  place(coming ? 0 : 1, 0);
  return {
    stir(part, t, dt) {
      facing.lerp(look(), 1 - Math.exp(-7 * dt)).normalize();
      if (part === 'leave') {
        stirred.value = smoothstep(t, 0.1, STAMP);
        place(1 - smoothstep(t, 0.05, 0.46), dt);
      } else if (part === 'pass') place(0, dt);
      else {
        stirred.value = 1 - smoothstep(t, THUD - 0.2, THUD + 0.3);
        place(smoothstep(t, THUD + 0.06, THUD + 0.46), dt);
      }
    },
    end() {
      parked.visible = true;
      held.visible = false;
      vehicle.group.add(held);
      stirred.value = 0;
    },
  };
};

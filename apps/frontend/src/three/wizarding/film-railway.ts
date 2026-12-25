import * as THREE from 'three';
import { BOX, DRUM, GABLE } from '../aerial-sights';
import type { CityStage } from '../city-look';
import { glowTexture } from '../night-sky';
import { makeRng } from '../rng';
import { Course } from './film-course';
import { sizedPoints } from './film-points';
import { TRACK } from './film-site';
import { CANDLE, GILT, STONE, Stonework, type Triple } from './film-stonework';

const ENGINE = 0x1f6a58;
const PLUM = 0x7a3550;
const SOOT = 0x2a2834;
const COACHES = 7;
const COACH = 1.36;
const PACE = 2.3;
/** Where the engine is when the film begins, measured from the castle. */
const START = 74;
const PUFFS = 46;
const PUFF_LIFE = 5.2;

const flat: Triple = [Math.PI / 2, 0, 0];

function engine() {
  const m = new Stonework(makeRng(1));
  m.stand({ x: 0, z: 0, turn: 0 });
  m.put(BOX, SOOT, [0, 0.05, 0], [0.24, 0.07, 1.36]);
  m.put(DRUM, ENGINE, [0, 0.27, -0.22], [0.13, 0.78, 0.13], flat);
  m.put(DRUM, SOOT, [0, 0.27, 0.5], [0.14, 0.2, 0.14], flat);
  for (const z of [-0.1, 0.16, 0.42]) m.put(DRUM, GILT, [0, 0.27, z], [0.134, 0.02, 0.134], flat);
  m.put(DRUM, SOOT, [0, 0.38, 0.58], [0.045, 0.2, 0.045]);
  m.put(DRUM, GILT, [0, 0.56, 0.58], [0.065, 0.03, 0.065]);
  m.put(DRUM, GILT, [0, 0.38, 0.14], [0.055, 0.09, 0.055]);
  m.put(BOX, ENGINE, [0, 0.1, -0.42], [0.32, 0.4, 0.34]);
  m.put(BOX, SOOT, [0, 0.5, -0.42], [0.38, 0.03, 0.42]);
  m.put(BOX, PLUM, [0, 0.08, 0.72], [0.3, 0.08, 0.04]);
  for (const side of [-1, 1]) {
    for (const z of [-0.34, -0.04, 0.26])
      m.put(DRUM, PLUM, [side * 0.14, 0.1, z], [0.11, 0.03, 0.11], [0, 0, (side * -Math.PI) / 2]);
    m.lamp([side * 0.165, 0.3, -0.42], [0.012, 0.12, 0.18]);
  }
  m.lamp([0, 0.22, 0.735], [0.09, 0.09, 0.02], 0, 0xffe0a0);
  m.put(BOX, ENGINE, [0, 0.07, -0.98], [0.28, 0.26, 0.6]);
  m.put(BOX, SOOT, [0, 0.33, -0.98], [0.22, 0.05, 0.5]);
  return m;
}

function coach() {
  const m = new Stonework(makeRng(2));
  m.stand({ x: 0, z: 0, turn: 0 });
  m.put(BOX, SOOT, [0, 0.04, 0], [0.22, 0.07, 1.2]);
  m.put(BOX, PLUM, [0, 0.1, 0], [0.3, 0.17, 1.24]);
  m.put(BOX, 0xc0a078, [0, 0.27, 0], [0.29, 0.13, 1.24]);
  m.put(GABLE, SOOT, [0, 0.4, 0], [1.3, 0.09, 0.36], [0, Math.PI / 2, 0]);
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) m.lamp([side * 0.147, 0.275, (i - 2.5) * 0.2], [0.012, 0.105, 0.13]);
  return m;
}

function steam(map: THREE.Texture, haze: number) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PUFFS * 3), 3));
  geometry.setAttribute('puff', new THREE.BufferAttribute(new Float32Array(PUFFS * 2), 2));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { map: { value: map }, scale: { value: 1 }, haze: { value: new THREE.Color(haze) } },
    vertexShader: `
      uniform float scale;
      attribute vec2 puff;
      varying float vFaint;
      void main() {
        vFaint = puff.y;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = puff.x * scale * projectionMatrix[1][1] / max(-view.z, 0.1);
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform vec3 haze;
      varying float vFaint;
      void main() {
        float cloud = texture2D(map, gl_PointCoord).a;
        vec3 colour = mix(vec3(0.62, 0.34, 0.2), haze * 2.4 + 0.1, smoothstep(0.0, 0.25, 1.0 - vFaint));
        gl_FragColor = vec4(colour, cloud * vFaint * 0.62);
      }`,
  });
  return sizedPoints('steam', geometry, material);
}

export function raiseRailway(
  { group, keep }: CityStage,
  stone: THREE.ShaderMaterial,
  moon: THREE.Vector3,
  haze: number
) {
  const course = new Course(TRACK);
  const front = new THREE.Mesh(engine().finish(moon, 0.5), stone);
  const coaches = new THREE.InstancedMesh(coach().finish(moon, 0.5), stone, COACHES);
  const plume = steam(keep(glowTexture()), haze);
  front.name = 'engine';
  coaches.name = 'coaches';
  for (const part of [front, coaches]) part.frustumCulled = false;
  group.add(front, coaches, plume);

  const loop = course.length + COACHES * COACH + 30;
  const [here, ahead, puffAt] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const pose = new THREE.Object3D();
  const { position, puff } = plume.geometry.attributes;
  const engineAt = (t: number) => ((((START - t * PACE) % loop) + loop) % loop) - COACHES * COACH - 10;

  /** In the tunnel under the castle, or still beyond the trees. */
  const hidden = (distance: number) => distance < 1.2 || distance > course.length - 1;

  const stand = (part: THREE.Object3D, distance: number) => {
    course.at(distance, here);
    course.at(distance - 0.6, ahead);
    part.position.copy(here);
    part.lookAt(ahead);
    part.scale.setScalar(hidden(distance) ? 0 : 1);
    part.updateMatrix();
  };

  return (t: number) => {
    const lead = engineAt(t);
    stand(front, lead);
    for (let i = 0; i < COACHES; i++) {
      stand(pose, lead + 2 + i * COACH);
      coaches.setMatrixAt(i, pose.matrix);
    }
    coaches.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < PUFFS; i++) {
      const age = ((t / PUFF_LIFE + i / PUFFS) % 1) * PUFF_LIFE;
      const born = engineAt(t - age);
      course.at(born, puffAt);
      const grown = age / PUFF_LIFE;
      const wander = Math.sin(i * 7.7) * grown;
      position.setXYZ(
        i,
        puffAt.x + wander * 0.7,
        puffAt.y + 0.55 + grown * 2.3 + wander * 0.3,
        puffAt.z + wander - grown
      );
      puff.setXY(i, 0.35 + grown * 2.3, hidden(born) || age > t ? 0 : (1 - grown) ** 1.4);
    }
    position.needsUpdate = true;
    puff.needsUpdate = true;
  };
}

export function tunnelMouth(m: Stonework) {
  const at = TRACK.getPointAt(0.016);
  const along = TRACK.getTangentAt(0.016);
  m.stand({ x: at.x, z: at.z, turn: Math.atan2(along.x, along.z) });
  m.put(BOX, STONE, [0, 1.5, 0], [1.3, 1.7, 0.6]);
  m.lamp([0, 2.1, 0.3], [0.5, 0.66, 0.02], 0, 0x2a1310);
  m.lamp([0, 2.1, 0.305], [0.3, 0.4, 0.02], 0, 0x9a4a1c);
  for (const side of [-1, 1]) {
    m.tower({ at: [side * 0.72, 0, 0.1], girth: 0.26, tall: 3.3, hat: 1.1, awake: 0.4 });
    m.lamp([side * 0.4, 2.5, 0.34], [0.09, 0.13, 0.05], 0, CANDLE);
  }
}

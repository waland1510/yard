import * as THREE from 'three';
import { bow } from '../confections';
import { RING } from '../front-shapes';
import { markRestless } from '../mesh-flags';
import { makeRng } from '../rng';
import { BULB, type Point } from '../street-kit';
import type { Stage } from '../world-set';

const MIDDLE: Point = [-10.9, 6.95, -14.7];
const SIZE = 2.3;
const WALL = -16.75;
const GOLD = 0xf0c56a;

/** Every tile is flat and one colour, so that the whole ball twinkles as it turns. */
function tiles(rows: number) {
  const [positions, facings, middles, tints, order]: number[][] = [[], [], [], [], []];
  const rng = makeRng(1977);
  const on = (up: number, round: number, r: number) =>
    [Math.sin(up) * Math.cos(round) * r, Math.cos(up) * r, Math.sin(up) * Math.sin(round) * r] as const;
  for (let row = 0; row < rows; row++) {
    const [top, foot] = [(row / rows) * Math.PI, ((row + 1) / rows) * Math.PI];
    const middle = (top + foot) / 2;
    const count = Math.max(4, Math.round(Math.sin(middle) * rows * 2));
    for (let i = 0; i < count; i++) {
      const [from, to] = [(i / count) * Math.PI * 2, ((i + 1) / count) * Math.PI * 2];
      const gap = 0.05;
      const [a, b] = [from + (to - from) * gap, to - (to - from) * gap];
      const [c, d] = [top + (foot - top) * gap, foot - (foot - top) * gap];
      const start = positions.length / 3;
      const facing = on(middle, (from + to) / 2, 1);
      const tint = rng();
      for (const corner of [on(d, a, 1), on(d, b, 1), on(c, b, 1), on(c, a, 1)]) {
        positions.push(...corner);
        facings.push(...facing);
        middles.push(...facing);
        tints.push(tint);
      }
      order.push(start, start + 2, start + 1, start, start + 3, start + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(facings, 3));
  geometry.setAttribute('middle', new THREE.Float32BufferAttribute(middles, 3));
  geometry.setAttribute('tint', new THREE.Float32BufferAttribute(tints, 1));
  geometry.setIndex(order);
  return geometry;
}

const mirrors = () =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec3 middle;
      attribute float tint;
      varying vec3 shown;
      varying float own;
      void main(){
        vec3 n=normalize(mat3(modelMatrix)*normal);
        vec3 at=(modelMatrix*vec4(middle,1.)).xyz;
        shown=reflect(normalize(at-cameraPosition),n);
        own=tint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 shown;
      varying float own;
      float lamp(vec3 d,vec3 to,float tight){ return pow(max(dot(d,normalize(to)),0.),tight); }
      void main(){
        vec3 d=normalize(shown);
        vec3 sky=mix(vec3(1.,.56,.74),vec3(.5,.72,1.),smoothstep(0.,.75,d.y));
        vec3 street=mix(vec3(.86,.32,.56),vec3(.4,.16,.42),(1.-smoothstep(-.7,0.,d.y)));
        vec3 colour=mix(street,sky,smoothstep(-.08,.1,d.y))*(.42+.62*own);
        colour+=vec3(1.,.9,.95)*2.6*lamp(d,vec3(.5,.62,.6),26.);
        colour+=vec3(1.,.5,.8)*2.*lamp(d,vec3(-.7,.2,.7),34.);
        colour+=vec3(.5,.95,1.)*2.*lamp(d,vec3(.75,-.25,.6),40.);
        colour+=vec3(1.,.86,.45)*2.4*lamp(d,vec3(-.1,-.55,.8),46.);
        colour+=vec3(1.4)*step(.955,own)*smoothstep(-.5,.7,d.z);
        gl_FragColor=vec4(colour,1.);
      }`,
  });

const SPOT = new THREE.CircleGeometry(1, 14);
const COLOURS = [0xffffff, 0xff8cc8, 0x9ee6ff, 0xffe08a];

function spots({ group, fine, onTick }: Stage) {
  const count = fine ? 64 : 26;
  const light = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  light.userData.surface = 'none';
  const mesh = new THREE.InstancedMesh(SPOT.clone(), light, count);
  mesh.name = 'disco-spots';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const rng = makeRng(54);
  const plan = Array.from({ length: count }, (_, i) => ({
    side: i % 2 ? 1 : -1,
    lane: rng(),
    from: rng(),
    pace: 0.55 + rng() * 0.35,
    size: 0.1 + rng() * 0.13,
  }));
  plan.forEach((_, i) => {
    mesh.setColorAt(i, new THREE.Color(COLOURS[i % COLOURS.length]));
  });
  group.add(mesh);
  const each = new THREE.Object3D();
  onTick((t) => {
    plan.forEach(({ side, lane, from, pace, size }, i) => {
      const u = (from + (t * pace) / 24) % 1;
      const ends = Math.min(1, u * 8, (1 - u) * 8);
      if (i % 3) {
        each.position.set(side * 11.65 + (u - 0.5) * 10.6, 4.9 + lane * 5.3, WALL + 0.14);
        each.rotation.set(0, 0, 0.3);
        each.scale.set(size * 1.5 * ends + 0.001, size * ends + 0.001, 1);
      } else {
        each.position.set((u - 0.5) * 30, 0.1, -5.9 - lane * 6.4);
        each.rotation.set(-Math.PI / 2, 0, 0);
        each.scale.set(size * 2 * ends + 0.001, size * 1.3 * ends + 0.001, 1);
      }
      each.updateMatrix();
      mesh.setMatrixAt(i, each.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
}

export function mirrorBall(stage: Stage) {
  const { kit, group, fine, onTick } = stage;
  const [x, y, z] = MIDDLE;
  const top = y + SIZE + 1.15;
  kit.rod('solid', GOLD, [x, top, WALL], [x, top, z + 0.35], 0.12);
  kit.rod('solid', GOLD, [x, top - 1.5, WALL + 0.1], [x, top, z - 0.2], 0.07);
  kit.shape(BULB, 'solid', 0xff5fa8, [x, top, z + 0.5], [0.2, 0.2, 0.24]);
  for (let i = 0; i < 4; i++)
    kit.shape(RING, 'trim', GOLD, [x, top - 0.18 - i * 0.2, z], [0.11, 0.15, 0.5], [0, i % 2 ? Math.PI / 2 : 0, 0]);
  kit.post('solid', GOLD, [x, y + SIZE - 0.12, z], 0.3, 0.32);
  bow(kit, [x, y + SIZE + 0.35, z + 0.36], 1.5, 0xff3f94);
  kit.light({ colour: 0xffa6d0, intensity: 0.7, reach: 9, size: 1.4 }, [x + 0.6, y, z + 3.4]);

  const ball = new THREE.Mesh(tiles(fine ? 26 : 16), mirrors());
  ball.name = 'mirror-ball';
  ball.position.set(...MIDDLE);
  ball.scale.setScalar(SIZE);
  markRestless(ball);
  group.add(ball);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.985, fine ? 32 : 18, fine ? 20 : 12),
    new THREE.MeshStandardMaterial({ color: 0xffb0d4, roughness: 0.6 })
  );
  core.material.userData.surface = 'none';
  core.name = 'mirror-ball-core';
  ball.add(core);
  onTick((t) => {
    ball.rotation.y = t * 0.32;
  });
  spots(stage);
}

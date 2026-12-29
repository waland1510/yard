import * as THREE from 'three';
import { furnished, type Interior } from '../interior';
import { markRestless } from '../mesh-flags';
import { seated } from '../still-figure';
import { tubeLight } from '../tube-light';
import { DOLLS, doll } from './room-kit';
import { MOUTH } from './room-slide-plan';
import { DAY, REPEAT, reachAt, slideWall } from './room-slide-wall';
import { flamingo } from './room-toys';

export const SITTING = 0.78;
/** The flume must be straight up to `from`, because `slideMouth` paints a straight one. */
const BENDS = { from: 7, to: 17 };
const COURSE = { aside: 0.5, dip: 0.17, fall: 0.18 };
const LONG = 112;
const STEP = 0.25;
/** Must be farther than one sees round the bends, or the jump back by `REPEAT` shows. */
const SIGHT = 20;
const GLARE = 3;
const THROWN = { share: 0.4, most: 0.42, eyes: 0.6 };
const GRAVITY = 9.8;
const AHEAD = 1.6;

const { smoothstep, clamp, lerp } = THREE.MathUtils;
const WAVE = (Math.PI * 2) / REPEAT;

const headingAt = (s: number) => {
  const bends = smoothstep(s, BENDS.from, BENDS.to);
  return {
    yaw: bends * COURSE.aside * Math.sin(WAVE * (s - BENDS.from)),
    pitch: bends * (COURSE.dip * Math.sin(2 * WAVE * (s - BENDS.from) + 1) - COURSE.fall),
  };
};

const middles = (() => {
  const spots = [new THREE.Vector3()];
  for (let i = 1; i <= LONG / STEP; i++) {
    const { yaw, pitch } = headingAt((i - 0.5) * STEP);
    const flat = Math.cos(pitch) * STEP;
    spots.push(
      spots[i - 1].clone().add(new THREE.Vector3(-Math.sin(yaw) * flat, Math.sin(pitch) * STEP, -Math.cos(yaw) * flat))
    );
  }
  return spots;
})();

function middleAt(s: number): THREE.Vector3 {
  if (s <= 0) return new THREE.Vector3(0, 0, -s);
  const at = Math.min(s / STEP, middles.length - 1.001);
  const i = Math.floor(at);
  return middles[i].clone().lerp(middles[i + 1], at - i);
}

const turned = (s: number, roll: number) => {
  const { yaw, pitch } = headingAt(s);
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
};

function thrown(s: number, pace: number) {
  const bend = (headingAt(s + 0.5).yaw - headingAt(s - 0.5).yaw) * pace ** 2;
  return clamp((bend / GRAVITY) * THROWN.share, -THROWN.most, THROWN.most);
}

function pipe(fine: boolean) {
  const [step, sides] = fine ? [0.5, 48] : [1, 24];
  const rings = LONG / step;
  const positions: number[] = [];
  const places: number[] = [];
  const index: number[] = [];
  const [right, up, spot] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i <= rings; i++) {
    const s = i * step;
    const [middle, turn, reach] = [middleAt(s), turned(s, 0), reachAt(s)];
    right.set(1, 0, 0).applyQuaternion(turn);
    up.set(0, 1, 0).applyQuaternion(turn);
    for (let k = 0; k <= sides; k++) {
      const round = (k / sides) * Math.PI * 2 - Math.PI;
      spot
        .copy(middle)
        .addScaledVector(right, Math.sin(round) * reach)
        .addScaledVector(up, Math.cos(round) * reach);
      positions.push(spot.x, spot.y, spot.z);
      places.push(round, s);
      const at = i * (sides + 1) + k;
      if (i < rings && k < sides) index.push(at, at + 1, at + sides + 1, at + 1, at + sides + 2, at + sides + 1);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  made.setAttribute('place', new THREE.Float32BufferAttribute(places, 2));
  made.setIndex(index);
  return made;
}

function behind() {
  const disc = new THREE.CircleGeometry(MOUTH.radius + 0.03, 24).rotateY(Math.PI).translate(0, 0, 0.3);
  const { count } = disc.attributes.position;
  const tones = Array.from({ length: count }, (_, i) => (i ? [0.95, 0.24, 0.5] : [1.5, 1.2, 1.3])).flat();
  disc.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  return new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
}

const MATE: Interior = {
  key: 'dream-slide-mate',
  reach: 1000,
  parts: [
    {
      light: () =>
        tubeLight(
          [
            { at: [0, 1.7], gap: 0, first: 0, span: [-0.6, 0.6], colour: 0xffe2ee, power: 0.8, reach: 1.5 },
            { at: [0.9, 0.6], gap: 0, first: 0, span: [-0.6, 0.6], colour: 0xff8fc6, power: 0.4, reach: 1 },
            { at: [-0.9, 0.6], gap: 0, first: 0, span: [-0.6, 0.6], colour: 0xa9f0e4, power: 0.35, reach: 1 },
          ],
          0x8c6a7c,
          [0, 100, 1]
        ),
      build: (kit, fine) => {
        flamingo(kit, [0, 0, 0], 1.05);
        const cheer = seated(0.1, {
          lean: -0.12,
          nod: -0.1,
          feet: [
            [0.13, 0.26, 0.78],
            [-0.13, 0.28, 0.76],
          ],
          hands: [
            [0.36, 1.32, 0.06],
            [-0.34, 1.34, 0.02],
          ],
          curl: 0.25,
        });
        doll(kit, DOLLS.coral, cheer, [0, 0, -0.06], 0, fine ? 'near' : 'far');
      },
    },
  ],
};

export interface Flume {
  group: THREE.Group;
  seat: (rider: THREE.Object3D, s: number, pace: number) => void;
  lead: (s: number, pace: number, seconds: number, left: number) => void;
  finish: (s: number) => number;
  dispose: () => void;
}

export const goingRound = (s: number) => (s > BENDS.to + SIGHT + REPEAT ? s - REPEAT : s);

export function createFlume(fine: boolean): Flume {
  const wall = slideWall(fine, false);
  const tube = new THREE.Mesh(pipe(fine), wall.material);
  tube.frustumCulled = false;
  const cap = behind();
  const { inside: mate } = furnished(MATE, fine);
  mate.ready();
  const skins = new Set<THREE.Material>();
  mate.traverse((part) => {
    if (part instanceof THREE.Mesh) for (const skin of [part.material].flat()) skins.add(skin);
  });
  // A material that turns transparent halfway needs another shader, and the picture stops for it.
  for (const skin of skins) skin.transparent = true;
  const sled = new THREE.Group();
  sled.add(mate);
  mate.rotation.y = Math.PI;
  const group = new THREE.Group();
  group.name = 'flume';
  group.add(tube, cap, sled);
  markRestless(group);

  function settle(who: THREE.Object3D, s: number, pace: number, eyes: number, height: number) {
    const lean = thrown(s, pace);
    const middle = middleAt(s);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(turned(s, lean));
    who.quaternion.copy(turned(s + AHEAD * eyes, lean * lerp(1, THROWN.eyes, eyes)));
    who.position
      .copy(middle)
      .addScaledVector(up, height - reachAt(s))
      .addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(who.quaternion), -height);
  }

  return {
    group,
    seat(rider, s, pace) {
      settle(rider, s, pace, 1, SITTING);
      wall.pass(s, pace);
    },
    lead(s, pace, seconds, left) {
      wall.tick(seconds);
      for (const skin of skins) skin.opacity = left;
      sled.visible = left > 0;
      settle(sled, Math.min(s, LONG - 1), pace, 0, 0);
      sled.position.y += 0.02 * Math.sin(seconds * 9);
      mate.rotation.set(0.03 * Math.sin(seconds * 7), Math.PI + 0.16 * Math.sin(seconds * 1.7), 0);
    },
    finish(s) {
      wall.end(s);
      return s - GLARE;
    },
    dispose() {
      group.removeFromParent();
      tube.geometry.dispose();
      wall.material.dispose();
      cap.geometry.dispose();
      cap.material.dispose();
      for (const skin of skins) skin.dispose();
    },
  };
}

export function createVeil() {
  const material = new THREE.MeshBasicMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    depthFunc: THREE.AlwaysDepth,
    fog: false,
  });
  material.color.setRGB(...DAY);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 10), material);
  mesh.name = 'veil';
  mesh.position.y = SITTING;
  mesh.frustumCulled = false;
  mesh.renderOrder = 2000;
  mesh.visible = false;
  markRestless(mesh);
  return {
    mesh,
    /** Once opaque it must write depth, or the contact shadows behind it show through. */
    draw(level: number) {
      material.opacity = level;
      material.depthWrite = level >= 1;
      mesh.visible = level > 0.002;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}

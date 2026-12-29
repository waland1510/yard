import * as THREE from 'three';
import { CloseUp } from '../close-up';
import { markRestless } from '../mesh-flags';
import { prefersStillness, ShowKit } from '../panem-vehicles';
import { TubeKit, type TubeLight, tubeMesh } from '../tube-light';
import { Panels } from './vehicle-panels';
import { DOOR_HEAD, DOORWAYS, SIDES, STEP } from './vehicle-streetcar-plan';

const PLANE = 1.135;
const GAP = 0.01;
const FOLDED = THREE.MathUtils.degToRad(84);
const THICK = 0.014;
const [FOOT, TOP] = [STEP.height + 0.03, DOOR_HEAD - 0.02];
const SECONDS = 0.45;
const NOTICES = { outside: 2.4, inside: 1.05 };

const PAINT = { outside: 0x6d141c, rubber: 0x17181a, kick: 0x2c655d, frame: 0xe9dcbd, bar: 0xc3c8cb };

interface Doorway {
  side: number;
  middle: number;
  wide: number;
}

const WAYS: readonly Doorway[] = SIDES.flatMap((side) =>
  DOORWAYS.map(([from, to]) => ({ side, middle: (from + to) / 2, wide: to - from }))
);
const WIDE = (WAYS[0].wide / 2 - GAP) / 2;
const EACH = 4;

function placesOf({ side, middle, wide }: Doorway, open: number): THREE.Matrix4[] {
  const [sin, cos] = [Math.sin(open * FOLDED), Math.cos(open * FOLDED)];
  return [1, -1].flatMap((way) => {
    const hinge = new THREE.Vector3(side * PLANE, 0, middle - way * (wide / 2 - GAP));
    const fold = hinge.clone().add(new THREE.Vector3(-side * sin * WIDE, 0, way * cos * WIDE));
    const panel = (at: THREE.Vector3, turn: 1 | -1) =>
      new THREE.Matrix4()
        .makeBasis(
          new THREE.Vector3(-turn * side * sin, 0, way * cos),
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(side * cos, 0, turn * way * sin)
        )
        .setPosition(at);
    return [panel(hinge, 1), panel(fold, -1)];
  });
}

const RAILS = [
  { from: FOOT, to: 0.7 },
  { from: 1.28, to: 1.34 },
  { from: 2.17, to: TOP },
];

function outsideOf(fine: boolean): THREE.BufferGeometry {
  const kit = new ShowKit(fine);
  const deep = THICK / 2;
  for (const { from, to } of RAILS)
    kit.box('lacquer', PAINT.outside, [WIDE, to - from, THICK], [WIDE / 2, (from + to) / 2, deep], undefined, 0);
  for (const x of [0.016, WIDE - 0.016])
    kit.box('lacquer', PAINT.outside, [0.032, TOP - FOOT, THICK], [x, (TOP + FOOT) / 2, deep], undefined, 0);
  kit.box('lacquer', PAINT.rubber, [0.007, TOP - FOOT, THICK * 1.5], [WIDE, (TOP + FOOT) / 2, deep], undefined, 0);
  const { lacquer } = kit.done();
  if (!lacquer) throw new Error('a door leaf without paint');
  return lacquer;
}

function insideOf(fine: boolean): THREE.BufferGeometry {
  const kit = new TubeKit(fine);
  const deep = -THICK / 2;
  for (const [i, { from, to }] of RAILS.entries())
    kit.box([WIDE, to - from, THICK], i === 0 ? PAINT.kick : PAINT.frame, [WIDE / 2, (from + to) / 2, deep], {
      gloss: 0.4,
    });
  for (const x of [0.016, WIDE - 0.016])
    kit.box([0.032, TOP - 0.7, THICK], PAINT.frame, [x, (TOP + 0.7) / 2, deep], { gloss: 0.4 });
  kit.box([WIDE - 0.05, 0.02, 0.02], PAINT.bar, [WIDE / 2, 1.12, -0.04], { ground: 'steel', gloss: 0.8 });
  const [leaf, spare] = kit.geometries();
  spare.dispose();
  return leaf;
}

export interface FoldingDoors {
  leaves: CloseUp;
  drive: (open: number) => void;
}

export function foldingDoors(
  reach: number,
  fine: boolean,
  paint: THREE.Material,
  saloon: () => TubeLight
): FoldingDoors {
  const open = WAYS.map(() => 0);
  let driven = 1;
  const leaves = new CloseUp(reach, () => {
    const places = WAYS.flatMap((way) => placesOf(way, 0));
    const sheets = [new Panels(outsideOf(fine), places), new Panels(insideOf(fine), places)];
    const light = saloon();
    const outside = new THREE.Mesh(sheets[0].geometry, paint);
    const inside = tubeMesh(sheets[1].geometry, light);
    outside.castShadow = outside.receiveShadow = true;
    inside.material.fog = false;
    const eye = new THREE.Vector3();
    const crossing = new THREE.Vector3();
    let kerb = 0;
    let before = performance.now();
    outside.onBeforeRender = (_, __, camera) => {
      light.eye.value.copy(outside.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld)));
      if (kerb === 0) kerb = outside.worldToLocal(crossing.set(0, 0, 0)).x > 0 ? -1 : 1;
      const now = performance.now();
      const step = prefersStillness() ? 1 : Math.min(0.1, (now - before) / 1000) / SECONDS;
      before = now;
      const within = Math.abs(eye.x) < PLANE;
      for (const [i, way] of WAYS.entries()) {
        const away = Math.hypot(eye.x - way.side * PLANE, eye.z - way.middle);
        const notices = NOTICES[within ? 'inside' : 'outside'] * (open[i] > 0 ? 1.3 : 1);
        const wanted = way.side === kerb || away < notices ? driven : 0;
        if (open[i] === wanted) continue;
        open[i] += THREE.MathUtils.clamp(wanted - open[i], -step, step);
        const swung = THREE.MathUtils.smoothstep(open[i], 0, 1);
        for (const [k, place] of placesOf(way, swung).entries())
          for (const sheet of sheets) sheet.move(i * EACH + k, place);
      }
    };
    for (const mesh of [outside, inside]) markRestless(mesh);
    return [outside, inside];
  });
  return {
    leaves,
    drive(target) {
      driven = target;
    },
  };
}

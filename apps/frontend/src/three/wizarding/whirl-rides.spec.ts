// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import type { Cast, Whirl } from './whirl';
import { CHIMNEY_POST } from './whirl-chimney';
import { FOLDED_MAP } from './whirl-fold';
import { PANEL } from './whirl-fold-sheet';
import { createShell, understudy } from './whirl-shell';
import { SEVEN_LEAGUES } from './whirl-strides';
import { arc, gait, landing, STRIDE } from './whirl-strides-gait';

const DT = 1 / 60;
const RIDES = [
  ['chimney', CHIMNEY_POST],
  ['strides', SEVEN_LEAGUES],
  ['fold', FOLDED_MAP],
] as const;
const TIERS = [
  ['High', true],
  ['Low', false],
] as const;
const BOOT = { calls: 2, triangles: 7000 };
const WAYS: readonly (readonly [x: number, y: number, z: number])[] = [
  [0, 0, -1],
  [0.8, 0, -0.6],
  [1, 0.1, 0],
  [0, -1, 0.02],
  [-0.7, 0, 0.7],
  [0, 0, 1],
  [0, 1, 0.02],
];

beforeEach(() => {
  installFakeCanvas();
});

function boarded(design: Whirl, fine: boolean, calm = false) {
  const uniforms = design.uniforms();
  const { mesh, common, setSolid } = createShell(design.glsl, uniforms, calm);
  const set = new THREE.Group();
  set.add(mesh);
  const gaze = new THREE.Vector3(0, 0, -1);
  const cast: Cast = {
    common,
    own: uniforms,
    setSolid,
    set,
    skins: design.skins?.({ ...common, ...uniforms }, fine) ?? {},
    fine,
    look: () => gaze.clone(),
    sink: () => undefined,
  };
  return { set, gaze, uniforms, skins: cast.skins, play: design.play(cast, uniforms) };
}

function* frames({ seconds }: Whirl, { play }: ReturnType<typeof boarded>, waits: number) {
  for (let t = 0; t <= seconds.leave; t += DT) {
    play.leave(t, DT);
    yield 'leave';
  }
  for (let t = 0; t < seconds.pass + waits || !(play.mayArrive?.() ?? true); t += DT) {
    if (t > seconds.pass + waits + 20) throw new Error('it never may arrive');
    play.pass(t, DT);
    yield 'pass';
  }
  for (let t = 0; t <= seconds.arrive; t += DT) {
    play.arrive(t, DT);
    yield 'arrive';
  }
}

function drawn(set: THREE.Group) {
  const sum = { calls: 0, triangles: 0 };
  set.traverseVisible((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const { geometry } = part;
    const copies = geometry instanceof THREE.InstancedBufferGeometry ? geometry.instanceCount : 1;
    if (copies === 0 || !geometry.hasAttribute('position')) return;
    sum.calls += 1;
    sum.triangles += (copies * (geometry.getIndex()?.count ?? geometry.getAttribute('position').count)) / 3;
  });
  return sum;
}

const layoutOf = ({ attributes }: THREE.BufferGeometry) =>
  Object.entries(attributes)
    .map(([name, part]) => `${name} ${part.itemSize} ${part instanceof THREE.InstancedBufferAttribute}`)
    .sort();

describe.each(RIDES)('%s', (_name, design) => {
  it.each(TIERS)('ride_onTheTier%s_costsNoMoreThanItMayWhereverOneLooks', (_tier, fine) => {
    const extra = design === SEVEN_LEAGUES ? BOOT : { calls: 0, triangles: 0 };
    const ride = boarded(design, fine);
    let nth = 0;
    for (const _ of frames(design, ride, 6)) {
      ride.gaze.set(...WAYS[nth % WAYS.length]).normalize();
      nth += 1;
      const { calls, triangles } = drawn(ride.set);
      expect(calls + extra.calls).toBeLessThanOrEqual(40);
      expect(triangles + extra.triangles).toBeLessThanOrEqual(60_000);
    }
  });

  it.each(TIERS)('understudies_onTheTier%s_haveTheCornersOfTheRealThings', (_tier, fine) => {
    const ride = boarded(design, fine);
    const stubs = new Map<string, string[]>();
    for (const stub of understudy(design, fine).children as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[])
      stubs.set(stub.material.fragmentShader, layoutOf(stub.geometry));
    const compared = new Set<string>();
    for (const _ of frames(design, ride, 0)) {
      ride.set.traverseVisible((part) => {
        if (!(part instanceof THREE.Mesh)) return;
        const { fragmentShader } = part.material as THREE.ShaderMaterial;
        if (compared.has(fragmentShader)) return;
        compared.add(fragmentShader);
        expect(layoutOf(part.geometry)).toEqual(stubs.get(fragmentShader));
      });
    }
    expect(compared.size).toBe(stubs.size);
  });

  it('corners_ofEverythingInIt_areNumbers', () => {
    const ride = boarded(design, true);
    for (const _ of frames(design, ride, 0));
    ride.set.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      for (const { array } of Object.values((part.geometry as THREE.BufferGeometry).attributes))
        expect(array.every(Number.isFinite)).toBe(true);
    });
  });

  it('ride_forSomebodyWhoWantsStillness_isNothingButItsBackdrop', () => {
    const { set, play } = boarded(design, true, true);
    play.pass(0.1, DT);
    expect(set.children).toHaveLength(1);
  });
});

it.each([
  ['chimney', CHIMNEY_POST],
  ['strides', SEVEN_LEAGUES],
] as const)('%s_whileTheStreetIsBuiltSlowly_goesOnWithoutAJump', (_name, design) => {
  const ride = boarded(design, false);
  const eye: THREE.Vector3 = ride.uniforms.eyeAt.value;
  const last = new THREE.Vector3();
  const start = new THREE.Vector3();
  let part = '';
  for (const now of frames(design, ride, 25)) {
    if (now !== 'pass') continue;
    if (part === now) expect(eye.distanceTo(last)).toBeLessThan(0.8);
    else start.copy(eye);
    part = now;
    last.copy(eye);
  }
  expect(start.z - last.z).toBeGreaterThan(200);
});

it('chimney_whereverTheRideMayEnd_isAlightBeforeOneDivesIn', () => {
  const lit = Array.from({ length: 40 }, (_, i) => {
    const ride = boarded(CHIMNEY_POST, false);
    for (const now of frames(CHIMNEY_POST, ride, i * 0.05)) if (now === 'arrive') break;
    return ride.uniforms.called.value.z;
  });
  expect(Math.min(...lit)).toBe(1);
});

it('gait_strideAfterStride_comesDownOnTimeAndRestsOnTheGround', () => {
  for (const nth of [1, 2, 7]) {
    expect(gait(landing(nth) - 0.001)).toMatchObject({ done: nth - 1, down: 1 });
    expect(gait(landing(nth) - 0.001).air).toBeCloseTo(1, 2);
    expect(gait(landing(nth) + 0.001)).toMatchObject({ done: nth, air: 0 });
  }
  expect(landing(2) - landing(1)).toBeCloseTo(STRIDE);
  expect([arc(0), arc(1)]).toEqual([0, 0]);
  expect(arc(0.5)).toBeCloseTo(1);
  expect(arc(0.42)).toBeGreaterThan(0.95);
});

it('fold_whenOneTurnsRoundOnTheWay_comesAlongWithoutAJump', () => {
  const ride = boarded(FOLDED_MAP, false);
  const ahead = () => new THREE.Vector3(0, 0, -1).applyMatrix3(ride.uniforms.aim.value);
  let last = ahead();
  for (const part of frames(FOLDED_MAP, ride, 6)) {
    if (part === 'arrive') break;
    if (part === 'pass') ride.gaze.set(0.2, 0.3, 1).normalize();
    expect(ahead().angleTo(last)).toBeLessThan(0.25);
    last = ahead();
  }
  expect(last.angleTo(ride.gaze)).toBeLessThan(0.05);
});

it('fold_forSomebodyWhoWantsStillness_liesWhereOneLooksAsTheRideBeginsAndStaysThere', () => {
  const { gaze, uniforms, play } = boarded(FOLDED_MAP, true, true);
  const start = gaze.set(0.6, 0.1, 0.8).normalize().clone();
  for (let nth = 0; nth < 5; nth++) play.pass(nth * DT, DT);
  gaze.set(-1, 0, 0);
  for (let nth = 0; nth < 60; nth++) play.pass(nth * DT, DT);
  expect(new THREE.Vector3(0, 0, -1).applyMatrix3(uniforms.aim.value).angleTo(start)).toBeLessThan(0.01);
});

function foldedSheet() {
  const ride = boarded(FOLDED_MAP, false);
  const sheet = ride.set.children.find(
    (part): part is THREE.Mesh => part instanceof THREE.Mesh && part.geometry.hasAttribute('homeMid')
  );
  if (!sheet) throw new Error('there is no sheet');
  const rows = (panel: number) => {
    const { poseX, poseY, poseZ } = sheet.geometry.attributes;
    return [poseX, poseY, poseZ].map(
      (row) => new THREE.Vector4(row.getX(panel), row.getY(panel), row.getZ(panel), row.getW(panel))
    );
  };
  return { ride, sheet, rows, corners: sheet.geometry.attributes };
}

it('fold_whileItClosesAndOpens_keepsEveryPanelAwayFromTheEyes', () => {
  const { ride, sheet, rows, corners } = foldedSheet();
  const spots = [-0.5, -0.25, 0, 0.25, 0.5].flatMap((x, _, all) =>
    all.map((y) => new THREE.Vector4(x * PANEL, y * PANEL, 0, 1))
  );
  let nearest = Number.POSITIVE_INFINITY;
  for (const _ of frames(FOLDED_MAP, ride, 0)) {
    if (!sheet.visible) continue;
    for (let i = 0; i < corners.poseX.count; i++) {
      const pose = rows(i);
      if (pose.every(({ x, y, z }) => x === 0 && y === 0 && z === 0)) continue;
      for (const spot of spots) nearest = Math.min(nearest, Math.hypot(...pose.map((row) => row.dot(spot))));
    }
  }
  expect(nearest).toBeGreaterThan(15);
});

it('fold_whileTheStreetIsBuiltSlowly_liftsItsLidNowAndThenAndShutsItWithoutAJump', () => {
  const { ride, rows, corners } = foldedSheet();
  const lid = Array.from({ length: corners.hang.count }, (_, i) => i).find((i) => corners.hang.getZ(i) < 0) ?? 0;
  const facing = (panel: number) => new THREE.Vector3(...rows(panel).map(({ z }) => z)).normalize();
  const open = () => Math.PI - facing(lid).angleTo(facing(0));
  const waited: number[] = [];
  let shut = Number.POSITIVE_INFINITY;
  for (const part of frames(FOLDED_MAP, ride, 6)) {
    const now = open();
    if (part === 'pass' && (waited.length > 0 || now < 0.01)) waited.push(now);
    if (part === 'arrive') shut = Math.min(shut, now);
  }
  expect(Math.max(...waited)).toBeGreaterThan(0.4);
  waited.slice(1).forEach((now, i) => {
    expect(Math.abs(now - waited[i])).toBeLessThan(0.08);
  });
  expect(shut).toBeLessThan(0.01);
});

it('fold_beforeAndAfterItIsFolded_isTheWholeStreetWithoutAGap', () => {
  const { ride, sheet, corners } = foldedSheet();
  const gap = () => {
    const { homeMid, poseX, poseY, poseZ } = corners;
    const mid = new THREE.Vector3();
    const now = new THREE.Vector3();
    let widest = 0;
    for (let i = 0; i < homeMid.count; i++) {
      if (mid.fromBufferAttribute(homeMid, i).lengthSq() === 0) continue;
      now.set(poseX.getW(i), poseY.getW(i), poseZ.getW(i));
      widest = Math.max(widest, now.distanceTo(mid));
    }
    return widest;
  };
  const gaps: number[] = [];
  for (const _ of frames(FOLDED_MAP, ride, 0)) if (sheet.visible) gaps.push(gap());
  expect(gaps[0]).toBeLessThan(0.05);
  expect(Math.max(...gaps)).toBeGreaterThan(60);
  expect(gaps.at(-1)).toBeLessThan(0.05);
});

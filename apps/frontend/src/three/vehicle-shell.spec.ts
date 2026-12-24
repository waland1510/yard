import * as THREE from 'three';
import { every, rectangle, rounded, Shell, wheelCuts, wheelHem } from './vehicle-shell';

const BOX = { width: 2, bottom: 0.2, top: 1.2, rear: -2, front: 2, round: [0.1, 0.1, 0.1] as const };
const ARCHES = [{ z: 1, y: 0.3, radius: 0.4 }];

const facing = (geometry: THREE.BufferGeometry) => {
  const { position, normal } = geometry.attributes;
  const { index } = geometry;
  const [a, b, c, n] = Array.from({ length: 4 }, () => new THREE.Vector3());
  let wrong = 0;
  for (let i = 0; i < (index?.count ?? 0); i += 3) {
    const at = [0, 1, 2].map((k) => index?.getX(i + k) ?? 0);
    [a, b, c].forEach((point, k) => point.fromBufferAttribute(position, at[k]));
    const face = b.clone().sub(a).cross(c.clone().sub(a));
    if (face.length() < 1e-9) continue;
    if (face.dot(n.fromBufferAttribute(normal, at[0])) < 0) wrong++;
  }
  return wrong;
};

describe('Shell', () => {
  it('skin_ofAPlainBox_staysInsideItsSizeAndFacesOutwards', () => {
    const skin = new Shell(BOX).skin({ x: [0], y: [0.6], z: [0], curve: 3 });
    skin.computeBoundingBox();
    const { min, max } = skin.boundingBox ?? new THREE.Box3();
    expect(min.toArray().map((v) => Math.round(v * 100) / 100)).toEqual([-1, 0.2, -2]);
    expect(max.toArray().map((v) => Math.round(v * 100) / 100)).toEqual([1, 1.2, 2]);
    expect(facing(skin)).toBe(0);
  });

  it('skin_withWheelArches_leavesNoMetalInsideThem', () => {
    const skin = new Shell(BOX).skin({
      x: [],
      y: [0.9],
      z: wheelCuts(ARCHES, 12),
      curve: 2,
      hem: wheelHem(ARCHES, 0.2),
      hemTop: 0.9,
    });
    const { position } = skin.attributes;
    const [{ z, y, radius }] = ARCHES;
    for (let i = 0; i < position.count; i++) {
      if (Math.abs(position.getX(i)) < 0.98) continue;
      expect(Math.hypot(position.getZ(i) - z, position.getY(i) - y)).toBeGreaterThan(radius - 0.02);
    }
  });

  it('seat_onEachFace_turnsAPartAwayFromTheBody', () => {
    const shell = new Shell(BOX);
    for (const [face, x, z] of [
      ['left', 1, 0],
      ['right', -1, 0],
      ['front', 0, 1],
      ['rear', 0, -1],
    ] as const) {
      const out = new THREE.Vector3(0, 0, 1).transformDirection(shell.seat(face, 0, 0.7));
      expect(out.x).toBeCloseTo(x);
      expect(out.z).toBeCloseTo(z);
    }
  });

  it('patch_liftedOffTheBody_liesJustOutsideIt', () => {
    const { position } = new Shell(BOX).patch('left', rectangle(-0.5, 0.4, 0.5, 0.9), 0.01).attributes;
    for (let i = 0; i < position.count; i++) expect(position.getX(i)).toBeCloseTo(1.01, 3);
  });
});

it('wheelHem_acrossAnArch_risesOverTheWheelAndReturnsToTheSill', () => {
  const hem = wheelHem(ARCHES, 0.2);
  expect(hem(1)).toBeCloseTo(0.7);
  expect(hem(0)).toBe(0.2);
  expect(hem(1.41)).toBe(0.2);
});

it('rounded_onARectangle_staysWithinItsCorners', () => {
  for (const [a, b] of rounded(rectangle(-1, 0, 1, 2), 0.3, 4)) {
    expect(Math.abs(a)).toBeLessThanOrEqual(1.0001);
    expect(b).toBeGreaterThanOrEqual(-0.0001);
    expect(b).toBeLessThanOrEqual(2.0001);
  }
});

it('every_withAStep_includesBothEnds', () => {
  expect(every(0, 1, 0.25)).toEqual([0, 0.25, 0.5, 0.75, 1]);
});

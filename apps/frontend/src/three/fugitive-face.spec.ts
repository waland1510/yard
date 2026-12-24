import * as THREE from 'three';
import { eyeGeometry, faceGeometry, facePicture, HEAD_DROP, HEAD_SIZE, maskGeometry, onFace } from './fugitive-face';

const points = (geometry: THREE.BufferGeometry) => {
  const at = geometry.getAttribute('position');
  return Array.from({ length: at.count }, (_, i) => [at.getX(i), at.getY(i), at.getZ(i)] as const);
};

describe.each(['near', 'far'] as const)('a face seen from %s', (grain) => {
  it('onFace_anyPoint_liesOnTheModelledSkin', () => {
    const skin = points(faceGeometry(grain)).filter(([, , z]) => z > 0);
    for (const [x, y] of [
      [0, -0.05],
      [0.04, -0.02],
      [-0.03, 0.06],
    ]) {
      const [, , depth] = onFace(x, y);
      const near = skin
        .map(([a, b, z]) => ({ far: Math.hypot(a * HEAD_SIZE - x, b * HEAD_SIZE + HEAD_DROP - y), z: z * HEAD_SIZE }))
        .sort((a, b) => a.far - b.far)[0];
      expect(Math.abs(near.z - depth)).toBeLessThan(0.008);
    }
  });

  it('maskGeometry_worn_coversTheFaceButNotTheEyes', () => {
    const covers = points(maskGeometry(grain))
      .filter(([, , z]) => z > 0.03)
      .map(([x, y, z]) => ({
        x: Math.abs(x),
        y,
        proud: z * HEAD_SIZE - onFace(x * HEAD_SIZE, y * HEAD_SIZE + HEAD_DROP)[2],
      }));
    const eye = covers.filter(({ x, y }) => Math.hypot(x - 0.0315, (y - 0.07) * 1.6) < 0.01);
    const bridge = covers.filter(({ x, y }) => x < 0.006 && y > 0.07 && y < 0.09);
    expect(eye.length).toBeGreaterThan(0);
    expect(eye.every(({ proud }) => proud < 0)).toBe(true);
    expect(bridge.length).toBeGreaterThan(0);
    expect(bridge.every(({ proud }) => proud > 0)).toBe(true);
  });

  it('eyeGeometry_behindTheMask_looksOutOverTheSkin', () => {
    const head = [faceGeometry(grain), maskGeometry(grain)].map((geometry) => new THREE.Mesh(geometry));
    const ray = new THREE.Raycaster();
    for (const [x, y, z] of (['iris', 'pupil'] as const).flatMap((part) => points(eyeGeometry(part, grain)))) {
      ray.set(new THREE.Vector3(x, y, 1), new THREE.Vector3(0, 0, -1));
      expect(1 - ray.intersectObjects(head)[0].distance).toBeLessThan(z);
    }
  });

  it('facePicture_twoFugitives_shareThePixelsButNotTheTexture', () => {
    const [one, other] = [facePicture(grain), facePicture(grain)];
    expect(one).not.toBe(other);
    expect(one.image.data).toBe(other.image.data);
  });
});

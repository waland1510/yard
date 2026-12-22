// @vitest-environment jsdom
import * as THREE from 'three';
import { DOORS_SHUT } from '../core/journey-timing';
import { createTunnelRig, TUBE_TUNNEL, type TunnelStyle } from './tunnel';

const FLOO: TunnelStyle = { ...TUBE_TUNNEL, train: false };
const trip = { start: new THREE.Vector3(3, 1.6, -4), forward: new THREE.Vector3(1, 0, 0), destination: 'Bank' };

beforeEach(() => {
  const ctx: unknown = new Proxy(
    {},
    { get: (_, key) => (key === 'measureText' ? () => ({ width: 400 }) : () => undefined), set: () => true }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as CanvasRenderingContext2D);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe.each([
  ['train', TUBE_TUNNEL],
  ['chute', FLOO],
])('tunnel rig, %s', (_, style) => {
  it('tunnelRig_built_addsNoLightsToTheScene', () => {
    const { group } = createTunnelRig(style, { ...trip, steady: false });
    const lights: THREE.Object3D[] = [];
    group.traverse((object) => object instanceof THREE.Light && lights.push(object));
    expect(lights).toHaveLength(0);
  });

  it('tunnelRig_disposed_releasesEveryGeometryMaterialAndPicture', () => {
    const rig = createTunnelRig(style, { ...trip, steady: false });
    const held = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture>();
    rig.group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      held.add(object.geometry).add(object.material);
      if (object.material.map) held.add(object.material.map);
    });
    const released = new Set<unknown>();
    for (const item of held) (item as THREE.Material).addEventListener('dispose', () => released.add(item));
    rig.dispose();
    expect(released.size).toBe(held.size);
  });
});

describe('tunnel rig', () => {
  const lookAt = (rig: ReturnType<typeof createTunnelRig>, t: number) => {
    const camera = new THREE.PerspectiveCamera(66, 1.6);
    rig.travel(camera, t);
    return { position: camera.position, facing: camera.getWorldDirection(new THREE.Vector3()) };
  };

  it('tunnelRig_doorsShut_turnsFromTheEscalatorToTheWindow', () => {
    const rig = createTunnelRig(TUBE_TUNNEL, { ...trip, steady: false });
    expect(lookAt(rig, DOORS_SHUT - 0.05).facing.dot(trip.forward)).toBeGreaterThan(0.7);
    expect(Math.abs(lookAt(rig, DOORS_SHUT + 0.05).facing.dot(trip.forward))).toBeLessThan(0.05);
  });

  it('tunnelRig_reducedMotion_keepsTheHeadLevel', () => {
    const tilt = (steady: boolean) => {
      const camera = new THREE.PerspectiveCamera();
      createTunnelRig(FLOO, { ...trip, steady }).travel(camera, 0.5);
      return Math.abs(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).y);
    };
    expect(tilt(true)).toBeLessThan(0.01);
    expect(tilt(false)).toBeGreaterThan(0.5);
  });
});

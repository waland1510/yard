// @vitest-environment jsdom
import * as THREE from 'three';
import { DOORS_SHUT } from '../core/journey-timing';
import { installFakeCanvas } from '../test/fake-canvas';
import { survey } from '../test/set-contract';
import { createTunnelRig, TUBE_TUNNEL, type TunnelStyle } from './tunnel';

const FLOO: TunnelStyle = { ...TUBE_TUNNEL, train: false };
const trip = { start: new THREE.Vector3(3, 1.6, -4), forward: new THREE.Vector3(1, 0, 0), destination: 'Bank' };

beforeEach(installFakeCanvas);
afterEach(() => {
  vi.restoreAllMocks();
});

describe.each([
  ['train', TUBE_TUNNEL, false],
  ['chute', FLOO, false],
  ['detailed train', TUBE_TUNNEL, true],
  ['detailed slide', FLOO, true],
  ['detailed chimney', { ...FLOO, flue: true }, true],
] as const)('tunnel rig, %s', (_, style, fine) => {
  const visit = () => survey(createTunnelRig(style, { ...trip, steady: false, fine }));

  it('tunnelRig_builtTwice_isTheSameWithoutRealLights', () => {
    const { plan, lights } = visit();
    expect(visit().plan).toEqual(plan);
    expect(lights).toBe(0);
  });

  it('tunnelRig_disposed_releasesEveryGeometryMaterialAndPicture', () => {
    const { draws, left } = visit();
    expect(draws).toBeGreaterThan(1);
    expect(left).toEqual([]);
  });
});

describe.each([false, true])('tunnel rig, detailed %s', (fine) => {
  const lookAt = (rig: ReturnType<typeof createTunnelRig>, t: number) => {
    const camera = new THREE.PerspectiveCamera(66, 1.6);
    rig.travel(camera, t);
    return { position: camera.position, facing: camera.getWorldDirection(new THREE.Vector3()) };
  };

  it('tunnelRig_doorsShut_turnsFromTheEscalatorToTheWindow', () => {
    const rig = createTunnelRig(TUBE_TUNNEL, { ...trip, steady: false, fine });
    expect(lookAt(rig, DOORS_SHUT - 0.05).facing.dot(trip.forward)).toBeGreaterThan(0.7);
    expect(Math.abs(lookAt(rig, DOORS_SHUT + 0.05).facing.dot(trip.forward))).toBeLessThan(0.05);
  });

  it('tunnelRig_reducedMotion_keepsTheHeadLevel', () => {
    const tilt = (steady: boolean) => {
      const camera = new THREE.PerspectiveCamera();
      createTunnelRig(FLOO, { ...trip, steady, fine }).travel(camera, 0.5);
      return Math.abs(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).y);
    };
    expect(tilt(true)).toBeLessThan(0.01);
    expect(tilt(false)).toBeGreaterThan(0.5);
  });
});

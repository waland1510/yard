import * as THREE from 'three';
import { block, makeHandle, type VehicleHandle } from './vehicle-kit';
import { createVehiclePicker } from './vehicle-picker';

function park(x: number, z: number): VehicleHandle {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 4), new THREE.MeshStandardMaterial());
  const hit = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 4), new THREE.MeshBasicMaterial({ visible: false }));
  body.position.y = hit.position.y = 1;
  group.add(body, hit);
  const vehicle = makeHandle(
    group,
    hit,
    'taxi',
    1,
    { tint: [], tintColor: 0, glow: [] },
    { rideOffsetY: 0, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  group.position.set(x, 0, z);
  vehicle.group.updateMatrixWorld(true);
  return vehicle;
}

function street(...vehicles: VehicleHandle[]) {
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.set(0, 1.6, 0);
  const look = (yaw: number, pitch = 0) => {
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.updateMatrixWorld(true);
  };
  look(0);
  return { look, picker: createVehiclePicker(camera, () => vehicles) };
}

describe('vehiclePicker', () => {
  it('vehiclePicker_lookingAtAVehicle_findsItAndNothingBeside', () => {
    const taxi = park(0, -10);
    const { look, picker } = street(taxi, park(9, -10));
    expect(picker.ahead()).toBe(taxi);
    look(Math.PI);
    expect(picker.ahead()).toBeNull();
  });

  it('vehiclePicker_withAStillCamera_castsNoFurtherRays', () => {
    const cast = vi.spyOn(THREE.Raycaster.prototype, 'intersectObjects');
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const { look, picker } = street(park(0, -10));
    for (let frame = 0; frame < 10; frame++) picker.ahead();
    expect(cast).toHaveBeenCalledTimes(1);
    look(0.01);
    picker.ahead();
    expect(cast).toHaveBeenCalledTimes(2);
    now.mockReturnValue(1300);
    picker.ahead();
    expect(cast).toHaveBeenCalledTimes(3);
    vi.restoreAllMocks();
  });

  it('vehiclePicker_withReach_takesTheVehicleBelowThePointOfView', () => {
    const taxi = park(0, -10);
    const { look, picker } = street(taxi, park(9, -10));
    look(0.05, 0.4);
    expect(picker.ahead()).toBeNull();
    look(0.06, 0.4);
    expect(picker.ahead(0.24)).toBe(taxi);
  });
});

describe('vehicle one stands in', () => {
  const enterable = (x: number, z: number) => {
    const bus = park(x, z);
    bus.entrance = { way: () => [], inside: () => [] };
    return bus;
  };

  it('vehiclePicker_insideAVehicle_findsItUnlessAnotherIsInTheMiddle', () => {
    const [bus, taxi] = [enterable(0, 0), park(0, -40)];
    const { look, picker } = street(bus, taxi);
    expect(picker.ahead()).toBe(taxi);
    for (const yaw of [1, Math.PI]) {
      look(yaw);
      expect(picker.ahead()).toBe(bus);
    }
  });

  it.each([
    ['room', { bounds: block(-1, 0, -2, 1, 2, 2), solids: [block(-1, -0.2, -2, 1, 0, 2)] }, undefined],
    ['hall', undefined, block(-1, 0, -2, 1, 2, 2)],
  ])('vehiclePicker_insideThe_%s_meansItWhateverIsBehindTheWalls', (_, room, roof) => {
    const [bus, taxi] = [enterable(0, 0), park(0, -10)];
    Object.assign(bus, { room, entrance: { ...bus.entrance, roof } });
    const { picker } = street(bus, taxi);
    expect(picker.at(new THREE.Vector2(0, 0))).toBe(bus);
    expect(picker.ahead()).toBe(bus);
  });

  it('setHover_fromInside_answersWithoutLightingItUp', () => {
    const bus = enterable(0, 0);
    const parts = bus.group.children.length;
    bus.setHover(true, true);
    expect(bus.hovered).toBe(true);
    expect(bus.group.children).toHaveLength(parts);
    bus.setHover(true, false);
    expect(bus.group.children.length).toBeGreaterThan(parts);
  });
});

describe('vehicle focus', () => {
  const lights = (vehicle: VehicleHandle) => vehicle.group.children.filter(({ name }) => name === 'vehicle-focus');

  it('setHover_untilLookedAt_addsNothingToTheVehicle', () => {
    const taxi = park(0, 0);
    expect(lights(taxi)).toHaveLength(0);
    taxi.setHover(true);
    taxi.setHover(false);
    taxi.setHover(true);
    expect(lights(taxi)).toHaveLength(2);
    expect(taxi.hovered).toBe(true);
  });
});

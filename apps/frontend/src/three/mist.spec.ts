import * as THREE from 'three';
import { AIR_UNIFORMS } from './air';
import { createMist } from './mist';
import { block } from './vehicle-kit';

const HULL = block(-1.3, 0, -4, 1.3, 4.4, 4);
const LOOK = { ground: 'street', snowing: true, lamp: new THREE.Color(0xffc27a) } as const;

function around(vehicle: THREE.Object3D, look: Parameters<typeof createMist>[1] = LOOK) {
  const mist = createMist(HULL, look);
  onTestFinished(mist.dispose);
  mist.surround(vehicle);
  const mesh = vehicle.getObjectByName('mist') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  return { mist, mesh, uniforms: mesh.material.uniforms };
}

function facing(yaw: number) {
  const vehicle = new THREE.Group();
  vehicle.rotation.y = yaw;
  vehicle.updateMatrixWorld();
  return vehicle;
}

it('mist_aroundABus_enclosesItButLeavesItsShadowOnTheRoad', () => {
  const { mesh } = around(facing(0));
  const box = new THREE.Box3().setFromObject(mesh);
  expect(box.min.x).toBeLessThan(HULL.min.x);
  expect(box.max.y).toBeGreaterThan(HULL.max.y);
  expect(box.min.y).toBeGreaterThan(0.1);
});

it('mist_beforeItRises_isNotDrawn', () => {
  const { mist, uniforms } = around(facing(0));
  expect(mist.set.visible).toBe(false);
  mist.thicken(0.4);
  expect(mist.set.visible).toBe(true);
  expect(uniforms.level.value).toBe(0.4);
  mist.thicken(0);
  expect(mist.set.visible).toBe(false);
});

it('mist_handedToABusThatFacesAnotherWay_turnsTheSkyOnlySlowly', () => {
  const { mist, uniforms } = around(facing(0));
  const heading = () => uniforms.heading.value as THREE.Vector2;
  const seen = (yaw: number) => {
    const { x, y } = heading();
    // The same turn as `vOut` in the shader.
    const [ax, az] = [Math.sin(yaw), Math.cos(yaw)];
    return Math.atan2(ax * x + az * y, az * x - ax * y);
  };
  const before = seen(0);
  const next = facing(Math.PI / 2);
  mist.surround(next);
  expect(Math.cos(seen(Math.PI / 2) - before)).toBeCloseTo(1);
  mist.tick(0.1);
  expect(Math.cos(seen(Math.PI / 2) - before)).toBeGreaterThan(0.9);
  for (let i = 0; i < 100; i++) mist.tick(0.05);
  expect(heading().x).toBeCloseTo(1, 4);
});

it('mist_theAirChangesWithTheStreet_followsGently', () => {
  const air = AIR_UNIFORMS.skyAir.value;
  const before = air.slice();
  onTestFinished(() => air.set(before));
  air.fill(0.2);
  const { mist, uniforms } = around(facing(0));
  const own = uniforms.skyAir.value as Float32Array;
  air.fill(0.8);
  mist.tick(1 / 60);
  expect(own[0]).toBeGreaterThan(0.2);
  expect(own[0]).toBeLessThan(0.3);
  for (let i = 0; i < 200; i++) mist.tick(0.05);
  expect(own[0]).toBeCloseTo(0.8);
});

it('mist_fromEveningIntoDaylight_putsTheLampsOutGently', () => {
  const air = AIR_UNIFORMS.skyAir.value;
  const before = air.slice();
  onTestFinished(() => air.set(before));
  air.fill(0.2);
  const { mist, uniforms } = around(facing(0));
  expect(uniforms.day.value).toBe(0);
  air.fill(0.8);
  let last = 0;
  for (let i = 0; i < 200; i++) {
    mist.tick(1 / 30);
    expect(uniforms.day.value).toBeGreaterThanOrEqual(last);
    expect(uniforms.day.value - last).toBeLessThan(0.15);
    last = uniforms.day.value;
  }
  expect(last).toBeCloseTo(1);
});

it('mist_overWater_hasWavesInsteadOfHouses', () => {
  expect(around(facing(0)).mesh.material.defines).not.toHaveProperty('AFLOAT');
  expect(around(facing(0), { ...LOOK, ground: 'water' }).mesh.material.defines).toHaveProperty('AFLOAT');
});

it('mist_disposed_leavesTheVehicleAsItWas', () => {
  const vehicle = facing(0);
  const mist = createMist(HULL, LOOK);
  mist.surround(vehicle);
  mist.dispose();
  expect(vehicle.children).toHaveLength(0);
});

function streetOf(...walls: readonly number[]) {
  const scene = new THREE.Scene();
  const colours = Array.from({ length: 1700 }, (_, i) => new THREE.Color(walls[i % walls.length]).toArray()).flat();
  const houses = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(1700 * 3).fill(5), 3))
    .setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  const wall = new THREE.Mesh(houses);
  wall.name = 'street-wall';
  const vehicle = new THREE.Group();
  scene.add(wall, vehicle);
  return vehicle;
}

it('mist_inAStreet_paintsItsHousesInTheColoursOfThatStreet', () => {
  const [pink, mint, brick] = [0xff8fbf, 0x8fdcc4, 0x7a3b2a];
  const { mist, uniforms } = around(streetOf(pink, mint));
  const hues = () => new Set((uniforms.walls.value as THREE.Color[]).map((hue) => hue.getHex()));
  expect(hues()).toEqual(new Set([pink, mint]));
  mist.surround(streetOf(brick));
  mist.tick(1 / 60);
  expect(hues()).not.toContain(brick);
  for (let i = 0; i < 200; i++) mist.tick(0.05);
  expect(hues()).toEqual(new Set([brick]));
});

it('mist_betweenTwoStreets_isOneWallAndOtherwiseThickensStepByStep', () => {
  const { mist, mesh } = around(facing(0));
  const boxes = () =>
    Math.min(mesh.geometry.drawRange.count, mesh.geometry.attributes.position.count - mesh.geometry.drawRange.start) /
    36;
  mist.thicken(0.5);
  expect(boxes()).toBeGreaterThan(2);
  mist.thicken(1);
  expect(boxes()).toBe(1);
  const { position } = mesh.geometry.attributes;
  const wide = Array.from({ length: 36 }, (_, i) => position.getX(mesh.geometry.drawRange.start + i));
  expect(Math.max(...wide)).toBeCloseTo(HULL.max.x + 0.35);
});

import * as THREE from 'three';
import { CloseUp } from './close-up';
import { createVehicleFocus } from './vehicle-focus';

function cab() {
  const group = new THREE.Group();
  const paint = new THREE.MeshBasicMaterial();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 4), paint);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ transparent: true }));
  const seats = new CloseUp(10, () => [new THREE.Mesh(new THREE.SphereGeometry(), paint)]);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 4), new THREE.MeshBasicMaterial({ visible: false }));
  group.add(body, pane, seats, hit);
  const lit = () => group.children.filter(({ name }) => name === 'vehicle-focus') as THREE.Mesh[];
  const draw = () => {
    for (const part of lit()) {
      const [renderer, scene, camera, geometry, material, none] = [
        {} as THREE.WebGLRenderer,
        new THREE.Scene(),
        new THREE.PerspectiveCamera(),
        part.geometry,
        part.material as THREE.Material,
        new THREE.Group(),
      ];
      if (part.visible) part.onBeforeRender(renderer, scene, camera, geometry, material, none);
    }
  };
  return { seats, body, focus: createVehicleFocus(group, hit, 'taxi'), lit, draw };
}

beforeEach(() => void vi.useFakeTimers({ toFake: ['performance'] }));
afterEach(() => void vi.useRealTimers());

it('vehicleFocus_neverLookedAt_addsNothing', () => {
  const { focus, lit } = cab();
  focus(false);
  expect(lit()).toHaveLength(0);
});

it('vehicleFocus_outline_leavesOutTheGlassAndWhatIsIndoors', () => {
  const { focus, seats, body, lit } = cab();
  seats.ready();
  for (const seat of seats.children) seat.visible = true;
  focus(true);
  const [, hull] = lit();
  expect(hull.geometry.attributes.position.count).toBe(body.geometry.attributes.position.count);
});

it('vehicleFocus_lookedAwayFrom_fadesAndIsThenNoLongerDrawn', () => {
  const { focus, lit, draw } = cab();
  focus(true);
  vi.advanceTimersByTime(500);
  draw();
  focus(false);
  vi.advanceTimersByTime(60);
  draw();
  expect(lit().every(({ visible }) => visible)).toBe(true);
  vi.advanceTimersByTime(500);
  draw();
  expect(lit().some(({ visible }) => visible)).toBe(false);
  focus(true);
  expect(lit().filter(({ visible }) => visible)).toHaveLength(2);
});

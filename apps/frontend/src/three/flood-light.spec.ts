import * as THREE from 'three';
import { bakeFlood, type Dusk, FloodLight, type FloodSpec, lampSight } from './flood-light';

const FLOOD: FloodSpec = { from: [0.3, -1.2, 1], colour: 0xffc890, strength: 7, lampLevel: 0.5, halvesAfter: 6 };
const DUSK: Dusk = { sky: 0x7080b0, ground: 0x504040, strength: 1 };

function painted(geometry: THREE.BufferGeometry) {
  const { count } = geometry.attributes.position;
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  return geometry;
}

function brightness(geometry: THREE.BufferGeometry, pick: (position: THREE.Vector3, normal: THREE.Vector3) => boolean) {
  const { position, normal, color } = geometry.attributes;
  const [at, facing] = [new THREE.Vector3(), new THREE.Vector3()];
  const found: number[] = [];
  for (let i = 0; i < position.count; i++) {
    if (pick(at.fromBufferAttribute(position, i), facing.fromBufferAttribute(normal, i))) found.push(color.getX(i));
  }
  return found.reduce((sum, value) => sum + value, 0) / found.length;
}

it('lampSight_fromBelow_takesInEveryCornerOfTheMonument', () => {
  const box = new THREE.Box3(new THREE.Vector3(-30, 0, -60), new THREE.Vector3(42, 35, -40));
  const sight = lampSight(box, new THREE.Vector3(0.3, -1.2, 1).normalize());
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) {
        const seen = new THREE.Vector3(x, y, z).project(sight);
        for (const axis of seen.toArray()) expect(Math.abs(axis)).toBeLessThanOrEqual(1.0001);
      }
    }
  }
});

it('bakeFlood_aMoulding_isBrighterBelowThanOnTop', () => {
  const moulding = painted(new THREE.BoxGeometry(4, 0.4, 0.4).translate(0, 3, 0));
  bakeFlood(moulding, FLOOD, DUSK);
  const below = brightness(moulding, (_, { y }) => y < -0.9);
  const above = brightness(moulding, (_, { y }) => y > 0.9);
  expect(below).toBeGreaterThan(above * 2);
});

it('bakeFlood_upAWall_fades', () => {
  const wall = painted(new THREE.PlaneGeometry(10, 20, 1, 20).translate(0, 10.5, 0));
  bakeFlood(wall, FLOOD, DUSK);
  const at = (height: number) => brightness(wall, ({ y }) => Math.abs(y - height) < 0.3);
  expect(at(6.5)).toBeLessThan(at(1.5));
  expect(at(19.5)).toBeLessThan(at(6.5) * 0.5);
});

function stubRenderer() {
  const bound = new THREE.WebGLRenderTarget(4, 4);
  const calls: (THREE.WebGLRenderTarget | null)[] = [];
  const renderer = {
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => bound,
    getActiveCubeFace: () => 2,
    getActiveMipmapLevel: () => 1,
    setRenderTarget: vi.fn((target: THREE.WebGLRenderTarget | null) => calls.push(target)),
    clear: vi.fn(),
    properties: { has: () => true },
    render: vi.fn(),
  };
  return { renderer, bound, calls };
}

function lookAt(stone: THREE.Mesh, renderer: unknown) {
  const camera = new THREE.PerspectiveCamera();
  stone.onBeforeRender(
    renderer as THREE.WebGLRenderer,
    new THREE.Scene(),
    camera,
    stone.geometry,
    stone.material as THREE.Material,
    new THREE.Group()
  );
}

it('floodLight_twoFrames_takeTheShadowsOnceAndPutTheRendererBack', () => {
  const flood = new FloodLight(FLOOD);
  const stones = [0, 1].map(() => new THREE.Mesh(new THREE.BoxGeometry(20, 9, 3), new THREE.MeshStandardMaterial()));
  for (const stone of stones) flood.light(stone);
  const { renderer, bound, calls } = stubRenderer();
  for (const stone of [...stones, ...stones]) lookAt(stone, renderer);
  expect(renderer.render).toHaveBeenCalledOnce();
  expect(calls.at(-1)).toBe(bound);
  expect(renderer.setRenderTarget).toHaveBeenLastCalledWith(bound, 2, 1);
  expect(renderer.shadowMap.autoUpdate).toBe(true);
  flood.dispose();
});

it('floodLight_dispose_freesItsShadows', () => {
  const flood = new FloodLight(FLOOD);
  const stone = new THREE.Mesh(new THREE.BoxGeometry(20, 9, 3), new THREE.MeshStandardMaterial());
  flood.light(stone);
  const { renderer, calls } = stubRenderer();
  lookAt(stone, renderer);
  const release = vi.fn();
  calls[0]?.addEventListener('dispose', release);
  calls[0]?.depthTexture?.addEventListener('dispose', release);
  flood.dispose();
  expect(release).toHaveBeenCalledTimes(2);
});

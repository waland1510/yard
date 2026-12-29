import * as THREE from 'three';
import { installMatchMedia } from '../test/match-media';
import { atmosphereNamed } from './atmospheres';
import { createPostProcessing } from './post-processing';
import { playRide } from './ride';
import type { VehicleHandle } from './vehicles';
import { createWorld } from './world';

const { picture, reflections, render, rehearse, rehearseHidden, release } = vi.hoisted(() => ({
  picture: vi.fn(),
  reflections: vi.fn(),
  render: vi.fn(),
  rehearse: vi.fn(),
  rehearseHidden: vi.fn(),
  release: vi.fn(),
}));

vi.mock('three', async (load) => ({
  ...(await load<typeof THREE>()),
  WebGLRenderer: class {
    shadowMap = {};
    debug = {};
    state = { reset: vi.fn() };
    setDrawingBufferSize = vi.fn();
    setClearColor = vi.fn();
    dispose = vi.fn();
  },
}));
vi.mock('./sky-dome', () => ({
  createSkyDome: () => ({
    dome: new THREE.Object3D(),
    stars: Object.assign(new THREE.Object3D(), { name: 'stars' }),
    dress: vi.fn(),
    picture,
    reflections,
    drift: vi.fn(),
    dispose: vi.fn(),
  }),
}));
vi.mock('./post-processing', () => ({
  createPostProcessing: vi.fn(() => ({
    render,
    resize: vi.fn(),
    setGrade: vi.fn(),
    setQuality: vi.fn(),
    dispose: vi.fn(),
  })),
}));
vi.mock('./rehearsal', () => ({ createRehearsal: () => ({ run: rehearse, runHidden: rehearseHidden, release }) }));
vi.mock('./tunnel', () => ({
  TUBE_TUNNEL: { wall: 0x102030, train: true },
  createTunnelRig: () => ({ group: new THREE.Group(), travel: vi.fn(), dispose: vi.fn() }),
}));

const SKY = new THREE.CubeTexture();
let world: ReturnType<typeof createWorld>;
let canvas: HTMLCanvasElement;

beforeEach(() => {
  vi.useFakeTimers();
  installMatchMedia();
  picture.mockReturnValue(SKY);
  reflections.mockReturnValue(new THREE.Texture());
  rehearse.mockResolvedValue(undefined);
  canvas = document.createElement('canvas');
  world = createWorld(canvas);
});

afterEach(() => {
  world.destroy();
  render.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.clearAllMocks();
});

const frames = (count: number) => vi.advanceTimersByTimeAsync(count * 17);

function sunlight() {
  const sun = world.scene.children.find((light) => light instanceof THREE.DirectionalLight && light.castShadow);
  if (!(sun instanceof THREE.DirectionalLight)) throw new Error('missing sunlight');
  return sun.shadow;
}

it('world_smoothAtStartup_allocatesOnlyThePhoneBufferUntilQualityChanges', async () => {
  world.destroy();
  vi.stubGlobal('devicePixelRatio', 3);
  world = createWorld(canvas, { quality: 'low' });
  await frames(3);
  const { renderer, scene, camera } = world;
  expect(createPostProcessing).toHaveBeenLastCalledWith(renderer, scene, camera, 'low');
  expect(renderer.setDrawingBufferSize).toHaveBeenCalledExactlyOnceWith(window.innerWidth, window.innerHeight, 1);
  expect(sunlight().mapSize.x).toBe(1024);
  world.setQuality('high');
  await frames(1);
  expect(renderer.setDrawingBufferSize).toHaveBeenLastCalledWith(window.innerWidth, window.innerHeight, 2);
  expect(sunlight().mapSize.x).toBe(4096);
});

it('world_smooth_reusesRecentShadowsOnlyWithAStillCamera', async () => {
  world.setQuality('low');
  const shadow = sunlight();
  const updates: boolean[] = [];
  render.mockImplementation(() => updates.push(shadow.autoUpdate));
  await frames(5);
  expect(updates).toEqual([true, true, false, true, false]);
  expect(shadow.autoUpdate).toBe(true);

  updates.length = 0;
  const stop = world.addTick(() => world.camera.rotateY(0.1));
  await frames(3);
  stop();
  world.camera.position.x++;
  await frames(1);
  world.setAtmosphere('waterloo');
  await frames(1);
  world.setQuality('high');
  await frames(3);
  expect(updates).toEqual(Array(8).fill(true));
});

it('world_smoothAtThirtyFps_refreshesShadowsEveryFrame', () => {
  world.destroy();
  const request = vi.fn<typeof requestAnimationFrame>();
  vi.stubGlobal('requestAnimationFrame', request);
  world = createWorld(canvas, { quality: 'low' });
  const shadow = sunlight();
  render.mockImplementation(() => expect(shadow.autoUpdate).toBe(true));
  for (let i = 1; i <= 6; i++) request.mock.calls[i - 1][0]((i * 1000) / 30);
  expect(render).toHaveBeenCalledTimes(6);
});

function outside() {
  const { fog, background } = world.scene;
  if (!(fog instanceof THREE.Fog)) throw new Error('the street has no haze');
  return {
    air: 'isFogExp2' in fog,
    near: fog.near,
    background,
    dome: world.scene.children.find(({ type }) => type === 'Object3D')?.visible,
  };
}

function tubeRide() {
  const vehicle: VehicleHandle = {
    kind: 'underground',
    group: new THREE.Group(),
    hitMesh: new THREE.Mesh(),
    hovered: false,
    setHover: vi.fn(),
    rideOffsetY: 0,
    rideForwardLocal: new THREE.Vector3(0, 0, -1),
    targetNodeId: 9,
  };
  const overlay = { signal: new AbortController().signal, setFade: vi.fn(), setPhase: vi.fn() };
  return { overlay, done: playRide(world, vehicle, overlay, 'cinematic', () => undefined) };
}

describe.each([
  ['high', 'low', { air: false, background: SKY, dome: false }],
  ['low', 'high', { air: true, background: null, dome: true }],
] as const)('from %s to %s', (before, after, sky) => {
  it.each([
    ['boarding', 100],
    ['riding', 1100],
    ['arriving', 0],
  ])('world_tierChangedWhile_%s_comesOutUnderTheSkyOfTheNewTier', async (phase, wait) => {
    world.setQuality(before);
    world.setAtmosphere('harry-potter');
    const { overlay, done } = tubeRide();
    for (let i = 0; i < 400 && overlay.setPhase.mock.lastCall?.[0] !== phase; i++) await frames(1);
    await vi.advanceTimersByTimeAsync(wait);
    const wall = phase === 'riding' ? world.scene.background : null;
    world.setQuality(after);
    await frames(2);
    if (wall) {
      expect(world.scene.background).toBe(wall);
      expect(outside()).toMatchObject({ near: 8, dome: false });
    }
    await vi.advanceTimersByTimeAsync(9000);
    await done;
    await frames(2);
    expect(outside()).toEqual({ ...sky, near: atmosphereNamed('harry-potter').fogRange?.[0] });
    world.setAtmosphere('hyde-park');
    expect(outside().near).toBe(atmosphereNamed('hyde-park').fogRange?.[0]);
  });
});

it('world_resizedWhilePaused_drawsAgainOnce', async () => {
  await frames(3);
  world.setPaused(true);
  render.mockClear();
  window.dispatchEvent(new Event('resize'));
  await frames(10);
  expect(render).toHaveBeenCalledOnce();
});

describe('world with a street that takes long to get ready', () => {
  let ready: (value: undefined) => void;

  beforeEach(async () => {
    await frames(3);
    rehearse.mockReturnValue(
      new Promise((resolve) => {
        ready = resolve;
      })
    );
  });

  it('world_tierChanged_keepsTheOldPictureUntilTheNewOneIsReady', async () => {
    const { setDrawingBufferSize: setSize } = world.renderer;
    vi.mocked(setSize).mockClear();
    world.setQuality('low');
    void world.prepare();
    await frames(20);
    expect(setSize).not.toHaveBeenCalled();
    ready(undefined);
    await frames(2);
    expect(setSize).toHaveBeenCalledOnce();
  });

  it('prepare_whileOthersWaitAlready_joinsThem', async () => {
    const waiting = Promise.all([world.prepare(), world.prepare()]);
    ready(undefined);
    await waiting;
    expect(rehearse).toHaveBeenCalledOnce();
  });

  it.each([0, 100])('prepare_givenUpAfter_%sMs_letsTheCallerGoAndHoldsThePicture', async (wait) => {
    const giveUp = new AbortController();
    if (wait === 0) giveUp.abort();
    const waiting = world.prepare(giveUp.signal);
    await vi.advanceTimersByTimeAsync(wait);
    giveUp.abort();
    await waiting;
    render.mockClear();
    await frames(5);
    expect(render).not.toHaveBeenCalled();
    ready(undefined);
    await frames(2);
    expect(render).toHaveBeenCalled();
  });
});

it('prepare_graphicsContextLostMeanwhile_letsTheStreetBeSeenAnyway', async () => {
  const complain = vi.spyOn(console, 'error').mockReturnValue(undefined);
  rehearse.mockRejectedValueOnce(new TypeError('parameter 1 is not of type WebGLShader'));
  await world.prepare();
  render.mockClear();
  await frames(2);
  expect(render).toHaveBeenCalled();
  expect(complain).toHaveBeenCalledOnce();
  complain.mockRestore();
});

it('prepareHidden_whileTheSetsGetReady_keepsThePictureGoingUntilTheWorldEnds', async () => {
  const sets = [new THREE.Group()];
  rehearseHidden.mockReturnValueOnce(new Promise(() => undefined));
  void world.prepareHidden(sets);
  render.mockClear();
  await frames(5);
  expect(render).toHaveBeenCalledTimes(5);
  const [prepared, signal] = rehearseHidden.mock.lastCall ?? [];
  expect(prepared).toBe(sets);
  expect(signal.aborted).toBe(false);
  world.destroy();
  expect(signal.aborted).toBe(true);
  expect(release).toHaveBeenCalledOnce();
});

it('prepareHidden_nobodyNeedsTheSetsAnyMore_stops', async () => {
  const ride = new AbortController();
  rehearseHidden.mockReturnValueOnce(new Promise(() => undefined));
  void world.prepareHidden([new THREE.Group()], ride.signal);
  const [, signal] = rehearseHidden.mock.lastCall ?? [];
  expect(signal.aborted).toBe(false);
  ride.abort();
  expect(signal.aborted).toBe(true);
});

it('world_aStreetTakenDown_keepsOnlyTheTexturesThatAreStillSeen', async () => {
  const plate = (map: THREE.Texture) => new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ map }));
  const released: string[] = [];
  const texture = (name: string) => {
    const made = new THREE.Texture();
    made.addEventListener('dispose', () => released.push(name));
    return made;
  };
  const [own, shared, bus] = ['own', 'shared', 'bus'].map(texture);
  const street = new THREE.Group();
  const kept = plate(bus);
  street.add(plate(own), plate(shared), kept);
  world.scene.add(street, plate(shared));

  world.scene.attach(kept);
  world.scene.remove(street);
  street.clear();
  await frames(1);
  expect(released).toEqual(['own']);
});

it('world_resizedBeforeItsFirstFrame_waitsUntilItMayDraw', async () => {
  world.setPaused(true);
  window.dispatchEvent(new Event('resize'));
  await frames(10);
  expect(render).not.toHaveBeenCalled();
});

it.each(['low', 'high'] as const)('world_contextRestoredOn_%s_paintsAnewWhatTheCardHasLost', async (tier) => {
  world.setQuality(tier);
  world.setAtmosphere('harry-potter');
  await frames(3);
  world.setPaused(true);
  for (const drawn of [picture, reflections, render]) drawn.mockClear();
  const lost = world.scene.environment;
  reflections.mockReturnValue(new THREE.Texture());
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  await frames(10);
  expect(picture).toHaveBeenCalledTimes(tier === 'low' ? 1 : 0);
  expect(world.scene.environment).not.toBe(lost);
  expect(render).toHaveBeenCalledOnce();
});

it.each([
  ['low', 'westminster', true],
  ['high', 'westminster', false],
  ['low', 'kensington', false],
] as const)('world_onTheTier_%s_at_%s_drawsTheStarsAsPoints_%s', (tier, place, drawn) => {
  world.setAtmosphere(place);
  world.setQuality(tier);
  vi.advanceTimersByTime(100);
  expect(world.scene.getObjectByName('stars')?.visible).toBe(drawn);
});

it('world_inSlowMotion_holdsUpTheStreetButNotThePlayer', async () => {
  const passed = { street: 0, player: 0 };
  world.addTick((dt, _, own) => {
    passed.street += dt;
    passed.player += own;
  });
  await frames(10);
  expect(passed.street).toBeCloseTo(passed.player, 5);
  const before = { ...passed };
  world.setPace(0.2);
  await frames(50);
  expect((passed.street - before.street) / (passed.player - before.player)).toBeCloseTo(0.2, 2);
});

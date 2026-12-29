import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { createCctv } from './cctv';

const { run, letGo, render, forceContextLoss } = vi.hoisted(() => ({
  run: vi.fn(async (_signal: AbortSignal) => undefined),
  letGo: vi.fn(async () => undefined),
  render: vi.fn(),
  forceContextLoss: vi.fn(),
}));

vi.mock('three', async (load) => ({
  ...(await load<typeof THREE>()),
  WebGLRenderer: class {
    shadowMap = {};
    setSize = vi.fn();
    dispose = vi.fn();
    render = render;
    forceContextLoss = forceContextLoss;
  },
}));
vi.mock('./rehearsal', () => ({ createRehearsal: () => ({ run, release: letGo }) }));
vi.mock('./intersection', () => ({
  buildIntersection: () => ({ group: new THREE.Group(), tick: vi.fn(), dispose: vi.fn() }),
}));

function openFilm() {
  const onReady = vi.fn();
  const film = createCctv({
    screen: document.createElement('canvas'),
    node: 87,
    landmark: null,
    themeId: 'classic',
    vehicle: null,
    quality: 'low',
    steady: true,
    onReady,
    onSuspect: vi.fn(),
  });
  return { film, onReady };
}

function pending() {
  let done: () => void = () => undefined;
  const promise = new Promise<undefined>((resolve) => {
    done = () => resolve(undefined);
  });
  return { promise, done };
}

beforeEach(() => installFakeCanvas());
afterEach(() => vi.clearAllMocks());

it('cctv_shadersStillInRehearsal_waitsForThemBeforeItsFirstPicture', async () => {
  const rehearsal = pending();
  run.mockReturnValueOnce(rehearsal.promise);
  const { film, onReady } = openFilm();
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(render).not.toHaveBeenCalled();
  expect(onReady).not.toHaveBeenCalled();
  rehearsal.done();
  await vi.waitFor(() => expect(onReady).toHaveBeenCalledOnce());
  expect(render).toHaveBeenCalled();
  film.dispose();
  await vi.waitFor(() => expect(forceContextLoss).toHaveBeenCalledOnce());
});

it('cctv_closedWhileSearching_freesTheCardOnceItsShadersAreDone', async () => {
  const rehearsal = pending();
  const shaders = pending();
  run.mockReturnValueOnce(rehearsal.promise);
  letGo.mockReturnValueOnce(shaders.promise);
  const { film, onReady } = openFilm();
  film.dispose();
  expect(run.mock.lastCall?.[0].aborted).toBe(true);
  expect(letGo).not.toHaveBeenCalled();
  rehearsal.done();
  await vi.waitFor(() => expect(letGo).toHaveBeenCalledOnce());
  expect(forceContextLoss).not.toHaveBeenCalled();
  shaders.done();
  await vi.waitFor(() => expect(forceContextLoss).toHaveBeenCalledOnce());
  expect(render).not.toHaveBeenCalled();
  expect(onReady).not.toHaveBeenCalled();
});

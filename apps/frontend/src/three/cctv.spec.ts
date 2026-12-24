import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { createCctv } from './cctv';
import { later, paintWaiting } from './paint-later';

const { compileAsync, render, forceContextLoss } = vi.hoisted(() => ({
  compileAsync: vi.fn(async () => undefined),
  render: vi.fn(),
  forceContextLoss: vi.fn(),
}));

vi.mock('three', async (load) => ({
  ...(await load<typeof THREE>()),
  WebGLRenderer: class {
    shadowMap = {};
    setSize = vi.fn();
    dispose = vi.fn();
    compileAsync = compileAsync;
    render = render;
    forceContextLoss = forceContextLoss;
  },
}));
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

beforeEach(async () => {
  installFakeCanvas();
  await paintWaiting();
});
afterEach(() => vi.clearAllMocks());

it('cctv_picturesStillToPaint_linksItsShadersMeanwhile', async () => {
  const paint = vi.fn(() => expect(compileAsync).toHaveBeenCalledOnce());
  later(paint);
  const { film, onReady } = openFilm();
  await vi.waitFor(() => expect(onReady).toHaveBeenCalledOnce());
  expect(paint).toHaveBeenCalledOnce();
  film.dispose();
  expect(forceContextLoss).toHaveBeenCalledOnce();
});

it('cctv_closedWhileSearching_paintsNoMoreAndFreesTheCard', async () => {
  const paint = vi.fn();
  later(paint);
  const { film, onReady } = openFilm();
  film.dispose();
  await vi.waitFor(() => expect(forceContextLoss).toHaveBeenCalledOnce());
  expect(paint).not.toHaveBeenCalled();
  expect(render).not.toHaveBeenCalled();
  expect(onReady).not.toHaveBeenCalled();
});

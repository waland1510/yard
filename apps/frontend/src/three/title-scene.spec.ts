import * as THREE from 'three';
import { standardLook } from '../core/wardrobe';
import { installFakeCanvas } from '../test/fake-canvas';
import { createTitleScene } from './title-scene';

const { world, curtain } = vi.hoisted(() => {
  const curtain: { rise: () => void } = { rise: () => undefined };
  return {
    curtain,
    world: {
      setQuality: vi.fn(),
      setAtmosphere: vi.fn(),
      setPaused: vi.fn(),
      addTick: () => vi.fn(),
      prepare: () =>
        new Promise<void>((resolve) => {
          curtain.rise = resolve;
        }),
      destroy: vi.fn(),
      renderer: { forceContextLoss: vi.fn() },
    },
  };
});

vi.mock('./world', () => ({
  createWorld: () => ({ ...world, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera() }),
}));
vi.mock('./intersection', () => ({
  buildIntersection: () => ({ group: new THREE.Group(), tick: vi.fn(), dispose: vi.fn() }),
}));

function openTitle() {
  const onReady = vi.fn();
  const title = createTitleScene({
    canvas: document.createElement('canvas'),
    quality: 'low',
    outfit: standardLook('classic').outfit,
    still: false,
    onReady,
    onSound: vi.fn(),
  });
  return { title, onReady };
}

beforeEach(installFakeCanvas);
afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

it('titleScene_leftWhilePreparing_letsGoOfTheGraphicsCardAtOnce', async () => {
  const { title, onReady } = openTitle();
  title.dispose();
  expect(world.destroy).toHaveBeenCalledOnce();
  expect(world.renderer.forceContextLoss).toHaveBeenCalledOnce();
  await curtain.rise();
  expect(onReady).not.toHaveBeenCalled();
  expect(world.destroy).toHaveBeenCalledOnce();
});

it('titleScene_pausedWhilePreparing_staysPausedOnceReady', async () => {
  const { title, onReady } = openTitle();
  title.setPlaying(false);
  await curtain.rise();
  expect(onReady).toHaveBeenCalledOnce();
  expect(world.setPaused.mock.lastCall).toEqual([true]);
  title.dispose();
});

it.each([
  [new Date(2026, 11, 25), { season: 'winter', world: 'classic' }],
  [new Date(2027, 4, 5), null],
])('titleScene_on %s_hasTheStreetsOfThatTimeOfYear', (now, time) => {
  vi.useFakeTimers({ now, toFake: ['Date'] });
  const { title } = openTitle();
  expect(world.setAtmosphere).toHaveBeenCalledWith('waterloo', time);
  title.dispose();
});

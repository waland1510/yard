import { FULL_GAME } from '@yard/shared-utils';
import * as THREE from 'three';
import type { Beat, ChaseLeg, ChaseStory } from '../core/chase-story';
import { standardLook } from '../core/wardrobe';
import { installFakeCanvas } from '../test/fake-canvas';
import { createGetawayFilm } from './getaway-film';
import type { World } from './world';

const { createWorld } = vi.hoisted(() => ({ createWorld: vi.fn() }));

vi.mock('./world', () => ({ createWorld }));
vi.mock('./night-city', () => ({
  buildNightCity: () => ({ group: new THREE.Group(), tick: vi.fn(), seeFurther: vi.fn(), dispose: vi.fn() }),
}));
vi.mock('./intersection', () => ({
  buildIntersection: (scene: THREE.Scene) => {
    const group = new THREE.Group();
    scene.add(group);
    return { group, tick: vi.fn(), dispose: vi.fn() };
  },
}));

const leg = (to: number, from: number | null): ChaseLeg => ({
  round: 1,
  from,
  to,
  transport: 'underground',
  secret: false,
  double: false,
  revealed: false,
  before: new Map(),
  after: new Map(),
  gap: null,
  hunter: null,
});
const story: ChaseStory = {
  legs: [leg(115, null), leg(67, 115)],
  captor: null,
  cornered: null,
  closeCall: null,
  miles: 1,
  secretTickets: 0,
  finalNode: 67,
  rules: FULL_GAME,
};
const storyboard: Beat[] = [
  { kind: 'title', duration: 1 },
  { kind: 'leg', duration: 1, leg: 0, closeCall: false },
  { kind: 'cutaway', duration: 1, leg: 0, landmark: 'westminster' },
  { kind: 'cutaway', duration: 1, leg: 1, landmark: 'oxford-circus' },
  { kind: 'finale', duration: 1 },
];

beforeEach(() => {
  installFakeCanvas();
});

function screening() {
  const ticks: ((dt: number, t: number) => void)[] = [];
  let ready: () => void = () => undefined;
  const world = {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    addTick: (fn: (dt: number, t: number) => void) => {
      ticks.push(fn);
      return () => ticks.pop();
    },
    setQuality: vi.fn(),
    setAtmosphere: vi.fn(),
    setBackdrop: vi.fn(),
    holdDetail: vi.fn(),
    prepareHidden: vi.fn((_: readonly THREE.Object3D[]) => {
      return new Promise<void>((resolve) => {
        ready = resolve;
      });
    }),
    destroy: vi.fn(),
  };
  createWorld.mockReturnValue(world as unknown as World);
  const beats: string[] = [];
  const film = createGetawayFilm({
    canvas: document.createElement('canvas'),
    story,
    storyboard,
    themeId: 'classic',
    look: standardLook('classic'),
    quality: 'low',
    routeColor: '#ff3b26',
    detectiveColors: {},
    onBeat: ({ kind }) => beats.push(kind),
    onSuspect: vi.fn(),
    onEnd: vi.fn(),
  });
  const play = (seconds: number) => {
    for (let i = 0; i < seconds * 20; i++) for (const tick of ticks) tick(0.05, 0);
  };
  const setsReady = async () => {
    ready();
    await new Promise((resolve) => setTimeout(resolve));
  };
  return { world, film, beats, play, setsReady };
}

it('getawayFilm_streetsNotReady_keepsTheTitleUntilTheyAre', async () => {
  const { world, film, beats, play, setsReady } = screening();
  play(3);
  expect(world.prepareHidden).toHaveBeenCalledOnce();
  const [streets] = world.prepareHidden.mock.lastCall ?? [];
  expect(streets?.map(({ parent, visible }) => [parent, visible])).toEqual([
    [world.scene, false],
    [world.scene, false],
  ]);
  expect(beats).toEqual(['title']);
  await setsReady();
  play(0.5);
  expect(beats).toEqual(['title', 'leg']);
  play(1);
  expect(beats).toEqual(['title', 'leg', 'cutaway']);
  expect(streets?.map(({ visible }) => visible)).toEqual([true, false]);
  film.dispose();
});

it('getawayFilm_streetsNeverReady_goesOnWithoutThem', () => {
  const { film, beats, play } = screening();
  play(4.5);
  expect(beats).toEqual(['title']);
  play(1);
  expect(beats).toEqual(['title', 'leg']);
  film.dispose();
});

it('getawayFilm_closedWhileTheStreetsGetReady_freesTheWorldAndPlaysNoMore', async () => {
  const { world, film, beats, play, setsReady } = screening();
  play(1);
  film.dispose();
  expect(world.destroy).toHaveBeenCalledOnce();
  await setsReady();
  play(9);
  expect(beats).toEqual(['title']);
});

import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { BEFORE_THE_STREET } from './mesh-flags';
import { Glazing, type Outlook } from './room-glass';
import { bent, cutAway } from './stagecraft/bank-reshape';
import { raze } from './toronto/tower-hill-raze';

const PARLOUR: Outlook = { kind: 'home', room: [2.6, 3, 3.6, 0.9], panes: [2, 4], light: 1.4, drapes: 1 };
const [NEAR, HALFWAY, FAR] = [4, 12, 20];
/** Must never go back: all streets share the time at which the last room was built. */
const clock = { now: 1_000 };

function street(outlooks: readonly Outlook[], apart = 3) {
  const glazing = new Glazing();
  outlooks.forEach((outlook, i) => {
    glazing.pane(new THREE.Matrix4(), outlook, [i * apart, 0.9, 0], [1.4, 1.9], (i + 0.5) / outlooks.length);
  });
  const [painted] = glazing.meshes(1);
  const [keeper] = painted.children as [THREE.LOD];
  const camera = new THREE.PerspectiveCamera();
  const picture = (z: number, x = 0, y = 1.7) => {
    clock.now += 50;
    camera.position.set(x, y, z);
    camera.updateMatrixWorld(true);
    keeper.update(camera);
  };
  const stay = (z: number, x = 0, y = 1.7) => {
    for (let i = 0; i < 40 * outlooks.length; i++) picture(z, x, y);
  };
  const real = () => keeper.children.filter(({ visible }) => visible);
  const hidden = () => {
    const mood = painted.geometry.getAttribute('roomMood');
    return outlooks.map((_, i) => mood.getX(i * 4) < 0);
  };
  return { painted, keeper, picture, stay, real, hidden };
}

const row = (count: number) => Array.from({ length: count }, () => PARLOUR);

beforeEach(() => {
  installFakeCanvas();
  vi.spyOn(performance, 'now').mockImplementation(() => clock.now);
});
afterEach(() => vi.restoreAllMocks());

it('windowKeeper_beforeTheFirstPicture_showsOneOfEverythingToTheGraphicsCard', () => {
  const [sample, ...others] = street(row(3)).real() as THREE.Mesh<THREE.BufferGeometry, THREE.Material[]>[];
  expect(others).toEqual([]);
  expect(sample.material).toHaveLength(3);
  expect(sample.geometry.groups.map(({ materialIndex }) => materialIndex)).toEqual([0, 1, 2]);
});

it('windowKeeper_fromFarAway_leavesEveryRoomPainted', () => {
  const { stay, real, hidden } = street(row(2));
  stay(FAR);
  expect(real()).toHaveLength(0);
  expect(hidden()).toEqual([false, false]);
});

it('windowKeeper_walkedUpTo_putsRealRoomsInPlaceOfThePaintedOnes', () => {
  const { stay, real, hidden } = street(row(2));
  stay(NEAR);
  expect(real()).toHaveLength(2);
  expect(hidden()).toEqual([true, true]);
});

it('windowKeeper_behindAWayDownToTheTrains_drawsItsRoomsAfterThatIsClosed', () => {
  const { stay, keeper } = street(row(8));
  stay(NEAR, 10);
  const orders: number[] = [];
  keeper.traverseVisible((part) => {
    if (part instanceof THREE.Mesh) orders.push(part.renderOrder);
  });
  expect(orders.length).toBeGreaterThan(8);
  expect(Math.min(...orders)).toBeGreaterThan(BEFORE_THE_STREET.wayDown + 1);
  expect(Math.max(...orders)).toBeLessThan(0);
});

it('windowKeeper_aFewStepsBack_keepsTheRoomsUntilTheyAreLeftBehind', () => {
  const { stay, real, hidden } = street(row(1));
  stay(NEAR);
  stay(HALFWAY);
  expect([real().length, ...hidden()]).toEqual([1, true]);
  stay(FAR);
  expect([real().length, ...hidden()]).toEqual([0, false]);
});

it('windowKeeper_comingFromAfar_buildsNothingHalfway', () => {
  const { stay, real } = street(row(1));
  stay(HALFWAY);
  expect(real()).toHaveLength(0);
});

it('windowKeeper_leavingARoom_paintsItOnePictureBeforeItGoes', () => {
  const { stay, picture, real, hidden } = street(row(1));
  stay(NEAR);
  const seen: string[] = [];
  for (let i = 0; i < 20; i++) {
    picture(FAR);
    seen.push(`${hidden()[0] ? '' : 'painted '}${real().length ? 'real' : ''}`.trim());
  }
  expect([...new Set(seen)]).toEqual(['real', 'painted real', 'painted']);
  expect(seen.filter((each) => each === 'painted real')).toHaveLength(1);
});

it.each([
  ['insideTheHouse', -4, 1.7],
  ['farBelowTheSill', NEAR, -0.4],
  ['onARoof', NEAR, 9],
])('windowKeeper_%s_buildsNothing', (_, z, y) => {
  const { stay, real } = street(row(1));
  stay(z, 0, y);
  expect(real()).toHaveLength(0);
});

it('windowKeeper_inALongStreet_showsTheNearestAndForgetsTheRest', () => {
  const { stay, real, keeper } = street(row(30), 1.5);
  for (const x of [0, 20, 40]) {
    stay(1, x);
    expect(real()).toHaveLength(8);
    expect(keeper.children.length).toBeLessThanOrEqual(15);
  }
});

it('windowKeeper_aBay_isOneRoomBehindAllItsWindows', () => {
  const room = {};
  const bay = [-0.9, -0.3, 0.3, 0.9].map((x) => ({ ...PARLOUR, bay: { room, x, back: 0, yaw: 0 } }));
  const { stay, real, hidden } = street(bay, 0.6);
  stay(NEAR);
  expect(real()).toHaveLength(1);
  expect(hidden()).toEqual([true, true, true, true]);
});

it.each([
  ['cutAway', (set: THREE.Group, gone: THREE.Box3) => cutAway(set, gone)],
  ['bent', (set: THREE.Group, within: THREE.Box3) => bent(set, { within, move: (point) => point.setY(point.y + 1) })],
  ['raze', (set: THREE.Group, gone: THREE.Box3) => raze(set, (middle) => gone.containsPoint(middle))],
] as const)('windowKeeper_ofAWallChangedBy_%s_buildsNoRoomWhereItsWindowWas', (_, change) => {
  const { painted, stay, real, hidden } = street(row(3));
  const set = new THREE.Group();
  set.position.set(0, 0, -40);
  set.add(painted);
  change(set, new THREE.Box3(new THREE.Vector3(2, 0, -5), new THREE.Vector3(4, 4, 5)));
  stay(NEAR - 40);
  expect(real()).toHaveLength(2);
  expect(hidden()).toEqual([true, false, true]);
});

it('windowKeeper_whenTheStreetGoes_holdsNothingOnTheCard', () => {
  const { painted, keeper, stay } = street(row(2));
  stay(NEAR);
  const held = new Set<unknown>();
  keeper.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    for (const each of [part.geometry, part.material].flat()) {
      held.add(each);
      each.addEventListener('dispose', () => held.delete(each));
    }
  });
  expect(held.size).toBeGreaterThan(6);
  painted.geometry.dispose();
  expect(held.size).toBe(0);
  expect(keeper.children).toHaveLength(0);
});

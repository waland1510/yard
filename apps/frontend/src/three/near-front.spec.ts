import * as THREE from 'three';
import { inParts, onApproach } from './near-front';
import type { Outlook } from './room-glass';
import { type Layer, StreetKit } from './street-kit';

const OUTLOOK: Outlook = { kind: 'shop', room: [3, 3, 4, 0], panes: [1, 1], light: 1, drapes: 0 };
const JAR = new THREE.SphereGeometry(0.2, 12, 8);

const front = (kit: StreetKit, close: boolean) => {
  if (!close) {
    kit.pane([0, 0, 1, 1], 0, 0, 0.05, 3, 2);
    return;
  }
  for (let i = 0; i < 7; i++) kit.shape(JAR, 'ware', 0xffffff, [i * 0.4 + kit.extra() * 0.1, 0, 0], [1, 1, 1]);
  kit.sheet('trim', 0xffffff, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  kit.room(OUTLOOK, [0, 0, -0.2], [3, 2]);
};

function street(fine: boolean, away = 34) {
  const kit = new StreetKit(fine, () => 0.5, true);
  const pane = vi.spyOn(kit.glazing, 'pane');
  return { kit, pane, at: (draw: () => void) => kit.at(0, 0, away, 0, draw) };
}

const sizes = (batches: ReadonlyMap<Layer, { size: number }>) =>
  Object.fromEntries([...batches].filter(([, { size }]) => size > 0).map(([layer, { size }]) => [layer, size]));

it('onApproach_fromAfar_looksAsItDidWithoutIt', () => {
  const [{ kit, at }, usual] = [street(true), street(true)];
  at(() => onApproach(kit, front, { rooms: true }));
  usual.at(() => front(usual.kit, false));
  expect(sizes(kit.layers)).toEqual(sizes(usual.kit.layers));
  expect(kit.stalls).toHaveLength(1);
  expect(Object.keys(sizes(kit.stalls[0].build()))).toEqual(['ware', 'trim']);
});

it('onApproach_withRooms_keepsThemInTheStreetWhereTheFrontStands', () => {
  const { kit, pane, at } = street(true);
  at(() => onApproach(kit, front, { rooms: true }));
  expect(pane).toHaveBeenCalledOnce();
  expect(new THREE.Vector3().setFromMatrixPosition(pane.mock.calls[0][0]).toArray()).toEqual([0, 0, 34]);
});

it.each([
  ['onAPhone', false, 34],
  ['outOfReach', true, 60],
] as const)('onApproach_%s_isOnlyWhatIsSeenFromAfar', (_, fine, away) => {
  const { kit, pane, at } = street(fine, away);
  at(() => onApproach(kit, front, { rooms: true }));
  expect(kit.stalls).toEqual([]);
  expect(pane).not.toHaveBeenCalled();
  expect(sizes(kit.layers)).toEqual({ pane: 6 });
});

it('inParts_ofABusyStall_addUpToTheWholeAndTakeTheSketchAwayLast', () => {
  const [whole, split] = [street(true), street(true)];
  whole.at(() => onApproach(whole.kit, front));
  split.at(() => onApproach(split.kit, front, { parts: 3 }));
  const built = split.kit.stalls.map(({ build }) => sizes(build()));
  const total = (layer: Layer) => built.reduce((sum, part) => sum + (part[layer] ?? 0), 0);
  const [{ build }] = whole.kit.stalls;
  expect({ ware: total('ware'), trim: total('trim') }).toEqual(sizes(build()));
  expect(Math.max(...built.map(({ ware }) => ware))).toBeLessThan(total('ware') / 2);
  expect(split.kit.stalls.map(({ sketch }) => sketch.size)).toEqual([0, 0, 1]);
});

it('inParts_insideAStallThatIsAPartItself_isDrawnOnce', () => {
  const [plain, nested] = [street(true), street(true)];
  const jars = (kit: StreetKit) => front(kit, true);
  plain.at(() => inParts(plain.kit, 2, jars));
  nested.at(() => inParts(nested.kit, 2, (own) => inParts(own, 3, jars)));
  const all = ({ kit }: typeof plain) => kit.stalls.reduce((sum, { build }) => sum + (sizes(build()).ware ?? 0), 0);
  expect(all(nested)).toBe(all(plain));
});

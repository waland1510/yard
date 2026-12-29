import * as THREE from 'three';
import { PANEL } from './cordon-styles';
import { type Limit, limitPanels, limitSolids, limitsAt, onBothSides, through } from './street-limits';
import { PAVEMENT_Y } from './street-plan';

const CORNERED: Limit = { line: through(8.4, 39.4, 19.5, 39.4, 19.5, 33.3) };

const ends = (panel: THREE.Matrix4) => [0, PANEL].map((x) => new THREE.Vector3(x, 0, 0).applyMatrix4(panel));

it('limitPanels_alongALineWithACorner_leaveNoGap', () => {
  const panels = limitPanels([CORNERED]).map(ends);
  expect(panels[0][0].distanceTo(new THREE.Vector3(8.4, PAVEMENT_Y, 39.4))).toBeLessThan(1e-3);
  expect(panels.at(-1)?.[1].distanceTo(new THREE.Vector3(19.5, PAVEMENT_Y, 33.3))).toBeLessThan(1e-3);
  for (const [i, [from]] of panels.slice(1).entries()) expect(from.distanceTo(panels[i][1])).toBeLessThan(1e-3);
  for (const [from, to] of panels) expect(Math.abs(from.distanceTo(to) - PANEL)).toBeLessThan(PANEL / 4);
});

it('limitPanels_onHigherGround_standOnIt', () => {
  const [[from]] = limitPanels([{ ...CORNERED, ground: (x) => x / 10 }]).map(ends);
  expect(from.y).toBeGreaterThan(0.84);
});

it('limitPanels_whereTheSceneDrawsTheLineItself_drawNothing', () => {
  expect(
    limitPanels([
      { ...CORNERED, of: 'scenery' },
      { ...CORNERED, of: 'hedge' },
    ])
  ).toEqual([]);
});

it.each([undefined, 'hedge', 'scenery'] as const)('limitSolids_of_%s_stopWhoeverWalksUpToTheLine', (of) => {
  const solids = limitSolids([{ ...CORNERED, of }], 0.12);
  const eye = new THREE.Raycaster();
  for (const [x, z, towards] of [
    [9, 36, [0, 0, 1]],
    [19.2, 37, [0, 0, 1]],
    [17, 34, [1, 0, 0]],
  ] as const)
    for (const y of [0.2, 1, 2.6]) {
      eye.set(new THREE.Vector3(x, y, z), new THREE.Vector3(...towards));
      expect(eye.intersectObjects(solids).length).toBeGreaterThan(0);
    }
});

it('limitsAt_aTierAndItsRoads_leavesOutWhatIsClosedThere', () => {
  const [always, fine, south]: Limit[] = [CORNERED, { ...CORNERED, only: 'high' }, { ...CORNERED, road: 'south' }];
  const all = [always, fine, south];
  expect(limitsAt(all, 'low', ['north'])).toEqual([always]);
  expect(limitsAt(all, 'high', ['north', 'south'])).toEqual(all);
});

it('onBothSides_aLine_isThereTwice', () => {
  const [here, there] = onBothSides('x', { line: through(1, 2, 3, 4), only: 'low' });
  expect(here.line).toEqual([
    [1, 2],
    [3, 4],
  ]);
  expect(there).toEqual({
    line: [
      [-1, 2],
      [-3, 4],
    ],
    only: 'low',
  });
});

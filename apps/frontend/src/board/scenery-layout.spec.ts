import { LANDMARK_NAMES } from '../core/map-data';
import { ALL_EDGES, ALL_NODE_IDS } from '../game/london-coords';
import { at } from './geometry';
import { ARTWORK, terrace } from './landmark-art';
import { makePen } from './pen';
import { type Box, BRIDGES, boxOf, bridgeOn, fillTown, placeLandmarks, riverAway, SHEET } from './scenery-layout';

const NAMED = Object.keys(LANDMARK_NAMES).map(Number);
const UNDRAWN = 155;
const apart = (a: Box, b: Box) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
const awayFrom = (box: Box, node: number) => {
  const { x, y } = at(node);
  return Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
};

describe('scenery layout', () => {
  it('placeLandmarks_everyNamedPlace_getsOneDrawingOnTheSheet', () => {
    const placed = placeLandmarks(NAMED);
    expect(placed.map(({ node }) => node).sort((a, b) => a - b)).toEqual([...NAMED].sort((a, b) => a - b));
    for (const { node, draw, ...size } of placed) {
      const box = boxOf(size);
      expect(draw).toBe(ARTWORK[node]?.draw ?? terrace);
      expect(box.left).toBeGreaterThanOrEqual(SHEET.left);
      expect(box.right).toBeLessThanOrEqual(SHEET.right);
      expect(box.bottom).toBeLessThanOrEqual(SHEET.bottom);
      expect(awayFrom(box, node)).toBeLessThan(120);
    }
  });

  it('placeLandmarks_placeNobodyHasDrawn_getsATerraceClearOfTheOthers', () => {
    const placed = placeLandmarks([...NAMED, UNDRAWN]);
    const added = placed.find(({ node }) => node === UNDRAWN);
    expect(added?.draw).toBe(terrace);
    if (!added) return;
    const box = boxOf(added);
    expect(awayFrom(box, UNDRAWN)).toBeLessThan(70);
    for (const other of placed) if (other !== added) expect(apart(box, boxOf(other))).toBe(true);
  });

  it('artwork_drawnTwice_comesOutTheSame', () => {
    for (const node of NAMED) {
      const [first, second] = [makePen(node), makePen(node)];
      const draw = ARTWORK[node]?.draw ?? terrace;
      draw(first);
      draw(second);
      expect(first.strokes.length).toBeGreaterThan(2);
      expect(first.strokes).toEqual(second.strokes);
      expect(first.strokes.some(({ d }) => d.includes('NaN'))).toBe(false);
    }
  });

  it('bridges_allOfThem_carryARealRoadOverTheRiver', () => {
    expect(BRIDGES).toHaveLength(5);
    for (const { x, y } of BRIDGES) expect(riverAway(x, y)).toBeLessThan(1);
    expect(bridgeOn(1, 200)).toBeNull();
    const dry = ALL_EDGES.find(({ a, b }) => at(a).y < 300 && at(b).y < 300);
    expect(dry && bridgeOn(dry.a, dry.b)).toBeNull();
  });

  it('fillTown_betweenTheStops_neverStandsUnderANumberOrInTheRiver', () => {
    const taken = placeLandmarks(NAMED).map(boxOf);
    const town = fillTown(taken, []);
    expect(town.length).toBeGreaterThan(80);
    expect(town).toEqual(fillTown(taken, []));
    for (const { x, y, size } of town) {
      const box = { left: x - size / 2, right: x + size / 2, top: y - size, bottom: y };
      expect(Math.min(...ALL_NODE_IDS.map((node) => awayFrom(box, node)))).toBeGreaterThanOrEqual(16);
      expect(taken.every((other) => apart(box, other))).toBe(true);
      expect(riverAway(x, y - size / 2)).toBeGreaterThan(30);
    }
  });
});

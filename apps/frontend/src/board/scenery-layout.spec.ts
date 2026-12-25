import { ALL_EDGES, ALL_NODE_IDS } from '../game/london-coords';
import { cityDrawn } from './drawn-cities';
import { at } from './geometry';
import { ARTWORK, terrace } from './landmark-art';
import { makePen } from './pen';
import { type Box, BRIDGES, boxOf, bridgeOn, fillTown, placeLandmarks, riverAway, SHEET } from './scenery-layout';

const LONDON = cityDrawn('classic');
const TORONTO = cityDrawn('toronto');
const NAMED = Object.keys(LONDON.names).map(Number);
const UNDRAWN = 155;
const apart = (a: Box, b: Box) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
const awayFrom = (box: Box, node: number) => {
  const { x, y } = at(node);
  return Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
};

describe.each([
  ['London', LONDON],
  ['Toronto', TORONTO],
])('%s on the sheet', (_, city) => {
  const { names, artwork, scenes } = city;
  const named = Object.keys(names).map(Number);

  it('placeLandmarks_everyNamedPlace_getsOneDrawingOnTheSheet', () => {
    const placed = placeLandmarks(named, city);
    expect(placed.map(({ node }) => node).sort((a, b) => a - b)).toEqual([...NAMED].sort((a, b) => a - b));
    for (const { node, draw, ...size } of placed) {
      const box = boxOf(size);
      expect(draw).toBe(artwork[node]?.draw ?? terrace);
      expect(box.left).toBeGreaterThanOrEqual(SHEET.left);
      expect(box.right).toBeLessThanOrEqual(SHEET.right);
      expect(box.bottom).toBeLessThanOrEqual(SHEET.bottom);
      expect(awayFrom(box, node)).toBeLessThan(120);
    }
  });

  it('placeLandmarks_placeNobodyHasDrawn_getsATerraceClearOfTheOthers', () => {
    const placed = placeLandmarks([...named, UNDRAWN], city);
    const added = placed.find(({ node }) => node === UNDRAWN);
    expect(added?.draw).toBe(terrace);
    if (!added) return;
    const box = boxOf(added);
    expect(awayFrom(box, UNDRAWN)).toBeLessThan(70);
    for (const other of placed) if (other !== added) expect(apart(box, boxOf(other))).toBe(true);
  });

  it('artwork_drawnTwice_comesOutTheSame', () => {
    const drawings = [
      ...named.map((node) => ({ draw: artwork[node]?.draw ?? terrace, seed: node, fewest: 3 })),
      ...scenes.map(({ draw }, i) => ({ draw, seed: i, fewest: 2 })),
    ];
    for (const { draw, seed, fewest } of drawings) {
      const [first, second] = [makePen(seed), makePen(seed)];
      draw(first);
      draw(second);
      expect(first.strokes.length).toBeGreaterThanOrEqual(fewest);
      expect(first.strokes).toEqual(second.strokes);
      expect(first.strokes.some(({ d }) => d.includes('NaN') || d.includes('undefined'))).toBe(false);
      const signs = first.words.map(({ text }) => text);
      expect(new Set(signs).size).toBe(signs.length);
    }
  });

  it('fillTown_betweenTheStops_neverStandsUnderANumberOrInTheRiver', () => {
    const taken = [...placeLandmarks(named, city), ...scenes].map(boxOf);
    const town = fillTown(taken, [], names);
    expect(town.length).toBeGreaterThan(80);
    expect(town).toEqual(fillTown(taken, [], names));
    for (const { x, y, size } of town) {
      const box = { left: x - size / 2, right: x + size / 2, top: y - size, bottom: y };
      expect(Math.min(...ALL_NODE_IDS.map((node) => awayFrom(box, node)))).toBeGreaterThanOrEqual(16);
      expect(taken.every((other) => apart(box, other))).toBe(true);
      expect(riverAway(x, y - size / 2)).toBeGreaterThan(30);
    }
  });
});

describe('scenery layout', () => {
  it('torontoArtwork_everyLandmark_isDrawnWithinTheRoomLondonLeftIt', () => {
    for (const node of NAMED) {
      const [there, here] = [TORONTO.artwork[node], ARTWORK[node]];
      expect(there.foot).toEqual(here.foot);
      expect(there.width).toBeLessThanOrEqual(here.width);
      expect(there.height).toBeLessThanOrEqual(here.height);
    }
  });

  it('bridges_allOfThem_carryARealRoadOverTheRiver', () => {
    expect(BRIDGES).toHaveLength(5);
    for (const { x, y } of BRIDGES) expect(riverAway(x, y)).toBeLessThan(1);
    expect(bridgeOn(1, 200)).toBeNull();
    const dry = ALL_EDGES.find(({ a, b }) => at(a).y < 300 && at(b).y < 300);
    expect(dry && bridgeOn(dry.a, dry.b)).toBeNull();
  });
});

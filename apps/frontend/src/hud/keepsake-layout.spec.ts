import { fitInCircle, placeLabels } from './keepsake-layout';

const CENTRE = { x: 400, y: 505 };

describe('fitInCircle', () => {
  it.each([
    ['acrossTheBoard', [1, 7, 189, 200]],
    ['alongOneStreet', [84, 85, 86]],
    ['atASingleStop', [13]],
  ])('fitInCircle_aRoute %s_staysInsideTheCircle', (_, route) => {
    const { spot, scale } = fitInCircle(route, CENTRE, 262);
    for (const node of route) {
      expect(Math.hypot(spot(node).x - CENTRE.x, spot(node).y - CENTRE.y)).toBeLessThanOrEqual(262.001);
    }
    expect(scale).toBeGreaterThan(0);
    expect(scale).toBeLessThanOrEqual(2.4);
  });
});

describe('placeLabels', () => {
  it('placeLabels_aloneInTheSky_goesUnderItsStar', () => {
    const star = { x: 100, y: 100 };
    expect(placeLabels([{ ...star, text: 'round 3' }], [star])).toEqual([{ x: 0, y: 38 }]);
  });

  it('placeLabels_withStarsSideBySide_neverPrintsOneLabelOverAnother', () => {
    const stars = [
      { x: 100, y: 100, text: 'round 13' },
      { x: 100, y: 122, text: 'round 24 · Gone' },
      { x: 124, y: 100, text: 'round 18' },
    ];
    const boxes = placeLabels(stars, stars).map(({ x, y }, i) => {
      const half = stars[i].text.length * 3.8;
      return { left: stars[i].x + x - half, right: stars[i].x + x + half, line: stars[i].y + y };
    });
    boxes.forEach((a, i) => {
      for (const b of boxes.slice(i + 1)) {
        expect(a.right <= b.left || b.right <= a.left || Math.abs(a.line - b.line) >= 18).toBe(true);
      }
    });
  });
});

import { type LabelBox, layOutLabels } from './label-layout';

const ROOM = { left: 10, right: 390, top: 100, bottom: 700 };
const label = (x: number, y: number, width = 140): LabelBox => ({ x, y, width, height: 40 });
const apart = (a: LabelBox, b: LabelBox) =>
  Math.abs(a.x - b.x) >= (a.width + b.width) / 2 || a.y - a.height >= b.y || b.y - b.height >= a.y;

describe('layOutLabels', () => {
  it('layOutLabels_beyondTheEdges_bringsLabelsInside', () => {
    const labels = [label(5, 20), label(388, 900)];
    layOutLabels(labels, ROOM);
    expect(labels.map(({ x, y }) => [x, y])).toEqual([
      [80, 140],
      [320, 700],
    ]);
  });

  it('layOutLabels_onTopOfEachOther_stacksThem', () => {
    const labels = [label(200, 400), label(210, 390), label(190, 405)];
    layOutLabels(labels, ROOM);
    expect(labels[2].y).toBe(405);
    expect(apart(labels[0], labels[1]) && apart(labels[1], labels[2]) && apart(labels[0], labels[2])).toBe(true);
  });

  it('layOutLabels_withNoHeightToStack_goesBeside', () => {
    const labels = [label(150, 150), label(160, 145)];
    const placed = layOutLabels(labels, { ...ROOM, bottom: 150 });
    expect(placed.size).toBe(2);
    expect(apart(labels[0], labels[1])).toBe(true);
  });

  it('layOutLabels_withNoPlaceLeft_keepsTheOneInFocus', () => {
    const labels = [label(200, 150, 300), { ...label(200, 140, 300), first: true }];
    const placed = layOutLabels(labels, { ...ROOM, bottom: 150 });
    expect([...placed]).toEqual([labels[1]]);
  });

  it('layOutLabels_aSpareOneInTheWay_isLeftOutAndMovesNobody', () => {
    const near = [label(200, 400), label(210, 390)];
    const far = [label(205, 410), label(200, 200)].map((each) => ({ ...each, spare: true }));
    const alone = near.map((each) => ({ ...each }));
    layOutLabels(alone, ROOM);
    const placed = layOutLabels([...far, ...near], ROOM);
    expect(near).toEqual(alone);
    expect(far.map((each) => placed.has(each))).toEqual([false, true]);
    expect(far[1]).toMatchObject(label(200, 200));
  });

  it('layOutLabels_aSpareOneInFocus_isShownAllTheSame', () => {
    const aimed = { ...label(205, 410), spare: true, first: true };
    expect(layOutLabels([label(200, 400), aimed], ROOM).size).toBe(2);
  });

  it('layOutLabels_whereSomethingElseIs_goesAboveOrBeside', () => {
    const buttons = { x: 360, y: 700, width: 60, height: 180 };
    const labels = [label(330, 640), label(200, 640)];
    expect(layOutLabels(labels, ROOM, [buttons]).size).toBe(2);
    expect(labels.every((each) => apart(each, buttons))).toBe(true);
    expect(labels[1]).toEqual(label(200, 640));
  });

  it('layOutLabels_withRoomToSpare_leavesThemAlone', () => {
    const labels = [label(90, 300), label(300, 300)];
    layOutLabels(labels, ROOM);
    expect(labels).toEqual([label(90, 300), label(300, 300)]);
  });
});

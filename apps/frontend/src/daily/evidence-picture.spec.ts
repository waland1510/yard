import { at } from '../board/geometry';
import { type DailyCase, dailyCase, possibleHideouts } from '../core/daily-case';
import { evidenceCopy } from '../core/daily-share';
import { ALL_NODE_IDS } from '../game/london-coords';
import { paintEvidence, QUESTION_LAMPS } from './evidence-picture';

function strokesOf(file: DailyCase, misses: number): string[] {
  const strokes: string[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    set: (_, name, value) => {
      strokes.push(`${String(name)}=${value}`);
      return true;
    },
    get:
      (_, name) =>
      (...args: unknown[]) => {
        strokes.push(`${String(name)}(${args})`);
        if (name === 'measureText') return { width: 200 };
        return { addColorStop: (...stop: unknown[]) => strokes.push(`stop(${stop})`) };
      },
  });
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  const wrong = [...possibleHideouts(file, [])].filter((node) => node !== file.hideout).slice(0, misses);
  const raids = misses < 3 ? [...wrong, file.hideout] : wrong;
  paintEvidence(canvas, evidenceCopy(file, raids, 3, 'https://yard.test/daily'));
  return strokes;
}

describe('paintEvidence', () => {
  beforeEach(() =>
    vi.stubGlobal(
      'Path2D',
      class {
        constructor(readonly path: string) {}
        toString() {
          return this.path;
        }
      }
    )
  );
  afterEach(() => vi.unstubAllGlobals());

  it.each([0, 1, 2, 3])('paintEvidence_sameDayWithADifferentCaseAfter%iMisses_isTheSamePicture', (misses) => {
    const file = dailyCase(9);
    const other = { ...dailyCase(412), number: 9 };
    expect(other.hideout).not.toBe(file.hideout);
    const strokes = strokesOf(file, misses);
    expect(strokes.length).toBeGreaterThan(1000);
    expect(strokesOf(other, misses)).toEqual(strokes);
  });

  it('paintEvidence_lamps_standOnNoStop', () => {
    for (const [x, y] of QUESTION_LAMPS) {
      for (const node of ALL_NODE_IDS) expect(Math.hypot(at(node).x - x, at(node).y - y)).toBeGreaterThan(4);
    }
  });
});

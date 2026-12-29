import * as THREE from 'three';
import type { Ctx } from '../street-atlas';
import { libraryPrints, pictures, SIZES } from './room-library-prints';

const LETTER_WIDTHS: readonly (readonly [RegExp, number])[] = [
  [/[\s.,:;'’!()|fijlrt]/, 0.34],
  [/[MW&mw]/, 0.9],
  [/[A-Z0-9?]/, 0.7],
];
const lengthOf = (words: string) =>
  [...words].reduce((sum, letter) => sum + (LETTER_WIDTHS.find(([kind]) => kind.test(letter))?.[1] ?? 0.55), 0);

interface Written {
  words: string;
  share: number;
  corners: THREE.Vector3[];
}

function notebook() {
  const written: Written[] = [];
  const kept: THREE.Matrix4[] = [];
  const by = new THREE.Matrix4();
  let place = new THREE.Matrix4();
  let size = 10;
  const wash = () => ({ addColorStop: () => undefined });
  const tools: Record<string, unknown> = {
    save: () => kept.push(place.clone()),
    restore: () => {
      place = kept.pop() ?? place;
    },
    translate: (x: number, y: number) => place.multiply(by.makeTranslation(x, y, 0)),
    scale: (x: number, y: number) => place.multiply(by.makeScale(x, y, 1)),
    rotate: (turn: number) => place.multiply(by.makeRotationZ(turn)),
    measureText: (words: string) => ({ width: lengthOf(words) * size }),
    createLinearGradient: wash,
    createRadialGradient: wash,
    fillText(words: string, x: number, y: number, room = Number.POSITIVE_INFINITY) {
      const own = lengthOf(words) * size;
      const wide = Math.min(own, room);
      const corners = [-1, 1].flatMap((side) =>
        [-1, 1].map((up) => new THREE.Vector3(x + (side * wide) / 2, y + up * size * 0.36, 0).applyMatrix4(place))
      );
      written.push({ words, share: wide / own, corners });
    },
  };
  const ctx: unknown = new Proxy(tools, {
    get: (_, name) => tools[String(name)] ?? (() => undefined),
    set: (_, name, value) => {
      if (name === 'font') size = Number(/([\d.]+)px/.exec(String(value))?.[1] ?? size);
      return true;
    },
  });
  return { ctx: ctx as Ctx, written };
}

const LETTERED = Object.entries(pictures).flatMap(([name, { wide, tall, draw }]) => {
  const { ctx, written } = notebook();
  draw(ctx);
  return written.length > 0 ? [{ name, wide, tall, written }] : [];
});

describe('libraryPrints', () => {
  it('pictures_withWords_areTheSignsTheSpinesAndTheStairs', () => {
    const names = LETTERED.map(({ name }) => name);
    for (const name of ['name', 'rules', 'route', 'found', 'tea', 'map', 'spinesA', 'spinesB', 'riserOne', 'snailName'])
      expect(names).toContain(name);
  });

  it.each(LETTERED.map((print) => [print.name, print] as const))(
    'pictures_%s_hasRoomForItsWords',
    (_, { wide, tall, written }) => {
      for (const { words, share, corners } of written) {
        expect(share, `"${words}" is squeezed`).toBeGreaterThan(0.79);
        for (const { x, y } of corners) {
          expect(Math.abs(x), `"${words}" runs over the side`).toBeLessThan(wide / 2);
          expect(y, `"${words}" runs over the foot`).toBeGreaterThan(0);
          expect(y, `"${words}" runs over the top`).toBeLessThan(tall);
        }
      }
    }
  );

  it('printSheet_ofEveryPicture_liesOnOneSheet', () => {
    for (const name of Object.keys(pictures) as (keyof typeof pictures)[]) {
      const { uv, position } = libraryPrints.printSheet(name).attributes;
      expect(position.getX(1) - position.getX(0)).toBeCloseTo(SIZES[name][0], 5);
      for (let i = 0; i < uv.count; i++)
        for (const share of [uv.getX(i), uv.getY(i)]) {
          expect(share).toBeGreaterThanOrEqual(0);
          expect(share).toBeLessThanOrEqual(1);
        }
    }
  });
});

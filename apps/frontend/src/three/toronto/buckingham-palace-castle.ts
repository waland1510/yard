import { CONE, DRUM } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import type { StreetAtlas } from '../street-atlas';
import { type StreetKit, tinted } from '../street-kit';
import { castleWall } from './buckingham-palace-art';
import { castlePorch } from './castle-porch';

const STONE = 0xcbb692;
const TILE = 0xa8432f;
const SIDES = [-1, 1] as const;

export function castleCells(atlas: StreetAtlas) {
  return {
    square: atlas.cell(
      'square',
      160,
      496,
      castleWall(10, 31, [
        [5, 2, 2.2, 5],
        [3, 10, 1.3, 4],
        [7, 10, 1.3, 4],
        [5, 17, 2.4, 4.6],
        [2.6, 25, 0.8, 3, 'dark'],
        [5, 25, 1.2, 3.4],
        [7.4, 25, 0.8, 3, 'dark'],
      ])
    ),
    drum: atlas.cell(
      'drum',
      512,
      416,
      castleWall(
        39,
        26,
        Array.from({ length: 24 }, (_, i) => {
          const [ring, row] = [i % 8, Math.floor(i / 8)];
          return [
            2.4 + ring * 4.875 + (row % 2) * 1.2,
            3 + row * 7.6,
            1.2,
            4,
            (i * 5) % 7 < 3 ? 'dark' : undefined,
          ] as const;
        })
      )
    ),
    porch: atlas.cell(
      'porch',
      128,
      320,
      castleWall(8, 20, [
        [4, 8.4, 4.4, 5.6],
        [2.4, 15.6, 1, 2.6],
        [5.6, 15.6, 1, 2.6],
      ])
    ),
    hall: atlas.cell(
      'hall',
      384,
      272,
      castleWall(
        24,
        17,
        [2.2, 5.4, 18.6, 21.8].flatMap((x, i) => [
          [x, 1.6, 1.7, 3.8] as const,
          [x, 7, 1.9, 4.4, i === 2 ? 'dark' : undefined] as const,
          [x, 13, 1.1, 2.4, i % 3 ? undefined : 'dark'] as const,
        ])
      )
    ),
    wing: atlas.cell(
      'wing',
      336,
      200,
      castleWall(
        21,
        12.5,
        [2.4, 6.4, 10.5, 14.6, 18.6].flatMap((x, i) => [
          [x, 1.6, 1.8, 3.6, i % 2 ? 'dark' : undefined] as const,
          [x, 7, 1.6, 3.6, i === 3 ? 'dark' : undefined] as const,
        ])
      )
    ),
  };
}

type Cells = ReturnType<typeof castleCells>;

function battlements(kit: StreetKit, from: number, to: number, y: number, z: number, size = 1) {
  const count = Math.round((to - from) / (2.1 * size));
  const step = (to - from) / count;
  kit.box('solid', tinted(STONE, 1.05), [(from + to) / 2, y - 0.5 * size, z + 0.1], [to - from + 0.5, 0.6 * size, 1]);
  for (let i = 0; i < count; i++)
    kit.box('solid', tinted(STONE, i % 2 ? 0.92 : 1), [from + (i + 0.5) * step, y, z], [step * 0.58, 1.25 * size, 0.8]);
}

function roundTower(
  kit: StreetKit,
  wall: UvRect,
  [x, z]: readonly [number, number],
  r: number,
  tall: number,
  roof: number
) {
  kit.shape(DRUM, 'pane', 0xffffff, [x, 0, z], [r, tall, r], [0, 0, 0], wall);
  kit.shape(CONE, 'solid', tinted(STONE, 0.7), [x, tall, z], [r * 1.16, -r * 0.5, r * 1.16]);
  kit.shape(DRUM, 'solid', STONE, [x, tall, z], [r * 1.16, r * 0.18, r * 1.16]);
  const teeth = 14;
  for (let i = 0; i < teeth; i++) {
    const turn = ((i + 0.5) / teeth) * Math.PI * 2;
    if (Math.cos(turn) < -0.35) continue;
    kit.slab(
      'solid',
      tinted(STONE, i % 2 ? 0.92 : 1.02),
      [x + Math.sin(turn) * r * 1.1, tall + r * 0.27, z + Math.cos(turn) * r * 1.1],
      [r * 0.28, r * 0.24, r * 0.14],
      [0, turn, 0]
    );
  }
  kit.shape(DRUM, 'solid', tinted(STONE, 0.86), [x, tall, z], [r * 0.84, r * 0.5, r * 0.84]);
  kit.shape(CONE, 'solid', TILE, [x, tall + r * 0.42, z], [r * 1.02, roof, r * 1.02]);
  kit.ball('solid', 0xffcf5a, [x, tall + r * 0.42 + roof, z], [r * 0.07, r * 0.12, r * 0.07]);
}

function squareTower(kit: StreetKit, { square, drum }: Cells, [x, z]: readonly [number, number], tall: number) {
  kit.pane(square, x, 0, z, 10, tall);
  for (const [side, from, run] of [
    [-5, z - 10, 10],
    [5, z, -10],
  ])
    kit.sheet('pane', tinted(0xffffff, 0.72), [x + side, 0, from], [0, 0, run], [0, tall, 0], undefined, square);
  battlements(kit, x - 5, x + 5, tall, z, 1.1);
  for (const side of SIDES) {
    const at = [x + side * 4.9, z] as const;
    kit.shape(CONE, 'solid', tinted(STONE, 0.7), [at[0], tall - 6.5, at[1]], [1.45, -3, 1.45]);
    kit.shape(DRUM, 'pane', 0xffffff, [at[0], tall - 6.5, at[1]], [1.45, 9, 1.45], [0, 0, 0], drum);
    kit.shape(CONE, 'solid', TILE, [at[0], tall + 2.5, at[1]], [1.8, 4.4, 1.8]);
  }
}

/** Towers of every size a man could buy in 1911. */
export function castle(kit: StreetKit, cells: Cells) {
  const { hall, porch, wing, drum } = cells;
  kit.pane(hall, 0, 0, -42, 24, 17);
  battlements(kit, -12, 12, 17, -42);
  castlePorch(kit, porch);
  battlements(kit, -4, 4, 20, -39.5);
  for (const side of SIDES) {
    kit.sheet(
      'pane',
      tinted(0xffffff, 0.75),
      side < 0 ? [-4, 0, -42] : [4, 0, -39.4],
      [0, 0, side < 0 ? 2.6 : -2.6],
      [0, 20, 0],
      undefined,
      porch
    );
    roundTower(kit, drum, [side * 4, -39.6], 1.1, 21.5, 4.2);
    kit.pane(wing, side * 35.5, 0, -43, 21, 12.5);
    battlements(kit, side * 35.5 - 10.5, side * 35.5 + 10.5, 12.5, -43);
    roundTower(kit, drum, [side * 45, -43], 3, 15.5, 6);
  }
  for (const [x, z, wide, tall] of [
    [-12.2, -42.5, 1.2, 17],
    [12.7, -42.5, 1.8, 17],
    [24.3, -43.3, 1.8, 12.5],
  ])
    kit.box('solid', tinted(STONE, 0.9), [x, 0, z], [wide, tall, 0.9]);
  roundTower(kit, drum, [-18.6, -43], 6.2, 24.5, 10);
  squareTower(kit, cells, [18.5, -40.5], 29);
  kit.post('solid', 0xe6e2d8, [0, 17, -42], 0.09, 3);
}

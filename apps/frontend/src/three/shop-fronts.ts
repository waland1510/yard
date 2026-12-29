import { beam, ledge, part, within } from './front-shapes';
import type { Carve } from './house-plan';
import { JOINERY_REACH } from './house-windows';
import type { UvRect } from './mesh-batch';
import { onApproach } from './near-front';
import { openSign } from './open-sign';
import type { Outlook } from './room-outlook';
import { display } from './shop-goods';
import type { StreetAtlas } from './street-atlas';
import { lit, type Shade, type StreetKit, shade, tinted } from './street-kit';
import { type Shop, shopfront } from './street-shops';

interface Premises {
  shop: Shop;
  picture: UvRect;
  fascia: UvRect;
  /** The door stands on the left. */
  mirrored: boolean;
  night: boolean;
}

export function premises(
  atlas: StreetAtlas,
  name: string,
  shop: Shop,
  {
    night,
    mirrored,
    size: [w, h] = [660, 330],
  }: { night: boolean; mirrored: boolean; size?: readonly [number, number] }
): Premises {
  const picture = atlas.cell(name, w, h, shopfront(shop, night, mirrored));
  return { shop, picture, fascia: part(picture, 0.03, 0.82, 0.97, 0.985), mirrored, night };
}

const PILASTER = 0.26;
const DOOR_BAY = 1.24;
const RISER = 0.5;
const GLASS = -0.03;
const DISPLAY = 0.66;
const LOBBY = 0.85;
const LEAF = 2.08;
const [BRASS, STONE] = [0x9a7836, 0x9b958a];

interface Frontage {
  width: number;
  height: number;
}

const darker = (paint: Shade, by: number) => tinted(0xffffff, by).multiply(shade(paint));

function pilaster(kit: StreetKit, paint: Shade, x: number, top: number, fascia: number) {
  kit.box('trim', paint, [x, 0, 0], [PILASTER, top, 0.15]);
  kit.box('trim', darker(paint, 0.86), [x, 0, 0.02], [PILASTER + 0.05, 0.34, 0.17]);
  const [l, r] = [x - PILASTER / 2 + 0.045, x + PILASTER / 2 - 0.045];
  for (const edge of [
    [l, 0.46, l + 0.025, top - 0.16],
    [r - 0.025, 0.46, r, top - 0.16],
    [l, 0.46, r, 0.485],
    [l, top - 0.185, r, top - 0.16],
  ] as const)
    beam(kit, 'trim', paint, edge, 0.075, 0.02);
  kit.box('trim', darker(paint, 1.12), [x, top - 0.09, 0.02], [PILASTER + 0.07, 0.09, 0.19]);
  kit.box('trim', paint, [x, top, 0.05], [PILASTER - 0.03, fascia + 0.02, 0.24]);
  kit.box('trim', darker(paint, 0.9), [x, top + 0.05, 0.13], [PILASTER - 0.11, fascia - 0.16, 0.14]);
}

function inside({ shop: { goods }, night }: Premises, room: Outlook['room']): Outlook {
  const guest = goods === 'pub' ? 'drinkers' : goods === 'cafe' ? 'coffee' : undefined;
  return { kind: 'shop', room, panes: [1, 1], light: night ? 1 : 0.7, drapes: 0, guest, stock: goods };
}

function lobby(kit: StreetKit, paint: Shade, x: number, top: number, premise: Premises) {
  const { shop, night } = premise;
  const half = DOOR_BAY / 2;
  const side = darker(paint, 0.74);
  kit.sheet('trim', side, [x - half, 0, 0], [0, 0, -LOBBY], [0, top, 0]);
  kit.sheet('trim', side, [x + half, 0, -LOBBY], [0, 0, LOBBY], [0, top, 0]);
  kit.sheet('trim', darker(0xe8e2d4, 0.72), [x - half, top, -LOBBY], [DOOR_BAY, 0, 0], [0, 0, LOBBY]);
  for (let i = 0; i < 6; i++)
    for (let k = 0; k < 4; k++) {
      const [w, d] = [DOOR_BAY / 6, LOBBY / 4];
      const tile = (i + k) % 2 ? 0x2b2a2c : 0xb9b3a4;
      kit.sheet('trim', tile, [x - half + i * w, 0.1, -k * d], [w, 0, 0], [0, 0, -d]);
    }
  kit.sheet('trim', STONE, [x - half, 0, 0.001], [DOOR_BAY, 0, 0], [0, 0.1, 0]);
  kit.at(x, 0.1, -LOBBY, 0, () => {
    const wide = DOOR_BAY / 2 - 0.1;
    for (const at of [-1, 1])
      beam(kit, 'trim', paint, [at * (half - 0.05) - 0.05, 0, at * (half - 0.05) + 0.05, top - 0.1], 0, 0.09);
    beam(kit, 'trim', paint, [-half, LEAF, half, LEAF + 0.08], 0, 0.1);
    const frame = (edge: readonly [number, number, number, number]) => beam(kit, 'trim', paint, edge, 0.01, 0.045);
    frame([-wide, 0, -wide + 0.1, LEAF]);
    frame([wide - 0.1, 0, wide, LEAF]);
    frame([-wide, 0, wide, 0.2]);
    frame([-wide, 0.82, wide, 0.95]);
    frame([-wide, LEAF - 0.11, wide, LEAF]);
    kit.sheet('trim', darker(paint, 0.82), [-wide, 0.1, 0.02], [wide * 2, 0, 0], [0, 0.8, 0]);
    const luck = kit.extra();
    const pane = (sill: number, size: readonly [number, number]) =>
      kit.room(inside(premise, [DOOR_BAY + 0.8, top, 5, sill]), [0, sill, 0.02], size, luck);
    pane(0.95, [wide * 2 - 0.1, LEAF - 1]);
    if (top - LEAF > 0.35) pane(LEAF + 0.08, [half * 2 - 0.2, top - LEAF - 0.18]);
    kit.rod('iron', BRASS, [wide - 0.05, 0.95, 0.1], [wide - 0.05, 1.3, 0.1], 0.014);
    kit.slab('iron', BRASS, [0, 0.885, 0.06], [0.24, 0.05, 0.01]);
    if (shop.goods !== 'pub') openSign(kit);
  });
  kit.bud('glow', lit(0xffd9a0, night ? 1.7 : 0.9), [x, top - 0.04, -LOBBY / 2], 0.05, 0);
}

function showcase(kit: StreetKit, paint: Shade, [l, r]: readonly [number, number], top: number, premise: Premises) {
  const { shop, night } = premise;
  const [width, x] = [r - l, (l + r) / 2];
  const sill = RISER + 0.06;
  kit.sheet('trim', darker(paint, 0.88), [l, 0, 0.01], [width, 0, 0], [0, RISER, 0], paint);
  const panels = Math.max(2, Math.round(width / 1.1));
  for (let i = 0; i < panels; i++) {
    const [from, to] = [l + (width * i) / panels + 0.07, l + (width * (i + 1)) / panels - 0.07];
    for (const edge of [
      [from, 0.14, from + 0.03, RISER - 0.07],
      [to - 0.03, 0.14, to, RISER - 0.07],
      [from, 0.14, to, 0.17],
      [from, RISER - 0.1, to, RISER - 0.07],
    ] as const)
      beam(kit, 'trim', paint, edge, 0.01, 0.022);
  }
  ledge(kit, darker(paint, 0.7), [x, 0, 0], [width, 0.09, 0.04]);
  ledge(kit, darker(paint, 1.1), [x, RISER, -0.02], [width, 0.06, 0.13]);

  const head = top - 0.07;
  const transom = head > 2.45 ? 2.12 : head;
  beam(kit, 'trim', paint, [l, head, r, top], GLASS, 0.08);
  for (const at of [l, r - 0.05]) beam(kit, 'trim', paint, [at, sill, at + 0.05, head], GLASS, 0.07);
  const panes = Math.max(2, Math.round(width / 1.35));
  for (let i = 1; i < panes; i++) {
    const at = l + (width * i) / panes;
    beam(kit, 'trim', paint, [at - 0.02, sill, at + 0.02, head], GLASS, 0.055);
  }
  if (transom < head) {
    beam(kit, 'trim', paint, [l, transom - 0.03, r, transom + 0.03], GLASS, 0.065);
    const small = panes * 3;
    for (let i = 1; i < small; i++) {
      const at = l + (width * i) / small;
      if (i % 3) beam(kit, 'trim', paint, [at - 0.011, transom, at + 0.011, head], GLASS, 0.03);
    }
  }
  kit.sheet('glass', 0xffffff, [l, sill, GLASS + 0.012], [width, 0, 0], [0, head - sill, 0]);

  const back = GLASS - DISPLAY;
  const lining = 0x8b7a62;
  kit.sheet('ware', lining, [l, sill, GLASS], [width, 0, 0], [0, 0, -DISPLAY]);
  kit.sheet('ware', darker(lining, 0.8), [l, sill, GLASS], [0, 0, -DISPLAY], [0, head - sill, 0]);
  kit.sheet('ware', darker(lining, 0.8), [r, sill, back], [0, 0, DISPLAY], [0, head - sill, 0]);
  kit.sheet('ware', 0xb9b1a0, [l, head, back], [width, 0, 0], [0, 0, DISPLAY]);
  kit.room(inside(premise, [width, top + 0.3, 5.5, sill]), [x, sill, back], [width, head - sill]);
  kit.at(x, sill, back, 0, () =>
    display(kit, shop.goods, { width: width - 0.1, height: head - sill, depth: DISPLAY - 0.04 })
  );
  for (let i = 0; i < panes; i++) {
    const at = l + (width * (i + 0.5)) / panes;
    kit.rod('ware', 0x24211f, [at, head, GLASS - 0.12], [at, head - 0.07, GLASS - 0.14], 0.035);
    kit.bud('glow', lit(0xffdca8, night ? 2.1 : 1.1), [at, head - 0.09, GLASS - 0.145], 0.032, 0);
  }
}

const painted = (kit: StreetKit, { picture }: Premises, { width, height }: Frontage) =>
  kit.pane(picture, 0, 0.02, 0.05, width, height);

function built(kit: StreetKit, premise: Premises, { width, height }: Frontage) {
  const { shop, fascia, mirrored } = premise;
  const paint = shade(Number.parseInt(shop.paint.slice(1), 16));
  const board = height * 0.175;
  const top = height - board - 0.1;
  const half = width / 2;
  for (const side of [-1, 1]) pilaster(kit, paint, side * (half - PILASTER / 2), top, board);
  const door = (mirrored ? -1 : 1) * (half - PILASTER - DOOR_BAY / 2);
  const [l, r] = mirrored
    ? [door + DOOR_BAY / 2 + 0.05, half - PILASTER]
    : [PILASTER - half, door - DOOR_BAY / 2 - 0.05];
  kit.box('trim', paint, [mirrored ? l - 0.025 : r + 0.025, 0, -0.01], [0.05, top, 0.09]);
  showcase(kit, paint, [l, r], top, premise);
  lobby(kit, paint, door, top, premise);

  const wide = width - PILASTER * 2 + 0.06;
  kit.box('trim', darker(paint, 0.92), [0, top, 0], [wide, board, 0.14]);
  ledge(kit, darker(paint, 1.1), [0, top - 0.04, 0.03], [wide, 0.06, 0.09]);
  kit.pane(fascia, 0, top + 0.035, 0.078, wide - 0.06, board - 0.05);
  ledge(kit, paint, [0, height - 0.12, 0], [width + 0.02, 0.05, 0.2]);
  ledge(kit, darker(paint, 1.08), [0, height - 0.07, 0], [width + 0.1, 0.09, 0.32]);
}

export function shopFloor(kit: StreetKit, premise: Premises, size: Frontage, carve?: Carve): void {
  if (!carve) {
    painted(kit, premise, size);
    return;
  }
  carve([{ x: 0, y: 0, w: size.width, h: size.height }]);
  if (within(kit, JOINERY_REACH)) built(kit, premise, size);
  else onApproach(kit, (own, close) => (close ? built : painted)(own, premise, size), { parts: 3, rooms: true });
}

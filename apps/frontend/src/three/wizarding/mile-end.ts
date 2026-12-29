import * as THREE from 'three';
import { candles } from '../enchantments';
import { steamPlumes } from '../marylebone-art';
import { BOOKSHOP, berths, bubbles, flyingBooks, libraryBoat, POTIONS, potionBoat } from '../stagecraft/mile-end-boats';
import { birdCage, holder } from '../stagecraft/mile-end-cage';
import { livingPainting } from '../stagecraft/mile-end-paint';
import { crookedRoofs, expressTrain, gildedFrame, wharfBoards } from '../stagecraft/mile-end-wharf';
import { lit } from '../street-kit';
import type { Restyle } from '../world-set';
import { CAT } from './mile-end-cat';
import { DRAGON } from './mile-end-dragon';
import { phoenix } from './mile-end-phoenix';

const hang = (fine: boolean) =>
  fine ? { x: 14.79, y: 4.225, z: -30.54, w: 9.2, h: 5.75 } : { x: 13.24, y: 5.01, z: -30.4, w: 12.37, h: 7.81 };

export const mileEnd: Restyle = {
  without: ['towpath-mural'],
  *add({ kit, rng, atlas, group, london, fine, onTick, keep }) {
    const cage = holder(fine);
    birdCage(kit, cage);
    onTick(phoenix(kit, group, cage, fine, keep));
    const titles = wharfBoards(kit, atlas);
    yield;
    crookedRoofs(kit);
    expressTrain(london, { body: 0x7c1f2a, stripe: 0xc99a45, lamps: lit(0xffa63e, 1.25) });

    const place = hang(fine);
    const canvas = new THREE.PlaneGeometry(place.w, place.h);
    for (const [side, beast, title] of [
      [-1, DRAGON, titles.dragon],
      [1, CAT, titles.cat],
    ] as const) {
      const { material, move } = livingPainting(beast, keep);
      const painting = new THREE.Mesh(canvas, material);
      painting.name = 'living-painting';
      painting.position.set(side * place.x, place.y, place.z);
      group.add(painting);
      onTick(move);
      gildedFrame(kit, { ...place, x: side * place.x }, title);
    }

    const [left, right] = berths(london);
    potionBoat(kit, rng, left, atlas.cell('potions', 240, 100, POTIONS));
    libraryBoat(kit, rng, right, atlas.cell('books', 240, 100, BOOKSHOP));
    onTick(flyingBooks(group, right));
    const row = fine ? 12 : 6;
    candles(
      kit,
      Array.from({ length: row }, (_, i) => {
        const u = i / (row - 1);
        return [
          (i % 2 ? 1 : -1) * (0.9 + 0.7 * Math.sin(i * 2.4)),
          2.5 + 1.5 * Math.sin(i * 1.9) ** 2,
          -14.5 - u * 14,
        ] as const;
      })
    );
    if (!fine) return;
    onTick(bubbles(group, left));
    const { steam, time } = steamPlumes(group);
    steam(-12.7, 25, -37, 7, 11);
    steam(18.4, 19.5, -39, 6, 9);
    onTick((t) => {
      time.value = t;
    });
  },
};

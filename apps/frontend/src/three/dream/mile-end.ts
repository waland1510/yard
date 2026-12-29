import * as THREE from 'three';
import { berths } from '../stagecraft/mile-end-boats';
import { holder } from '../stagecraft/mile-end-cage';
import { expressTrain } from '../stagecraft/mile-end-wharf';
import { lit } from '../street-kit';
import type { Restyle } from '../world-set';
import { cakeBoat, flowerBoat, rubberDucks, script } from './mile-end-boats';
import { carousel, ponies } from './mile-end-carousel';
import { FLAMINGO, LETTERS, popArt } from './mile-end-popart';
import { blushBricks, sunnyCanal } from './mile-end-water';
import { heartSmoke, rockChimneys, roseArch, starFrame, wharfNames } from './mile-end-wharf';

const hang = (fine: boolean) =>
  fine ? { x: 14.79, y: 4.225, z: -30.54, w: 9.2, h: 5.75 } : { x: 13.24, y: 5.01, z: -30.4, w: 12.37, h: 7.81 };

export const mileEnd: Restyle = {
  without: ['towpath-mural', 'low-sun'],
  paint: (colour, { name, pictured }) => {
    if (name) return;
    if (pictured) {
      colour.r *= 1.55;
      colour.g *= 2.5;
      colour.b *= 2.5;
      return;
    }
    const { h, s, l } = colour.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
    if (h > 0.52 && h < 0.6 && s < 0.4 && l > 0.25) colour.setHSL(0.94, 0.7, 0.88, THREE.SRGBColorSpace);
    else if (h > 0.6 && h < 0.8 && s > 0.2 && l < 0.7) colour.setHSL(0.93, 0.6, 0.82, THREE.SRGBColorSpace);
  },
  *add({ kit, rng, atlas, group, london, fine, onTick, keep }) {
    const ride = holder(fine);
    carousel(kit, ride);
    onTick(ponies(group, ride, fine));
    wharfNames(kit, atlas);
    roseArch(kit, rng);
    rockChimneys(kit);
    expressTrain(london, { body: 0xffa6cf, stripe: 0xffffff, lamps: lit(0xfff3da, 1) });

    const place = hang(fine);
    const canvas = new THREE.PlaneGeometry(place.w, place.h);
    yield;
    for (const [side, art] of [
      [-1, FLAMINGO],
      [1, LETTERS],
    ] as const) {
      const { material, turn } = popArt(art, keep);
      const mural = new THREE.Mesh(canvas, material);
      mural.name = 'pop-art';
      mural.position.set(side * place.x, place.y, place.z);
      group.add(mural);
      onTick(turn);
      starFrame(kit, { ...place, x: side * place.x });
    }

    const [left, right] = berths(london);
    cakeBoat(kit, left, atlas.cell('cakes', 250, 104, script('Cakes Afloat', 'EAT ME QUICKLY', '#e0307f')));
    yield;
    flowerBoat(kit, rng, right, atlas.cell('flowers', 250, 104, script('Flower Boat', 'WATERED DAILY', '#1fa89a')));
    if (!fine) {
      blushBricks(london);
      onTick(sunnyCanal(group, london));
    }
    onTick(rubberDucks(group, fine));
    onTick(heartSmoke(group, fine));
  },
};

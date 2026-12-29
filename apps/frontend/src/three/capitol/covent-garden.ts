import * as THREE from 'three';
import { DISC, DRUM } from '../front-shapes';
import { GOLD } from '../panem-fire';
import { BLACK_GLASS, capitolBanner, EMBER, hangBanner } from '../panem-regalia';
import { roseUrn } from '../panem-roses';
import { clearOut, sendHome } from '../stagecraft/camden-market-tools';
import { type StreetKit, tinted } from '../street-kit';
import type { Restyle } from '../world-set';
import { CARD, MODEL_SIZE, SEATS, showCast } from './covent-garden-cast';
import { dressFire } from './covent-garden-fire';
import { burning, enchantedSilk, gown, type Moment, momentAt } from './covent-garden-gown';
import { programme, SIGNS, score, title } from './covent-garden-signs';
import { catwalk, STAGE } from './covent-garden-stage';
import { plumage } from './covent-garden-wings';

const GROUND = 0.066;

/** London's barrows, clock and lamp posts, which stood where the show is now. */
const inTheWay = (x: number, y: number, z: number) => {
  const wide = Math.abs(x);
  if (wide > 3 && wide < 9.6 && z > -13.4 && z < -7.9 && y > 0.09 && y < 5.4) return true;
  return Math.hypot(x, y - 7.66) < 1.32 && z > -20.05 && z < -19.4;
};

function chair(kit: StreetKit, x: number, z: number) {
  kit.at(x, GROUND, z, Math.atan2(-x, STAGE.z - z), () => {
    kit.box('trim', 0x5b3a8c, [0, 0.44, 0], [0.46, 0.07, 0.44]);
    for (const dx of [-0.2, 0.2])
      for (const dz of [-0.19, 0.19]) kit.rod('trim', GOLD, [dx, 0, dz], [dx, dz < 0 ? 1.02 : 0.44, dz], 0.018);
    kit.shape(DISC, 'trim', 0x5b3a8c, [0, 0.88, -0.18], [0.18, 0.21, 1]);
    kit.shape(DISC, 'trim', 0x5b3a8c, [0, 0.88, -0.2], [0.18, 0.21, 1], [0, Math.PI, 0]);
    kit.shape(DRUM, 'trim', GOLD, [0, 0.88, -0.2], [0.2, 0.03, 0.23], [Math.PI / 2, 0, 0]);
  });
}

function bucket(kit: StreetKit, x: number, z: number) {
  kit.at(x, GROUND, z, 0.3, () => {
    for (let i = 0; i < 3; i++)
      kit.shape(DRUM, 'trim', EMBER, [0, i * 0.13, 0], [0.17 + i * 0.022, 0.135, 0.17 + i * 0.022]);
    kit.shape(DRUM, 'trim', GOLD, [0, 0.375, 0], [0.225, 0.025, 0.225]);
    kit.shape(DISC, 'trim', 0x2a5a66, [0, 0.36, 0], [0.21, 0.21, 1], [-Math.PI / 2, 0, 0]);
    for (const side of [-1, 1]) {
      kit.ball('trim', GOLD, [side * 0.1, 0.24, 0.21], [0.1, 0.066, 0.035]);
      kit.slab('trim', GOLD, [side * 0.055, 0.11, 0.21], [0.05, 0.2, 0.012], [0, 0, side * 0.35]);
    }
    kit.ball('trim', tinted(GOLD, 1.2), [0, 0.24, 0.235], [0.035, 0.04, 0.03]);
  });
}

export const coventGarden: Restyle = {
  hour: 'day',
  atlas: [1024, 1024],
  signs: SIGNS,
  *add(stage) {
    const { kit, atlas, london, group, fine, onTick } = stage;
    sendHome(london, (part) => part instanceof THREE.Group && part.getObjectByName('juggling-orb') !== undefined);
    sendHome(london, (part) => part.name.startsWith('life-'));
    yield;
    clearOut(london, inTheWay);
    yield;

    const fire = burning();
    const moment: Moment = { burn: 0, heat: 0, heal: 0, open: 0, yaw: 0 };
    onTick((t) => {
      momentAt(t, moment);
      fire.burn.value = moment.burn;
      fire.heat.value = moment.heat;
      fire.heal.value = moment.heal;
    });
    yield;
    const rig = showCast(stage, moment);
    yield;
    const size = MODEL_SIZE * 0.96;
    catwalk(stage, fire, size);

    const model = new THREE.Group();
    model.name = 'gown-model';
    model.position.set(0, STAGE.top + 0.01, STAGE.z);
    model.scale.setScalar(size);
    group.add(model);
    const dress = new THREE.Mesh(gown(fine), enchantedSilk(fire));
    dress.name = 'burning-gown';
    model.add(dress);
    const flutter = plumage(model, fine);
    const blaze = dressFire(model, fire, fine);
    onTick(() => {
      model.rotation.y = moment.yaw;
      flutter(moment, rig);
      blaze();
    });

    for (const { x, z, habit } of SEATS.slice(0, fine ? 6 : 4)) {
      chair(kit, x, z);
      if (habit !== 'card') continue;
      const rect = atlas.cell('score', 260, 180, score);
      kit.at(x, GROUND, z, Math.atan2(-x, STAGE.z - z), () => {
        kit.pane(rect, 0, CARD.lift, CARD.ahead, 0.62, 0.42);
        kit.at(0, 0, CARD.ahead - 0.012, Math.PI, () => kit.pane(rect, 0, CARD.lift, 0, 0.62, 0.42));
      });
      yield;
    }

    kit.at(0, 0, -19.55, 0, () => {
      kit.box('trim', BLACK_GLASS, [0, 8.2, -0.1], [8.7, 1.56, 0.16]);
      kit.pane(atlas.cell('title', 1000, 170, title), 0, 8.27, 0, 8.4, 1.42);
      for (const side of [-1, 1]) kit.bud('trim', GOLD, [side * 4.4, 8.98, 0], 0.24, 0.6);
    });
    const banner = atlas.cell('banner', 200, 460, capitolBanner('#17181d', '#ff9a4a'));
    for (const x of [-6.2, 6.2]) hangBanner(kit, banner, [x, 6.6, -17.15], 1.5, 3.4);

    kit.at(4.9, GROUND, -7.1, -0.42, () => {
      for (const side of [-1, 1]) kit.rod('trim', GOLD, [side * 0.4, 0, 0.1], [side * 0.3, 1.9, -0.12], 0.025);
      kit.rod('trim', GOLD, [0, 0, -0.5], [0, 1.8, -0.1], 0.025);
      kit.box('trim', BLACK_GLASS, [0, 0.7, -0.03], [1.06, 1.22, 0.05]);
      kit.pane(atlas.cell('programme', 300, 340, programme), 0, 0.73, 0.03, 1, 1.14);
    });
    bucket(kit, 1.55, -6.5);
    for (const side of [-1, 1]) roseUrn(kit, [side * 5.4, GROUND, -12.6], 0.8);
  },
};

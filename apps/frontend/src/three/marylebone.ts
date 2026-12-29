import * as THREE from 'three';
import { type Bystander, bystanders } from './bystanders';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { growTree, treeThisSeason } from './foliage';
import { globeLamp } from './globe-lamp';
import { GROUND_TILE, groundMaterial } from './ground-surfaces';
import { atOnce, type Steps } from './in-turns';
import { landmarkDetails } from './landmark-details';
import { cafeAir, chalkboard } from './marylebone-art';
import { maryleboneHouses, SMOKING } from './marylebone-houses';
import { plainHighStreet } from './marylebone-plain';
import { maryleboneSigns } from './marylebone-signs';
import { cafeTerrace } from './marylebone-terrace';
import type { QualityTier } from './post-processing';
import { raiseSet } from './raise-set';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';
import { cycleStands, planter, treePit } from './street-furniture';
import { StreetKit } from './street-kit';

const PAVEMENT = 0.063;
const FACE = -15.4;
const PLANE_LEAVES = [0x6f8f42, 0x86a04e, 0x5d7c3a, 0xa39a4a];
const ROSES = [0xc9405a, 0xe9a3ae, 0xf3e4d6];

const PASSERS_BY: readonly Bystander[] = [
  { at: [-10.6, -14.05], yaw: 3.0, woman: true, wears: { scarf: 0x9c3b42, bag: { kind: 'tote', colour: 0xc9b48c } } },
  { at: [-7.1, -14.1], yaw: 3.3, wears: { cut: 'coat', coat: 0x2c3444 } },
  { at: [6.55, -13.7], yaw: -1.9, act: 'chat', wears: { cut: 'coat', coat: 0x5a4632 } },
  { at: [5.75, -13.95], yaw: 1.2, woman: true, act: 'chat', wears: { cut: 'dress', coat: 0x6d2f3e } },
  { at: [14.1, -13.5], yaw: 2.9, woman: true },
];

function planes(kit: StreetKit) {
  const rng = makeRng(303);
  for (const side of [-1, 1]) {
    kit.at(side * 10.9, 0, -10.28, 0, () => {
      const height = 9.4 + side * 0.3;
      const plane = {
        species: 'plane',
        height,
        colours: PLANE_LEAVES,
        bark: 0x8a7a66,
        detail: kit.fine ? 1.3 : 0.3,
      } as const;
      const { wood, leaves } = growTree(rng, treeThisSeason(plane, side < 0 ? 0.3 : 0.8));
      kit.shape(wood, 'bark', 0xffffff, [0, 0, 0], [1, 1, 1]);
      kit.shape(leaves, 'leaf', 0xffffff, [0, 0, 0], [1, 1, 1]);
      wood.dispose();
      leaves.dispose();
      if (kit.fine) treePit(kit, 0, 0);
    });
  }
}

export const buildMarylebone = (quality?: QualityTier) => atOnce(raiseMarylebone(quality));

export function* raiseMarylebone(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'marylebone';
  group.rotation.y = Math.PI / 2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = quality === 'high';
  const details = landmarkDetails();
  const air = cafeAir(group);
  const textures: THREE.Texture[] = [];
  function paint(map: THREE.Texture, intensity = 1) {
    textures.push(map);
    return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(intensity, intensity, intensity) });
  }
  const finish = (color: number, emissive = 0, metalness = 0.08) =>
    new THREE.MeshStandardMaterial({ color, emissive: fine ? 0 : emissive, metalness, roughness: 0.45 });
  const cream = finish(0xffe5c2, 0x43261c);
  const wood = finish(0x834129, 0x371408);
  const iron = finish(0x151526, 0x08060a, 0.44);
  const jade = finish(fine ? 0x14332d : 0x104941, 0x041b18);
  const wine = finish(0x94273a, 0x360519);
  const brass = finish(fine ? 0x6e5430 : 0xecaa47, 0x954b10, 0.43);
  const ivory = finish(0xffeacf, 0x7b4e28);
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.18, 0.27) });
  if (fine) warm.color.setRGB(2.5, 1.5, 0.66);
  const glow = paint(lampHalo());
  glow.blending = THREE.AdditiveBlending;
  glow.transparent = true;
  glow.depthWrite = false;
  glow.opacity = fine ? 0.16 : 0.51;

  const breeze = { value: 0 };
  const kit = new StreetKit(fine, makeRng(3031));
  let signs: THREE.Texture | undefined;
  function* street(): Steps<void> {
    planes(kit);
    kit.at(4.3, 0, -8.6, 0, () => cycleStands(kit, 2));
    yield;
    if (!fine) return;
    for (const side of [-1, 1]) {
      kit.at(side * 5.49, 0, -8.4, 0, () => globeLamp(kit));
      for (let i = 0; i < 6; i++) planter(kit, side * (6.95 + i * 1.86), -8.31, ROSES, 0x2b3a37);
    }
    const painted = maryleboneSigns();
    signs = painted.texture;
    textures.push(signs);
    yield* kit.atInTurns(0, 0, FACE, 0, maryleboneHouses(kit, painted.boards, painted.book, makeRng(33)));
  }
  yield* kit.atInTurns(0, PAVEMENT, 0, 0, street());
  if (fine) for (const [x, y, z] of SMOKING) air.steam(x, y, FACE + z, 2.4, 3.6);
  else {
    const finishes = { iron, jade, wine, brass, cream, ivory, wood, warm, glow };
    plainHighStreet(group, { details, air, finishes, finish, textures });
  }
  const pavement = new THREE.PlaneGeometry(47, 32);
  const uv = pavement.getAttribute('uv');
  const [across, along] = fine ? [47 / GROUND_TILE.paving, 32 / GROUND_TILE.paving] : [12, 8];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * across, uv.getY(i) * along);
  const path = new THREE.Mesh(
    pavement,
    fine
      ? groundMaterial('paving', { quality, wet: true })
      : new THREE.MeshStandardMaterial({ map: makePavingTexture(), color: 0x867576, roughness: 0.46 })
  );
  yield;
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.062, -21.33);
  path.receiveShadow = true;
  group.add(path);
  const finishes = {
    iron,
    brass,
    cream,
    ivory,
    wood,
    warm,
    glow,
    menu: paint(chalkboard(), 1.4),
  };
  yield;
  const terrace = cafeTerrace(group, details, air, finishes, quality);
  yield;
  details.addTo(group);
  raiseSet(kit, { recipe: { kind: 'brick', seed: 303 }, shine: 0.85, breeze, signs }, group);
  const wait = fine
    ? bystanders(group, {
        seed: 3034,
        quality,
        wardrobe: 'bloomsbury',
        distant: true,
        ground: 0.066,
        people: PASSERS_BY,
      })
    : undefined;
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      air.time.value = t;
      breeze.value = t;
      terrace(t);
      wait?.(t);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}

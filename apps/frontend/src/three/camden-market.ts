import * as THREE from 'three';
import { type Bystander, bystanders } from './bystanders';
import { type CamdenArt, camdenArt } from './camden-art';
import { streetBand } from './camden-band';
import { clothesStall, clothesTent } from './camden-clothes';
import { KITCHEN, kitchen } from './camden-stalls';
import { camdenYard } from './camden-yard';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { atOnce } from './in-turns';
import { lampAuras } from './lamp-auras';
import { markLamp } from './lamp-light';
import { steamPlumes } from './marylebone-art';
import { neonPaving } from './neon-paving';
import type { QualityTier } from './post-processing';
import { type SetKit, setKit } from './set-kit';
import { indoors } from './station-indoors';
import { lampHalo } from './station-textures';
import { streetCrowd } from './street-crowd';
import { BULB, lit, type Point, type StreetKit } from './street-kit';
import { festoon } from './street-props';
import type { WallRecipe } from './wall-relief';

const PAVEMENT = 0.069;
const WALL: WallRecipe = { kind: 'brick', seed: 14, mortar: '#6d6058', wear: 1.3 };

function pavement(group: THREE.Group) {
  const paving = new THREE.PlaneGeometry(47, 27);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 11, uv.getY(i) * 6.5);
  const ground = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.36, color: 0x6d6470 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, PAVEMENT, -19);
  ground.receiveShadow = true;
  group.add(ground);
}

function bulbs(kit: StreetKit, z: number, half: number, low: number, sag: number): Point[] {
  const near = kit.fine && z > -20;
  const warm = lit(0xffa650, 5);
  const colours = [warm, warm, lit(0xff4a5a, 2.8), warm, lit(0x3ac8b4, 2)];
  const hung: Point[] = [];
  festoon(
    half,
    low + sag,
    sag,
    21,
    (x, y, i) => {
      const out = kit.extra() > 0.95;
      hung.push([x, y - 0.17, z]);
      kit.rod('iron', 0x141218, [x, y - 0.12, z], [x, y, z], near ? 0.02 : 0.014);
      const glow = out && kit.fine ? lit(0x3a322c, 0.6) : colours[i % colours.length];
      if (near) kit.ball('glow', glow, [x, y - 0.17, z], [0.055, 0.075, 0.055]);
      else kit.shape(BULB, 'glow', glow, [x, y - 0.17, z], [0.06, 0.08, 0.06]);
    },
    (a, b) => kit.rod('iron', 0x141218, a, b, 0.013),
    z
  );
  return hung;
}

const STALLS = [
  { x: -16.4, z: -10.1, yaw: 0.62, stripes: [0x2f5a7a, 0xb9ad94] },
  { x: 16.4, z: -10.1, yaw: -0.62, stripes: [0x8a3a2c, 0xc0a878] },
] as const;

function pitches(set: SetKit, under: StreetKit, art: CamdenArt, steam: Parameters<typeof kitchen>[3]['steam']) {
  const { kit } = set;
  kitchen(set, under, art, { side: -1, paint: 0x9a2030, canvas: [0xa92234, 0xd8c8a8], steam });
  kitchen(set, under, art, { side: 1, paint: 0x1c6a6e, canvas: [0x1a6d74, 0xd8c8a8], steam });
  if (!kit.fine) return;
  for (const { x, z, yaw, stripes } of STALLS) {
    kit.at(x, PAVEMENT, z, yaw, () => clothesTent(kit, stripes));
    under.at(x, PAVEMENT, z, yaw, () => clothesStall(under, art, stripes));
  }
}

export const buildCamdenMarket = (quality?: QualityTier) => atOnce(raiseCamdenMarket(quality));

export function* raiseCamdenMarket(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'camden-market';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const set = setKit({
    seed: 14,
    quality,
    wall: WALL,
    shine: 1.25,
    rooms: 0.8,
  });
  const art = camdenArt(set.atlas, set.kit.fine);
  yield;
  const air = steamPlumes(group);
  yield* camdenYard(set, art);
  yield;
  const dry = set.kit.fine ? indoors(set, WALL) : null;
  pitches(set, dry?.kit ?? set.kit, art, air.steam);
  const strings = [
    [-12.6, 12, 5.2, 2.6],
    [-18, 9.4, 7.45, 2.25],
    [-21, 5, 3.9, 1.3],
    [-26, 5, 3.9, 1.3],
  ].flatMap(([z, half, low, sag]) => bulbs(set.kit, z, half, low, sag));
  for (const x of [-12, 12]) set.kit.rod('iron', 0x141218, [x, PAVEMENT, -12.6], [x, 7.9, -12.6], 0.05);
  yield;
  const raised = set.raise(group);
  const { textures } = raised;
  dry?.settle(raised, group);
  pavement(group);
  if (quality === 'low') {
    neonPaving(group);
    const halo = lampHalo();
    textures.push(halo);
    lampAuras(group, halo, strings, 1.1);
  }
  const play = yield* streetBand(group, quality);
  yield;
  const apron = { shirt: 0xc9c2b2, umbrella: undefined, bag: undefined, scarf: undefined };
  const cooks = [-1, 1].map(
    (side): Bystander => ({
      at: [side * KITCHEN.x, KITCHEN.cook],
      yaw: 0,
      wears: {
        ...apron,
        coat: side < 0 ? 0x7a1c28 : 0x1a4a4c,
        cut: 'jacket',
        hat: { kind: 'beanie', colour: 0x201d24 },
      },
    })
  );
  const shoppers: readonly Bystander[] =
    quality === 'high'
      ? [
          { at: [-5.7, -9.05], yaw: 2.9, act: 'queue' },
          { at: [5.35, -9.05], yaw: -2.9, act: 'queue' },
          { at: [6.1, -8.95], yaw: -2.5, act: 'chat' },
          { at: [-14.9, -9.4], yaw: 3.7, act: 'wait' },
          { at: [15.3, -9.2], yaw: 2.6, act: 'wait' },
          { at: [16.2, -11.3], yaw: -0.6, act: 'wait' },
          { at: [-16.2, -11.3], yaw: 0.6, act: 'wait' },
        ]
      : [];
  const serve = bystanders(group, {
    seed: 141,
    quality,
    wardrobe: 'north',
    ground: PAVEMENT,
    people: [...cooks, ...shoppers],
  });
  yield;
  const walk = streetCrowd(group, {
    quality,
    seed: 14,
    count: 36,
    path: (_, lane) => 13.31 + lane * 0.773,
  });
  const pulse = markLamp(
    group,
    { colour: 0xfa2078, intensity: 0.22, reach: 7, key: true },
    { x: -2.29, y: 2.14, z: -7.96 }
  );
  markLamp(group, { colour: 0x19ebff, intensity: 0.2, reach: 7, key: true }, { x: 2.42, y: 2.37, z: -7.94 });
  play(0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (reduced) return;
      play(visitSeconds);
      serve(t);
      walk(t);
      air.time.value = t;
      pulse.intensity = 0.22 + 0.06 * Math.sin(visitSeconds * Math.PI * 4);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}

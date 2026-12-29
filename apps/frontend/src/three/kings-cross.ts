import * as THREE from 'three';
import { type Bystander, bystanders } from './bystanders';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { Grove } from './foliage';
import { atOnce } from './in-turns';
import { type StationArt, stationHouse } from './kings-cross-front';
import { FLOOR, UPSTAIRS } from './kings-cross-hall';
import { lampAuras } from './lamp-auras';
import { carriage, enamel, platformNumber } from './liverpool-art';
import type { UvRect } from './mesh-batch';
import type { QualityTier } from './post-processing';
import { setKit } from './set-kit';
import { indoors, sheltered } from './station-indoors';
import { posterCells } from './station-posters';
import { wetSquare } from './station-square';
import { HALL_HEIGHT, HALL_WIDTH, lampHalo, stationFront } from './station-textures';
import type { Painter, StreetAtlas } from './street-atlas';
import { PAVEMENT_ROOM, streetCrowd } from './street-crowd';
import { bevelled, castBin, castLantern } from './street-furniture';
import { lit, type Point, type StreetKit } from './street-kit';
import { lantern } from './street-props';
import { clockDial } from './wall-clock';

export const KINGS_CROSS_YAW = Math.PI / 4;
const DISTANCE = 28;
const PAVED = 0.055;
const GRANITE = 0x5e6066;
/** Two lanes pass between the front seats and the lamps, one between the bins and the canopy. */
const LANES = [17.75, 18.65, 21.6];

export function acrossSquare(x: number, lane: number) {
  const straight = LANES[lane];
  const corner = Math.abs(x) + 7.8 + lane * 0.95;
  const bend = Math.exp((corner - straight) / 0.8);
  return straight + 0.8 * Math.log(1 + bend);
}

function stationArt(atlas: StreetAtlas, fine: boolean): StationArt {
  const nothing = [0, 0, 0, 0] as const;
  const inside = (name: string, width: number, height: number, paint: Painter): UvRect =>
    fine ? atlas.cell(name, width, height, paint) : nothing;
  return {
    name: atlas.cell('name', 1000, 112, (ctx, glow, w, h) => {
      ctx.fillStyle = '#0d1720';
      ctx.fillRect(0, 0, w, h);
      for (const [layer, ink] of [
        [ctx, '#f4e6bd'],
        [glow, '#ffe2a4'],
      ] as const) {
        layer.fillStyle = ink;
        layer.font = '600 78px "Helvetica Neue", Arial, sans-serif';
        layer.textAlign = 'center';
        layer.textBaseline = 'middle';
        layer.fillText('K I N G ’ S   C R O S S', w / 2, h / 2 + 4);
      }
    }),
    dial: atlas.cell('dial', 300, 300, clockDial),
    departures: atlas.cell('departures', 640, 146, (ctx, glow, w, h) => {
      ctx.fillStyle = '#0b0c0e';
      ctx.fillRect(0, 0, w, h);
      const rows = [
        ['18:42', 'Cambridge', '4'],
        ['18:51', 'Peterborough', '7'],
        ['19:00', 'Edinburgh', '2'],
        ['19:06', 'York', '5'],
      ];
      for (const layer of [ctx, glow]) {
        layer.fillStyle = '#ffb13c';
        layer.font = '600 25px "Courier New", monospace';
        layer.textBaseline = 'middle';
        rows.forEach(([time, place, platform], i) => {
          const y = 22 + i * 34;
          layer.fillText(time, 14, y);
          layer.fillText(place, 130, y);
          layer.fillText(platform, w - 44, y);
        });
      }
    }),
    carriage: inside('carriage', 1900, 180, carriage),
    posters: fine ? posterCells(atlas, 180) : [],
    tracks: fine ? ['1', '2', '3', '4'].map((n) => atlas.cell(`track-${n}`, 110, 110, platformNumber(n))) : [],
    tickets: inside('tickets', 420, 80, enamel('TICKETS', '#1b2a30', '#f1ddab')),
    parcels: inside('parcels', 420, 80, enamel('LEFT LUGGAGE', '#1b2a30', '#f1ddab')),
    trains: inside('trains', 440, 76, enamel('‹  TO THE TRAINS  ›', '#1b2a30', '#f1ddab')),
  };
}

const TRAVELLERS: readonly Bystander[] = [
  { at: [-11.7, -32.4], yaw: -2.2, act: 'chat' },
  { at: [-11, -32.9], yaw: 0.9, act: 'chat' },
  { at: [-6.3, -31.5], yaw: 2.9 },
  { at: [-8.9, -40.2], y: UPSTAIRS, yaw: 1.5 },
  { at: [-7.4, -43.6], y: UPSTAIRS, yaw: -1.7 },
  { at: [-3.1, -33.9], yaw: 1.6 },
  { at: [7.1, -31.8], yaw: 3.4 },
  { at: [10.9, -30.6], yaw: 2.4, act: 'chat' },
  { at: [11.6, -31.3], yaw: -0.8, act: 'chat' },
  { at: [7.6, -39.6], y: UPSTAIRS, yaw: -1.4 },
  { at: [8.9, -44.2], y: UPSTAIRS, yaw: 1.8 },
  { at: [12.9, -33.4], yaw: 1.7 },
];

function granite(kit: StreetKit) {
  for (const side of [-1, 1]) {
    for (const [x, z, turn] of [
      [6.3, -16.6, 0.12],
      [9.7, -24.5, -0.5],
    ]) {
      kit.at(side * x, PAVED, z, side * turn, () => {
        if (kit.fine) {
          kit.box('solid', 0x25262a, [0, 0, 0], [3.1, 0.1, 0.72]);
          kit.shape(bevelled(3.4, 0.36, 0.92, 0.035), 'solid', GRANITE, [0, 0.28, 0], [1, 1, 1]);
          for (const dx of [-0.85, 0.85]) kit.slab('solid', 0x35363b, [dx, 0.28, 0], [0.012, 0.365, 0.925]);
        } else kit.box('solid', GRANITE, [0, 0, 0], [3.4, 0.46, 0.92]);
      });
    }
  }
}

// The local -Z axis faces the northwest corner, between the bus and cab ranks.
// Keep the forecourt clear of the selectable Tube entrances on the other corners.
export const buildKingsCross = (quality?: QualityTier) => atOnce(raiseKingsCross(quality));

export function* raiseKingsCross(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'kings-cross';
  group.rotation.y = KINGS_CROSS_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = quality === 'high';
  const wall = { kind: 'brick', seed: 46, mortar: '#8d8371', wear: 0.9 } as const;
  const set = setKit({
    seed: 46,
    quality,
    wall,
    shine: 1.25,
    atlas: fine ? [2048, 1024] : [1024, 512],
  });
  const { kit } = set;
  const inside = fine ? indoors(set, wall) : null;
  stationHouse(set, inside ?? set, -DISTANCE, stationArt(set.atlas, fine));
  granite(kit);
  const glass = lit(0xffd9a0, 4);
  const lamps: Point[] = [];
  for (const side of [-1, 1]) {
    for (const [offset, distance] of [
      [4.1, 14.7],
      [8.4, 20],
    ]) {
      const x = side * offset;
      kit.at(x, PAVED, -distance, 0, () => {
        if (fine) castLantern(kit, 0x1a2024, glass, 4.2);
        else lantern(kit, 0x253340, glass, true, 4.2);
      });
      lamps.push([x, PAVED + 4.47, 0.3 - distance]);
      kit.light({ colour: 0xffb56a, intensity: 1, reach: 13, hooded: true }, [x, 4.5, -distance]);
    }
    if (fine) kit.at(0, PAVED, 0, 0, () => castBin(kit, side * 6.9, -20.6));
  }

  const paving = new THREE.PlaneGeometry(27, 27);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6);
  const square = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({ map: makePavingTexture(), color: 0x8b9099, roughness: 0.52 })
  );
  yield;
  square.rotation.set(-Math.PI / 2, 0, -KINGS_CROSS_YAW, 'YXZ');
  square.position.set(0, PAVED, -21.3 * Math.SQRT2);
  square.receiveShadow = true;
  group.add(square);

  const raised = set.raise(group);
  const { textures } = raised;
  inside?.settle(raised, group);
  const ticks: ((t: number) => void)[] = [
    streetCrowd(group, {
      seed: 46,
      count: fine ? 27 : 12,
      quality,
      umbrellas: true,
      reach: fine ? 20 : 12,
      room: PAVEMENT_ROOM,
      path: acrossSquare,
    }),
  ];
  if (fine) {
    const hall = new THREE.Group();
    ticks.push(bystanders(hall, { seed: 461, quality, wardrobe: 'city', ground: FLOOR, people: TRAVELLERS }));
    sheltered(hall);
    group.add(hall);
    const grove = new Grove(set.rng, 2);
    for (const side of [-1, 1]) grove.tree('lime', [side * 12.6, PAVED, -23.6], 6 + set.rng() * 0.6, 0x6f7434, 0.8);
    ticks.push(grove.addTo(group));
  } else {
    const [front, halo] = [stationFront(), lampHalo()];
    textures.push(front, halo);
    lampAuras(group, halo, lamps, 4.2);
    const facade = new THREE.Mesh(
      new THREE.PlaneGeometry(HALL_WIDTH, HALL_HEIGHT),
      new THREE.MeshBasicMaterial({ map: front })
    );
    facade.name = 'station-facade';
    facade.position.set(0, HALL_HEIGHT / 2, 0.02 - DISTANCE);
    group.add(facade);
    const reflection = wetSquare(front, DISTANCE);
    group.add(reflection.mesh);
    ticks.push((t) => {
      reflection.time.value = t;
    });
  }
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      for (const tick of ticks) tick(t);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}

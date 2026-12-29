import * as THREE from 'three';
import { type Bystander, bystanders } from './bystanders';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { atOnce } from './in-turns';
import { eveningClouds, fanlight, liverpoolArt, platformMist } from './liverpool-art';
import { GABLE, liverpoolFront } from './liverpool-front';
import { DECK, ISLAND, LANDING, liverpoolHall } from './liverpool-hall';
import { liverpoolTrains, TRACK } from './liverpool-trains';
import type { QualityTier } from './post-processing';
import { setKit } from './set-kit';
import { indoors, sheltered } from './station-indoors';
import { wetSquare } from './station-square';
import { detour, PAVEMENT_ROOM, streetCrowd } from './street-crowd';
import { type Limit, through } from './street-limits';

export const LIVERPOOL_YAW = (-3 * Math.PI) / 4;

const BED = through(-1.8, -27, -1.8, 0.3, -1.3, 1.5, 1.3, 1.5, 1.8, 0.3, 1.8, -27);

export const TRACK_BEDS = ([-1, 1] as const).map((side): Limit => {
  const place = new THREE.Matrix4().makeRotationY(-side * TRACK.turn).setPosition(side * TRACK.x, 0, TRACK.z);
  place.premultiply(new THREE.Matrix4().makeRotationY(LIVERPOOL_YAW));
  const spot = new THREE.Vector3();
  return {
    of: 'scenery',
    line: BED.map(([x, z]) => {
      spot.set(x, 0, z).applyMatrix4(place);
      return [spot.x, spot.z];
    }),
  };
});

const travellers: readonly Bystander[] = [
  { at: [-3.6, -37.3], y: ISLAND.top, yaw: -1.7 },
  { at: [3.9, -36.2], y: ISLAND.top, yaw: 1.2, act: 'chat' },
  { at: [4.6, -36.7], y: ISLAND.top, yaw: -1.3, act: 'chat' },
  { at: [1.5, -41.6], y: ISLAND.top, yaw: 2.8 },
  { at: [-6.6, -45.9], yaw: 3.3 },
  { at: [6.1, -46], yaw: 2.9 },
  { at: [12.2, -39.4], yaw: 0.5 },
  { at: [-6.4, -46.45], y: LANDING, yaw: 0.3 },
  { at: [2.9, -46.4], y: LANDING, yaw: -0.4, act: 'chat' },
  { at: [3.6, -46.5], y: LANDING, yaw: -1.2, act: 'chat' },
];

function gableGlass(map: THREE.Texture, clear: boolean) {
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(GABLE.radius, 48, 0, Math.PI),
    new THREE.MeshBasicMaterial({ map, ...(clear ? { transparent: true, opacity: 0.6, depthWrite: false } : {}) })
  );
  const uv = glass.geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 2 - 1);
  glass.position.set(0, GABLE.spring, GABLE.z - 0.06);
  glass.name = 'liverpool-fanlight';
  return glass;
}

function plaza() {
  const shape = new THREE.PlaneGeometry(30, 30);
  const uv = shape.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7.5, uv.getY(i) * 7.5);
  const ground = new THREE.Mesh(
    shape,
    new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.37, color: 0x7f7680 })
  );
  ground.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  ground.position.set(0, 0.055, -22.5 * Math.SQRT2);
  ground.receiveShadow = true;
  return ground;
}

/** The bend at x = 9.1 leads round the back of the bus stop on this pavement. */
function alongKerb(x: number, lane: number) {
  return 7.05 + Math.hypot(x, 5.43) + detour(x, 9.1, 2.2) + lane * 0.93;
}

export const buildLiverpoolStreet = (quality?: QualityTier) => atOnce(raiseLiverpoolStreet(quality));

export function* raiseLiverpoolStreet(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'liverpool-street';
  group.rotation.y = LIVERPOOL_YAW;
  const fine = quality === 'high';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wall = { kind: 'brick', seed: 159, mortar: '#8a7668' } as const;
  const set = setKit({
    seed: 159,
    quality,
    wall,
    shine: 1.05,
    rooms: 1,
    atlas: [2048, 1024],
  });
  const art = liverpoolArt(set.atlas);
  const inside = fine ? indoors(set, wall) : null;
  liverpoolHall(set, inside ?? set, art);
  yield;
  liverpoolFront(set, art);
  const raised = set.raise(group);
  inside?.settle(raised, group);
  yield;
  const trains = liverpoolTrains(group, art, raised, fine);
  const glass = fanlight();
  const mist = platformMist(trains.puff);
  group.add(gableGlass(glass, fine), mist, plaza());
  const moving = [mist.material.uniforms.time];
  if (!fine) {
    const reflections = wetSquare(glass, 24);
    const clouds = eveningClouds();
    group.add(reflections.mesh, clouds);
    moving.push(reflections.time, clouds.material.uniforms.time);
  }
  yield;
  const [edge, second] = [DECK.front - 0.7, DECK.front - 1.2];
  const waiting: readonly Bystander[] = [
    { at: [-8.1, edge], yaw: 2.6, act: 'chat' },
    { at: [-7.4, second], yaw: -2.2, act: 'chat' },
    { at: [-0.3, edge], yaw: 2.9 },
    { at: [0.5, second], yaw: 0.4 },
    { at: [7.7, edge], yaw: 3.3 },
  ];
  const hall = new THREE.Group();
  const cast = { quality, wardrobe: 'city', ground: DECK.y } as const;
  const lingering = [
    bystanders(group, { ...cast, seed: 1590, people: fine ? waiting : [] }),
    bystanders(hall, { ...cast, seed: 1591, people: fine ? travellers : [] }),
  ];
  sheltered(hall);
  group.add(hall);
  yield;
  const rush = streetCrowd(group, {
    quality,
    seed: 159,
    count: 64,
    luggage: true,
    reach: 18.4,
    room: PAVEMENT_ROOM,
    path: alongKerb,
  });
  function tick(t: number, visitSeconds = t) {
    if (reduced) return;
    trains.tick(visitSeconds);
    for (const time of moving) time.value = t;
    for (const linger of lingering) linger(t);
    rush(t * 1.31);
  }
  tick(0);
  return {
    group,
    tick,
    dispose() {
      disposeLandmark(group, [glass, ...raised.textures]);
    },
  };
}

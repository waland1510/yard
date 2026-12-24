import * as THREE from 'three';
import { type Bystander, bystanders } from './bystanders';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { eveningClouds, fanlight, liverpoolArt, platformMist } from './liverpool-art';
import { GABLE, liverpoolFront } from './liverpool-front';
import { DECK, liverpoolHall } from './liverpool-hall';
import { liverpoolTrains } from './liverpool-trains';
import type { QualityTier } from './post-processing';
import { setKit } from './set-kit';
import { wetSquare } from './station-square';
import { detour, streetCrowd } from './street-crowd';

export const LIVERPOOL_YAW = (-3 * Math.PI) / 4;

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
  const arc = Math.hypot(x, 5.43);
  const round = detour(x, 9.1, 2.2);
  return { depth: 7.05 + arc + round.depth + lane * 0.93, slope: x / arc + round.slope };
}

export function buildLiverpoolStreet(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'liverpool-street';
  group.rotation.y = LIVERPOOL_YAW;
  const fine = quality === 'high';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const set = setKit({
    seed: 159,
    quality,
    wall: { kind: 'brick', seed: 159, mortar: '#8a7668' },
    shine: 1.05,
    rooms: 1,
    atlas: [2048, 512],
  });
  const art = liverpoolArt(set.atlas);
  liverpoolHall(set);
  liverpoolFront(set, art);
  const raised = set.raise(group);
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
  const [edge, second] = [DECK.front - 0.7, DECK.front - 1.2];
  const waiting: readonly Bystander[] = [
    { at: [-8.1, edge], yaw: 2.6, act: 'chat' },
    { at: [-7.4, second], yaw: -2.2, act: 'chat' },
    { at: [-0.3, edge], yaw: 2.9 },
    { at: [0.5, second], yaw: 0.4 },
    { at: [7.7, edge], yaw: 3.3 },
  ];
  const linger = bystanders(group, {
    seed: 1590,
    quality,
    wardrobe: 'city',
    ground: DECK.y,
    people: fine ? waiting : [],
  });
  const rush = streetCrowd(group, {
    quality,
    seed: 159,
    count: 64,
    luggage: true,
    path: alongKerb,
  });
  function tick(t: number, visitSeconds = t) {
    if (reduced) return;
    trains.tick(visitSeconds);
    for (const time of moving) time.value = t;
    linger(t);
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

import * as THREE from 'three';
import { makeTextTexture, paintTexture } from './canvas-textures';
import { createUnderground, STATION_FOOTPRINT } from './station-house';
import { createFerry, FERRY_HULL } from './vehicle-boats';
import { BUS_BODY, createBus } from './vehicle-bus';
import { cachedTexture, lampMat, mat, rbox, type VehicleHandle } from './vehicle-kit';
import { every, rectangle } from './vehicle-shell';
import { createTaxi, TAXI_BODY } from './vehicle-taxi';

const SIDES = [-1, 1] as const;
const FLANKS = ['left', 'right'] as const;
const GILT = 0xe7c15a;
const CRIMSON = 0xa3231f;

type At = readonly [number, number, number];

function put(
  { group }: VehicleHandle,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  at: At = [0, 0, 0],
  turn: At = [0, 0, 0]
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  group.add(mesh);
  return mesh;
}

/** The seal on everything the Capitol owns: a gold bird in a gold ring. */
function seal(): THREE.Texture {
  return cachedTexture('capitol-seal', () =>
    paintTexture(256, 256, (ctx) => {
      ctx.fillStyle = '#7d1a18';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#e7c15a';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(128, 128, 104, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e7c15a';
      ctx.beginPath();
      ctx.moveTo(128, 196);
      for (const [x, y] of [
        [104, 150],
        [40, 120],
        [96, 112],
        [70, 74],
        [128, 104],
        [186, 74],
        [160, 112],
        [216, 120],
        [152, 150],
      ]) {
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    })
  );
}

function sealed(): THREE.MeshStandardMaterial {
  const material = mat(0xffffff, 0.5, 0.2);
  material.map = seal();
  return material;
}

/** A parade chariot: black lacquer, gilt, and a torch at each shoulder. */
export function createChariot(targetNodeId: number, fine = true): VehicleHandle {
  const chariot = createTaxi(targetNodeId, { body: 0x17150f, hover: 0x5a4416 }, fine);
  const gilt = mat(GILT, 0.28, 0.7);
  const flame = lampMat(0xff7a1a, 1.6, 0xffc46a);
  for (const face of FLANKS) {
    const strip = every(-0.9, 0.9, 0.45).map((z): [number, number] => [z, 0.56]);
    chariot.group.add(new THREE.Mesh(TAXI_BODY.bead(face, strip, 0.02, { sides: 4 }), gilt));
    const sill = TAXI_BODY.patch(face, rectangle(-0.94, 0.36, 0.86, 0.47), 0.006, fine ? 4 : 2);
    chariot.group.add(new THREE.Mesh(sill, gilt));
  }
  put(chariot, rbox(0.92, 0.26, 0.32, 0.05), gilt, [0, 1.9, -0.12]);
  put(chariot, new THREE.CircleGeometry(0.11, fine ? 20 : 10), sealed(), [0, 1.9, 0.045]);
  for (const side of SIDES) {
    put(chariot, new THREE.CylinderGeometry(0.022, 0.034, 0.46, 8), gilt, [side * 0.72, 1.98, -1.55]);
    put(chariot, new THREE.CylinderGeometry(0.07, 0.03, 0.09, 8), gilt, [side * 0.72, 2.24, -1.55]);
    put(chariot, new THREE.ConeGeometry(0.075, 0.26, 7), flame, [side * 0.72, 2.4, -1.55]);
  }
  return chariot;
}

function stencil(): THREE.Texture {
  return cachedTexture('peacekeeper-stencil', () =>
    makeTextTexture('PEACEKEEPERS', {
      width: 1024,
      height: 96,
      bg: '#1d2026',
      fg: '#e9ecef',
      fontPx: 70,
      fontWeight: '800',
    })
  );
}

/** White all over, with a dark band where London's buses carry an advert. */
export function createPeacekeeperTruck(targetNodeId: number, fine = true): VehicleHandle {
  const truck = createBus(targetNodeId, { body: 0xe9ecef, hover: 0x9aa7b4, names: 'hunger-games' }, fine);
  const band = mat(0xffffff, 0.6);
  band.map = stencil();
  const red = mat(CRIMSON, 0.5);
  const dark = mat(0x1d2026, 0.5, 0.2);
  const beacon = lampMat(0xdfe9ff, 1.8, 0xffffff);
  for (const face of FLANKS) {
    truck.group.add(new THREE.Mesh(BUS_BODY.patch(face, rectangle(-2.3, 2.34, 2.4, 2.8), 0.03, 1), band));
    truck.group.add(new THREE.Mesh(BUS_BODY.patch(face, rectangle(-3.6, 2.16, 3.6, 2.3), 0.05, fine ? 3 : 1), red));
  }
  put(truck, rbox(1.5, 0.1, 0.34, 0.04), dark, [0, 4.3, 3.1]);
  for (const x of [-0.5, 0, 0.5]) put(truck, rbox(0.3, 0.1, 0.2, 0.03), beacon, [x, 4.39, 3.1]);
  return truck;
}

function platformSign(): THREE.Texture {
  return cachedTexture('tribute-train-sign', () =>
    makeTextTexture('TRIBUTE TRAIN', {
      width: 1024,
      height: 160,
      bg: '#17130f',
      fg: '#e7c15a',
      fontPx: 104,
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontWeight: '700',
    })
  );
}

/** London's station house under the Capitol's banners. The seal hangs where the roundel was. */
export function createTributeStation(targetNodeId: number, fine = true): VehicleHandle {
  const station = createUnderground(targetNodeId, { hover: 0x6a5320, walls: 'faience' }, fine);
  const { width: W } = STATION_FOOTPRINT;
  const gilt = mat(GILT, 0.3, 0.65);
  const cloth = mat(CRIMSON, 0.85);
  const board = mat(0xffffff, 0.6);
  board.map = platformSign();
  const crest = sealed();
  put(station, new THREE.BoxGeometry(4.3, 0.74, 0.1), gilt, [0, 5.86, 0.05]);
  put(station, new THREE.PlaneGeometry(4.1, 0.62), board, [0, 5.86, 0.11]);
  for (const side of SIDES) {
    put(station, new THREE.BoxGeometry(0.78, 2.5, 0.04), cloth, [side * 2.42, 4.2, 0.2]);
    put(station, new THREE.BoxGeometry(0.86, 0.07, 0.07), gilt, [side * 2.42, 5.46, 0.2]);
    put(station, new THREE.CircleGeometry(0.27, 12), crest, [side * 2.42, 4.5, 0.225]);
  }
  for (const flip of SIDES) {
    put(
      station,
      new THREE.CircleGeometry(0.76, 16),
      crest,
      [W / 2 - 0.3 + flip * 0.1, 3.7, 2],
      [0, (flip * Math.PI) / 2, 0]
    );
  }
  return station;
}

/** The President's own: steel-grey, skirted, with two fans where a ferry has its wake. */
export function createHovercraft(targetNodeId: number, fine = true): VehicleHandle {
  const craft = createFerry(targetNodeId, { hull: 0x8f989f, keel: 'brass', roof: 0x23262c, hover: 0x9fd0e0 }, fine);
  const rubber = mat(0x15161a, 0.9);
  const steel = mat(0xb9c0c6, 0.35, 0.6);
  const blade = mat(0x2a2d33, 0.5, 0.3);
  const glow = lampMat(0x7fe0ff, 1.4, 0xd9f6ff);
  craft.group.add(new THREE.Mesh(FERRY_HULL.belt(0.26, 0.13, { sides: fine ? 6 : 3 }), rubber));
  for (const side of SIDES) {
    const hub: At = [side * 0.72, 2.75, -3.05];
    put(craft, new THREE.TorusGeometry(0.5, 0.07, fine ? 8 : 5, fine ? 24 : 8), steel, hub);
    put(craft, new THREE.CylinderGeometry(0.05, 0.07, 0.75, fine ? 8 : 6), steel, [hub[0], 2.2, hub[2]]);
    put(craft, new THREE.SphereGeometry(0.11, fine ? 10 : 6, fine ? 8 : 4), steel, hub);
    for (const turn of [0.4, 0.4 + Math.PI / 2]) {
      put(craft, new THREE.BoxGeometry(0.92, 0.11, 0.02), blade, hub, [0, 0, turn]);
    }
    put(craft, fine ? rbox(0.34, 0.06, 0.5, 0.02) : new THREE.BoxGeometry(0.34, 0.06, 0.5), glow, [
      side * 0.9,
      0.5,
      -3.3,
    ]);
  }
  return craft;
}

import * as THREE from 'three';
import { makeRoundelTexture, makeTextTexture } from './canvas-textures';
import { TFL_BLUE, TFL_RED } from './palette';
import {
  addPane,
  addWheel,
  archNotch,
  CHROME,
  cachedTexture,
  chromeMat,
  GLASS,
  GUNMETAL,
  glassMat,
  hex,
  LAMP_RED,
  LAMP_WARM,
  lampMat,
  type Mat,
  makeHandle,
  mat,
  paintMat,
  profileBody,
  RUBBER,
  rbox,
  shadowed,
  type VehicleHandle,
} from './vehicle-kit';

export type { VehicleHandle, VehicleKind } from './vehicle-kit';
export { setVehicleEnvironment } from './vehicle-kit';

const TAXI_BODY = 0xf6c945;
const TAXI_DARK = 0x7a5e0e;
const BUS_BODY = 0xc02f2f;
const BUS_TRIM = 0xefe7d8;

/** `hover` tints the bodywork while a player looks at it: dark paint needs a dim one to keep its colour. */
export interface TaxiPaint {
  body?: number;
  hover?: number;
}

export interface BusPaint {
  body?: number;
  trim?: number;
  pillar?: number;
  hover?: number;
}

export interface FerryPaint {
  hull?: number;
  keel?: number;
  cabin?: number;
  roof?: number;
  hover?: number;
}

// ---------------------------------------------------------------------------
// TAXI — a yellow cab with a London silhouette: long bonnet, upright cabin, lit roof sign.
// ---------------------------------------------------------------------------
export function createTaxi(
  targetNodeId: number,
  { body = TAXI_BODY, hover = 0xffb020 }: TaxiPaint = {}
): VehicleHandle {
  const group = new THREE.Group();
  group.name = `taxi-${targetNodeId}`;

  const bodyMat = paintMat(body, 0.15);
  const darkMat = mat(TAXI_DARK, 0.6);
  const glass = glassMat();
  const trimMat = mat(GUNMETAL, 0.5, 0.4);
  const chrome = chromeMat();
  const tyreMat = mat(RUBBER, 0.95);

  const WHEEL_R = 0.4;
  const WHEEL_Z = [1.5, -1.45];

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-2.05, WHEEL_R);
  archNotch(bodyShape, WHEEL_Z[1], WHEEL_R, 0.47, WHEEL_R);
  archNotch(bodyShape, WHEEL_Z[0], WHEEL_R, 0.47, WHEEL_R);
  bodyShape.lineTo(2.05, WHEEL_R);
  bodyShape.quadraticCurveTo(2.25, WHEEL_R, 2.25, 0.58);
  bodyShape.lineTo(2.25, 0.82);
  bodyShape.quadraticCurveTo(2.24, 1.04, 1.95, 1.06);
  bodyShape.lineTo(0.95, 1.12);
  bodyShape.lineTo(-1.85, 1.12);
  bodyShape.quadraticCurveTo(-2.22, 1.12, -2.22, 0.9);
  bodyShape.lineTo(-2.22, 0.6);
  bodyShape.quadraticCurveTo(-2.22, WHEEL_R, -2.05, WHEEL_R);
  group.add(shadowed(new THREE.Mesh(profileBody(bodyShape, 1.9, 0.1), bodyMat), true));

  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-1.9, 1.0);
  cabinShape.lineTo(1.0, 1.0);
  cabinShape.lineTo(0.92, 1.1);
  cabinShape.lineTo(0.52, 1.66);
  cabinShape.quadraticCurveTo(0.42, 1.76, 0.2, 1.76);
  cabinShape.lineTo(-1.3, 1.76);
  cabinShape.quadraticCurveTo(-1.52, 1.76, -1.6, 1.62);
  cabinShape.lineTo(-1.88, 1.14);
  cabinShape.lineTo(-1.9, 1.0);
  group.add(shadowed(new THREE.Mesh(profileBody(cabinShape, 1.74, 0.12), bodyMat)));

  addPane(group, 1.45, 0.58, new THREE.Vector3(0, 1.387, 0.73), 0, glass, -0.62);
  addPane(group, 1.35, 0.46, new THREE.Vector3(0, 1.385, -1.75), Math.PI, glass, -0.53);
  for (const side of [-1, 1] as const) {
    const rotY = (side * Math.PI) / 2;
    addPane(group, 0.8, 0.44, new THREE.Vector3(side * 0.875, 1.36, 0.1), rotY, glass);
    addPane(group, 1.0, 0.44, new THREE.Vector3(side * 0.875, 1.36, -0.975), rotY, glass);
    const mirror = new THREE.Mesh(rbox(0.08, 0.14, 0.2, 0.03), trimMat);
    mirror.position.set(side * 0.98, 1.18, 0.8);
    group.add(mirror);
    for (const z of [0.35, -0.7]) {
      const handle = new THREE.Mesh(rbox(0.03, 0.05, 0.22, 0.012), chrome);
      handle.position.set(side * 0.955, 0.95, z);
      group.add(handle);
    }
  }

  for (const z of WHEEL_Z) {
    for (const x of [-0.8, 0.8]) addWheel(group, x, z, WHEEL_R, 0.3, tyreMat, chrome);
  }

  for (const z of [2.26, -2.26]) {
    const bumper = new THREE.Mesh(rbox(1.92, 0.16, 0.18, 0.06), trimMat);
    bumper.position.set(0, 0.5, z);
    group.add(bumper);
  }
  const grille = new THREE.Mesh(rbox(0.9, 0.24, 0.05, 0.02), trimMat);
  grille.position.set(0, 0.7, 2.26);
  group.add(grille);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.02), mat(0xf4efe2, 0.7));
  plate.position.set(0, 0.5, 2.36);
  group.add(plate);

  const headMat = lampMat(LAMP_WARM, 2.8);
  for (const x of [-0.68, 0.68]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 14), headMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(x, 0.8, 2.25);
    group.add(hl);
  }
  const tailMat = lampMat(LAMP_RED, 2.6, 0x3a0705);
  for (const x of [-0.72, 0.72]) {
    const tl = new THREE.Mesh(rbox(0.22, 0.12, 0.04, 0.015), tailMat);
    tl.position.set(x, 0.8, -2.23);
    group.add(tl);
  }

  const roofSignBase = new THREE.Mesh(rbox(0.92, 0.26, 0.42, 0.06), darkMat);
  roofSignBase.position.set(0, 1.85, -0.35);
  group.add(roofSignBase);
  const signTex = cachedTexture('taxi-roof-sign', () =>
    makeTextTexture('TAXI', { width: 256, height: 96, bg: '#ffd35c', fg: '#1a1a1c', fontPx: 66 })
  );
  const roofSignGlow = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0xffd88a,
    emissiveMap: signTex,
    emissiveIntensity: 2.6,
  });
  for (const flip of [0, Math.PI]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.2), roofSignGlow);
    face.position.set(0, 1.86, -0.35 + (flip === 0 ? 0.215 : -0.215));
    face.rotation.y = flip;
    group.add(face);
  }

  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 4.8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 1.0;
  hit.userData.vehicleRoot = group;
  group.add(hit);

  return makeHandle(
    group,
    hit,
    'taxi',
    targetNodeId,
    {
      tint: [bodyMat],
      tintColor: hover,
      glow: [roofSignGlow, headMat],
    },
    {
      rideOffsetY: 1.15,
      rideForwardLocal: new THREE.Vector3(0, 0, 1),
    }
  );
}

// ---------------------------------------------------------------------------
// BUS — a Routemaster: rounded red decks, cream trim, individual window panes,
// lit destination blind and a TfL roundel on each flank.
// ---------------------------------------------------------------------------
export function createBus(
  targetNodeId: number,
  { body = BUS_BODY, trim: trimColor = BUS_TRIM, pillar: pillarColor = 0x8e1f1f, hover = 0xff5a4a }: BusPaint = {}
): VehicleHandle {
  const group = new THREE.Group();
  group.name = `bus-${targetNodeId}`;

  const bodyMat = paintMat(body, 0.2);
  const trimMat = mat(trimColor, 0.7);
  const pillarMat = mat(pillarColor, 0.6);
  const glass = glassMat();
  const darkMat = mat(GUNMETAL, 0.55, 0.4);
  const tyreMat = mat(RUBBER, 0.95);
  const hubMat = chromeMat(0xc9c2b4);

  const WHEEL_R = 0.52;
  const WHEEL_Z = [2.45, -2.35];
  const SILL = 0.3;

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-3.6, SILL);
  archNotch(bodyShape, WHEEL_Z[1], WHEEL_R, 0.62, SILL);
  archNotch(bodyShape, WHEEL_Z[0], WHEEL_R, 0.62, SILL);
  bodyShape.lineTo(3.62, SILL);
  bodyShape.quadraticCurveTo(3.82, SILL, 3.82, 0.5);
  bodyShape.lineTo(3.82, 1.85);
  bodyShape.lineTo(3.62, 1.97);
  bodyShape.lineTo(3.55, 3.2);
  bodyShape.quadraticCurveTo(3.55, 3.45, 3.25, 3.45);
  bodyShape.lineTo(-3.4, 3.45);
  bodyShape.quadraticCurveTo(-3.8, 3.45, -3.8, 3.1);
  bodyShape.lineTo(-3.8, 0.5);
  bodyShape.quadraticCurveTo(-3.8, SILL, -3.6, SILL);
  group.add(shadowed(new THREE.Mesh(profileBody(bodyShape, 2.4, 0.18), bodyMat), true));

  const trim = new THREE.Mesh(rbox(2.44, 0.12, 7.66, 0.05), trimMat);
  trim.position.y = 1.83;
  group.add(trim);

  const lowerZ = [2.55, 1.5, 0.45, -0.6, -1.65];
  const upperZ = [2.75, 1.7, 0.65, -0.4, -1.45, -2.5];
  for (const side of [-1, 1] as const) {
    const rotY = (side * Math.PI) / 2;
    for (const z of lowerZ) {
      addPane(group, 0.86, 0.6, new THREE.Vector3(side * 1.205, 1.47, z), rotY, glass);
    }
    for (const z of upperZ) {
      addPane(group, 0.86, 0.74, new THREE.Vector3(side * 1.205, 2.72, z - 0.12), rotY, glass);
    }
    const roundelTex = cachedTexture('bus-roundel', () =>
      makeRoundelTexture({ ringColor: hex(BUS_TRIM), barColor: hex(BUS_TRIM), barText: 'BUS', size: 256 })
    );
    const roundel = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 32),
      new THREE.MeshStandardMaterial({ map: roundelTex, transparent: true, roughness: 0.6 })
    );
    roundel.position.set(side * 1.21, 0.78, -3.3);
    roundel.rotation.y = rotY;
    group.add(roundel);
  }
  for (const z of [2.03, 0.98, -0.07, -1.12]) {
    for (const side of [-1, 1] as const) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.6, 0.14), pillarMat);
      pillar.position.set(side * 1.215, 1.47, z);
      group.add(pillar);
    }
  }

  const UPPER_FRONT_TILT = -0.057;
  addPane(group, 2.0, 0.78, new THREE.Vector3(0, 1.28, 3.83), 0, glass);
  addPane(group, 0.98, 0.72, new THREE.Vector3(-0.56, 2.62, 3.593), 0, glass, UPPER_FRONT_TILT);
  addPane(group, 0.98, 0.72, new THREE.Vector3(0.56, 2.62, 3.593), 0, glass, UPPER_FRONT_TILT);
  addPane(group, 1.9, 0.72, new THREE.Vector3(0, 2.72, -3.81), Math.PI, glass);

  const platform = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.35, 0.06), mat(0x1a1114, 0.9));
  platform.position.set(0.62, 1.0, -3.83);
  group.add(platform);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8), trimMat);
  pole.position.set(0.2, 1.0, -3.86);
  group.add(pole);

  const blindTex = cachedTexture(`bus-blind-${targetNodeId}`, () =>
    makeTextTexture(`${targetNodeId}`, { width: 384, height: 112, bg: '#111318', fg: '#fff3c0', fontPx: 84 })
  );
  const blindMat = new THREE.MeshStandardMaterial({
    map: blindTex,
    emissive: 0xfff4b8,
    emissiveMap: blindTex,
    emissiveIntensity: 2.6,
  });
  const blindFrame = new THREE.Mesh(rbox(1.6, 0.3, 0.06, 0.02), darkMat);
  blindFrame.position.set(0, 3.13, 3.575);
  blindFrame.rotation.x = UPPER_FRONT_TILT;
  group.add(blindFrame);
  const blind = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.26), blindMat);
  blind.position.set(0, 3.13, 3.607);
  blind.rotation.x = UPPER_FRONT_TILT;
  group.add(blind);

  const grille = new THREE.Mesh(rbox(0.7, 0.55, 0.08, 0.04), darkMat);
  grille.position.set(0, 0.72, 3.84);
  group.add(grille);
  for (const z of [3.86, -3.85]) {
    const bumper = new THREE.Mesh(rbox(2.3, 0.14, 0.16, 0.04), darkMat);
    bumper.position.set(0, 0.42, z);
    group.add(bumper);
  }

  const headMat = lampMat(LAMP_WARM, 2.8);
  for (const x of [-0.82, 0.82]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 14), headMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(x, 0.72, 3.84);
    group.add(hl);
  }
  const tailMat = lampMat(LAMP_RED, 2.6, 0x3a0705);
  for (const x of [-0.95, 0.95]) {
    const tl = new THREE.Mesh(rbox(0.16, 0.26, 0.04, 0.015), tailMat);
    tl.position.set(x, 0.6, -3.82);
    group.add(tl);
  }

  for (const z of WHEEL_Z) {
    for (const x of [-1.0, 1.0]) addWheel(group, x, z, WHEEL_R, 0.38, tyreMat, hubMat);
  }

  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.7, 8.0), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 1.85;
  hit.userData.vehicleRoot = group;
  group.add(hit);

  return makeHandle(
    group,
    hit,
    'bus',
    targetNodeId,
    {
      tint: [bodyMat],
      tintColor: hover,
      glow: [blindMat, headMat],
    },
    {
      rideOffsetY: 1.7,
      rideForwardLocal: new THREE.Vector3(0, 0, 1),
    }
  );
}

// ---------------------------------------------------------------------------
// UNDERGROUND — a station house set into the building line. Local +Z faces the road;
// the portal opens onto a tiled stairwell descending toward -Z into warm light.
// ---------------------------------------------------------------------------
/** Station house footprint; the origin is the middle of the front facade. */
export const STATION_FOOTPRINT = { width: 6.4, depth: 4.6 } as const;
export const STATION_WALLS = 'station-walls';

export function createUnderground(targetNodeId: number, { hover = 0x6fa8ff }: { hover?: number } = {}): VehicleHandle {
  const group = new THREE.Group();
  group.name = `underground-${targetNodeId}`;

  const W = STATION_FOOTPRINT.width;
  const D = STATION_FOOTPRINT.depth;
  const H = 5.6;
  const OPEN_W = 2.8;
  const OPEN_H = 3.0;

  const facadeMat = mat(0xd9cfbc, 0.85);
  facadeMat.name = STATION_WALLS;
  const tileMat = mat(0xe9e2d2, 0.55);
  const stoneMat = mat(0x8c857a, 0.95);
  const stepMat = mat(0x55514a, 1);
  const railMat = mat(GUNMETAL, 0.45, 0.6);
  const blueMat = mat(TFL_BLUE, 0.6);
  const ceilingMat = mat(0x2a2622, 0.95);
  const roofMat = mat(0x46464b, 0.95);

  const pierW = (W - OPEN_W) / 2;
  for (const sx of [-1, 1] as const) {
    const pier = shadowed(new THREE.Mesh(new THREE.BoxGeometry(pierW, OPEN_H, 0.5), facadeMat), true);
    pier.position.set(sx * (OPEN_W / 2 + pierW / 2), OPEN_H / 2, -0.25);
    group.add(pier);
    const sideWall = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.3, H, D), facadeMat), true);
    sideWall.position.set(sx * (W / 2 - 0.15), H / 2, -D / 2);
    group.add(sideWall);
    const innerWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, D - 0.6), tileMat);
    innerWall.position.set(sx * (OPEN_W / 2 + 0.1), 1.0, -D / 2 - 0.2);
    group.add(innerWall);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 10), railMat);
    rail.rotation.x = Math.PI / 2 - 0.34;
    rail.position.set(sx * (OPEN_W / 2 - 0.2), 0.55, -2.3);
    group.add(rail);
  }
  const lintel = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W, H - OPEN_H, 0.5), facadeMat), true);
  lintel.position.set(0, OPEN_H + (H - OPEN_H) / 2, -0.25);
  group.add(lintel);
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.3), facadeMat);
  back.position.set(0, H / 2, -D + 0.15);
  group.add(back);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, D), roofMat);
  roof.position.set(0, H + 0.15, -D / 2);
  group.add(roof);
  const cornice = new THREE.Mesh(rbox(W + 0.3, 0.25, D + 0.3, 0.05), mat(0xf1eadb, 0.8));
  cornice.position.set(0, H + 0.05, -D / 2);
  group.add(cornice);
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(OPEN_W, 0.1, D - 0.5), ceilingMat);
  ceiling.position.set(0, OPEN_H - 0.05, -D / 2 - 0.25);
  group.add(ceiling);

  const threshold = new THREE.Mesh(new THREE.BoxGeometry(OPEN_W + 1.2, 0.16, 1.6), stoneMat);
  threshold.position.set(0, 0.08, 0.4);
  threshold.receiveShadow = true;
  group.add(threshold);
  const landing = new THREE.Mesh(new THREE.BoxGeometry(OPEN_W, 0.16, 0.8), stoneMat);
  landing.position.set(0, 0.08, -0.4);
  group.add(landing);
  for (let i = 0; i < 7; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(OPEN_W - 0.1, 0.18, 0.45), stepMat);
    step.position.set(0, 0.0 - i * 0.2, -1.0 - i * 0.45);
    group.add(step);
  }

  const innerGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(OPEN_W, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x1a140e, emissive: 0xffc27a, emissiveIntensity: 2.4 })
  );
  innerGlow.position.set(0, -0.2, -D + 0.35);
  group.add(innerGlow);
  const glowLight = new THREE.PointLight(0xffb56a, 8, 7, 1.8);
  glowLight.position.set(0, 1.2, -2.4);
  group.add(glowLight);

  const signTex = cachedTexture('underground-entry-sign', () =>
    makeTextTexture('UNDERGROUND', { width: 512, height: 128, bg: hex(TFL_BLUE), fg: '#ffffff', fontPx: 74 })
  );
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0xffffff,
    emissiveMap: signTex,
    emissiveIntensity: 1.5,
  });
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(OPEN_W + 1.0, 0.7, 0.2), blueMat);
  signBox.position.set(0, OPEN_H + 0.75, 0.1);
  group.add(signBox);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(OPEN_W + 0.8, 0.56), signMat);
  face.position.set(0, OPEN_H + 0.75, 0.205);
  group.add(face);
  const redBand = new THREE.Mesh(new THREE.BoxGeometry(OPEN_W + 1.04, 0.08, 0.22), mat(TFL_RED, 0.6));
  redBand.position.set(0, OPEN_H + 0.35, 0.1);
  group.add(redBand);
  const canopy = shadowed(new THREE.Mesh(rbox(OPEN_W + 1.6, 0.12, 1.1, 0.04), railMat));
  canopy.position.set(0, OPEN_H + 0.1, 0.5);
  group.add(canopy);

  // Kerbside roundel, turned to face along the street so it reads from the junction.
  const totem = new THREE.Group();
  totem.position.set(W / 2 - 0.3, 0, 2.0);
  totem.rotation.y = Math.PI / 2;
  const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.5, 12), mat(GUNMETAL, 0.5, 0.6)));
  pole.position.y = 1.75;
  totem.add(pole);
  const roundelTex = cachedTexture('underground-roundel', () =>
    makeRoundelTexture({ ringColor: hex(TFL_RED), barColor: hex(TFL_BLUE), barText: 'UNDERGROUND' })
  );
  const roundelMat = new THREE.MeshStandardMaterial({
    map: roundelTex,
    emissive: 0xffffff,
    emissiveMap: roundelTex,
    emissiveIntensity: 0.35,
    transparent: true,
  });
  const roundelGeo = new THREE.CircleGeometry(0.7, 48);
  for (const flip of [0, Math.PI]) {
    const roundel = new THREE.Mesh(roundelGeo, roundelMat);
    roundel.position.set(0, 3.7, flip === 0 ? 0.01 : -0.01);
    roundel.rotation.y = flip;
    totem.add(roundel);
  }
  group.add(totem);

  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.4, H + 0.6, D + 1.6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.set(0, H / 2, -D / 2 + 0.6);
  hit.userData.vehicleRoot = group;
  group.add(hit);

  return makeHandle(
    group,
    hit,
    'underground',
    targetNodeId,
    {
      tint: [facadeMat, blueMat],
      tintColor: hover,
      glow: [signMat, innerGlow.material as Mat],
    },
    {
      rideOffsetY: 0.4,
      // Stairs descend toward local -Z, so the ride forward direction in local space is -Z.
      rideForwardLocal: new THREE.Vector3(0, 0, -1),
    }
  );
}

// ---------------------------------------------------------------------------
// RIVER — a Thames clipper: rounded hull, cream cabin with panes, deck rails, life rings.
// ---------------------------------------------------------------------------
export function createFerry(
  targetNodeId: number,
  {
    hull: hullColor = 0x1f3550,
    keel = 0x121c2a,
    cabin: cabinColor = 0xf2eadb,
    roof: roofColor = BUS_BODY,
    hover = 0x7fd0ff,
  }: FerryPaint = {}
): VehicleHandle {
  const group = new THREE.Group();
  group.name = `ferry-${targetNodeId}`;

  const hullMat = mat(hullColor, 0.55, 0.1);
  const hullDark = mat(keel, 0.7);
  const deckMat = mat(0x8b6b3f, 0.8);
  const cabinMat = mat(cabinColor, 0.5);
  const railMat = mat(CHROME, 0.35, 0.7);
  const windowMat = new THREE.MeshStandardMaterial({
    color: GLASS,
    emissive: 0xfff3b8,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });

  const hull = shadowed(new THREE.Mesh(rbox(3.2, 0.95, 7.2, 0.3), hullMat));
  hull.position.y = 0.42;
  group.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.8, 4), hullMat);
  bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
  bow.position.set(0, 0.42, 4.2);
  bow.scale.set(1, 1, 0.6);
  group.add(bow);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 7.3), hullDark);
  trim.position.y = 0.12;
  group.add(trim);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.06, 7.0), deckMat);
  deck.position.y = 0.92;
  group.add(deck);

  const cabin = shadowed(new THREE.Mesh(rbox(2.4, 1.2, 3.6, 0.14), cabinMat));
  cabin.position.set(0, 1.55, -0.6);
  group.add(cabin);
  const roof = new THREE.Mesh(rbox(2.6, 0.16, 3.9, 0.06), mat(roofColor, 0.7));
  roof.position.set(0, 2.22, -0.6);
  group.add(roof);
  for (const side of [-1, 1] as const) {
    const rotY = side === 1 ? -Math.PI / 2 : Math.PI / 2;
    for (const z of [0.4, -0.6, -1.6]) {
      addPane(group, 0.7, 0.5, new THREE.Vector3(side * 1.21, 1.65, z), rotY, windowMat);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 20), mat(0xff6a1a, 0.7));
    ring.position.set(side * 1.25, 1.35, 1.1);
    ring.rotation.y = Math.PI / 2;
    group.add(ring);
  }
  addPane(group, 1.9, 0.55, new THREE.Vector3(0, 1.65, 1.21), 0, windowMat, -0.15);

  for (const side of [-1, 1] as const) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 6.4, 8), railMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(side * 1.42, 1.5, 0.1);
    group.add(rail);
    for (const z of [-2.9, -1.4, 0.1, 1.6, 3.1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), railMat);
      post.position.set(side * 1.42, 1.22, z);
      group.add(post);
    }
  }

  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.8, 12), hullDark);
  funnel.position.set(0, 2.6, -1.6);
  group.add(funnel);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8), railMat);
  mast.position.set(0, 3.0, 0.6);
  group.add(mast);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.3),
    new THREE.MeshStandardMaterial({ color: BUS_BODY, side: THREE.DoubleSide })
  );
  flag.position.set(0.35, 3.5, 0.6);
  group.add(flag);

  const headlamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), lampMat(LAMP_WARM, 2.8));
  headlamp.position.set(0, 1.15, 4.4);
  group.add(headlamp);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.6, 8.4), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 1.4;
  hit.userData.vehicleRoot = group;
  group.add(hit);

  return makeHandle(
    group,
    hit,
    'river',
    targetNodeId,
    {
      tint: [cabinMat, hullMat],
      tintColor: hover,
      glow: [windowMat, headlamp.material as Mat],
    },
    {
      rideOffsetY: 1.8,
      rideForwardLocal: new THREE.Vector3(0, 0, 1),
    }
  );
}

// Backlit route and rear details face the player as they look across the square.
// They share the vehicle's lifetime, including its visibility during a ride.
export function addEveningDetails({ group, kind, targetNodeId }: VehicleHandle, plateText: string) {
  if (kind !== 'bus' && kind !== 'taxi') return;
  const bus = kind === 'bus';
  const rear = bus ? -3.91 : -2.37;
  const width = bus ? 2.4 : 1.9;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 1.4, bus ? 8.8 : 5.6),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          vec2 edge = smoothstep(vec2(.23,.29),vec2(.5),abs(vUv-.5));
          gl_FragColor = vec4(.003,.003,.007,.89*(1.-edge.x)*(1.-edge.y));
        }`,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.082;
  shadow.renderOrder = 1;
  group.add(shadow);
  const red = lampMat(LAMP_RED, 4);
  const trim = mat(GUNMETAL, 0.45);
  for (const side of [-1, 1]) {
    const lamp = new THREE.Mesh(rbox(0.2, 0.1, 0.055, 0.02), red);
    lamp.position.set(side * width * 0.37, 0.73, rear);
    group.add(lamp);
  }
  const plate = cachedTexture(`plate-${plateText}`, () =>
    makeTextTexture(plateText, {
      width: 256,
      height: 64,
      bg: '#ffbf3e',
      fg: '#221d28',
      fontPx: 50,
    })
  );
  const registration = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), new THREE.MeshBasicMaterial({ map: plate }));
  registration.position.set(bus ? -0.48 : 0, 0.56, rear - 0.01);
  registration.rotation.y = Math.PI;
  group.add(registration);
  if (!bus) return;
  const route = cachedTexture(`bus-evening-${targetNodeId}`, () =>
    makeTextTexture(String(targetNodeId), {
      width: 256,
      height: 128,
      bg: '#121219',
      fg: '#ffe6af',
      fontPx: 105,
    })
  );
  const blind = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.42), new THREE.MeshBasicMaterial({ map: route }));
  blind.position.set(-0.51, 1.38, rear);
  blind.rotation.y = Math.PI;
  group.add(blind);
  for (let i = 0; i < 4; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.035, 0.04), trim);
    bar.position.set(-0.5, 0.88 + i * 0.065, rear);
    group.add(bar);
  }
  const divider = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.8, 0.04), trim);
  divider.position.set(0, 2.72, -3.84);
  group.add(divider);
}

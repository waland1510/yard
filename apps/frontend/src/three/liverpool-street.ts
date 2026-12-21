import * as THREE from 'three';
import { brickwork } from './baker-textures';
import { makePavingTexture, makeTextTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { landmarkDetails } from './landmark-details';
import { departureBoard, eveningClouds, fanlight, platformMist } from './liverpool-art';
import { liverpoolTrains } from './liverpool-trains';
import { wetSquare } from './station-square';
import { stationClock } from './station-textures';
import { streetCrowd } from './street-crowd';

export const LIVERPOOL_YAW = (-3 * Math.PI) / 4;

export function buildLiverpoolStreet() {
  const group = new THREE.Group();
  group.name = 'liverpool-street';
  group.rotation.y = LIVERPOOL_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { block, round, cube, addTo } = landmarkDetails();
  const brick = brickwork();
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
  brick.repeat.set(1.35, 3.69);
  const masonry = new THREE.MeshStandardMaterial({ map: brick, bumpMap: brick, bumpScale: 0.04, emissive: 0x310e09 });
  const terra = new THREE.MeshStandardMaterial({ color: 0xa4472e });
  const cream = new THREE.MeshStandardMaterial({ color: 0xe6bf8b, emissive: 0x28150b });
  const roof = new THREE.MeshStandardMaterial({ color: 0x253248, roughness: 0.38 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x0f3f3d, metalness: 0.36, roughness: 0.43 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xe69936, emissive: 0x703609, metalness: 0.43 });
  const shadow = new THREE.MeshStandardMaterial({ color: 0x111628 });
  const bulbs = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 2.51, 0.73) });
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.66, 0.74, 0.22) });
  const sphere = new THREE.SphereGeometry(1, 10, 8);
  const disk = new THREE.CircleGeometry(1, 64);
  const plane = new THREE.PlaneGeometry();
  const glass = fanlight(),
    clock = stationClock(),
    board = departureBoard();
  const title = makeTextTexture('LIVERPOOL STREET', {
    width: 1536,
    height: 152,
    fontFamily: 'Georgia, serif',
    bg: '#063534',
    fg: '#ffedbb',
    fontPx: 114,
  });
  const textures = [brick, glass, clock, board, title];
  const departures = new THREE.MeshBasicMaterial({ map: board });
  const arch = new THREE.Shape();
  arch.moveTo(-0.5, 0);
  arch.lineTo(-0.5, 1.5);
  arch.absarc(0, 1.5, 0.5, Math.PI, 0, true);
  arch.lineTo(0.5, 0);
  const sash = new THREE.ShapeGeometry(arch);

  // A single broad glazed span over two open platforms. The ironwork stands proud of the glass.
  const fan = new THREE.Mesh(
    new THREE.CircleGeometry(9.94, 80, 0, Math.PI),
    new THREE.MeshBasicMaterial({ map: glass })
  );
  const uv = fan.geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 2 - 1);
  fan.position.set(0, 9.29, -28);
  fan.name = 'liverpool-fanlight';
  group.add(fan);
  const ring = new THREE.TorusGeometry(1, 0.023, 6, 64, Math.PI);
  for (const radius of [4.36, 7.6, 9.42, 10.03]) {
    block(iron, 0, 9.29, -27.79, radius, radius, radius, 0, ring);
  }
  const trim = new THREE.TorusGeometry(10.32, 0.17, 8, 64, Math.PI);
  block(cream, 0, 9.29, -27.76, 1, 1, 1, 0, trim);
  for (let i = 0; i <= 22; i++) {
    const a = (i * Math.PI) / 22;
    const x = Math.cos(a),
      y = Math.sin(a);
    block(iron, 4.93 * x, 9.29 + 4.93 * y, -27.64, 9.85, i % 2 ? 0.091 : 0.17, 0.24, 0, cube, a);
    block(bulbs, 9.78 * x, 9.29 + 9.78 * y, -27.46, 0.078, 0.078, 0.068, 0, sphere);
  }
  for (let i = -9; i <= 9; i++) {
    block(iron, i, 9.27, -27.48, 0.085, 0.61, 0.12);
  }
  block(iron, 0, 9.29, -27.58, 20.6, 0.41, 0.74);
  block(brass, 0, 9.54, -27.37, 20.7, 0.09, 0.81);
  for (const [r, z, mat] of [
    [2.41, -27.27, iron],
    [2.2, -27.18, brass],
    [2.03, -27.09, shadow],
    [1.87, -27, new THREE.MeshBasicMaterial({ map: clock })],
  ] as const) {
    block(mat, 0, 12.95, z, r, r, 1, 0, disk);
  }
  block(brass, 0, 19.95, -28, 0.1, 1.03, 0.1, 0, round);
  block(brass, 0, 20.57, -28, 0.27, 0.27, 0.27, 0, sphere);

  // Repeating cast-iron arches and strips of light recede along the train shed.
  const tunnel = new THREE.MeshBasicMaterial({ color: 0x111524, fog: false });
  block(tunnel, 0, 5.02, -47.9, 34, 10, 0.55);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = side * (1 + i * 1.85);
      block(iron, x, 1.73, -47.47, 1.8, 2.81, 1, 0, sash);
      block(glow, x, 1.92, -47.38, 1.42, 2.66, 1, 0, sash);
      block(tunnel, x, 4.57, -47.25, 0.109, 5.54, 0.18);
      for (const level of [2.87, 4.19, 5.5, 6.49]) block(tunnel, x, level, -47.21, 1.63, 0.108, 0.13);
    }
    block(iron, side * 1.92, 4.71, -37, 0.24, 7.71, 0.24);
    block(iron, side * 2.74, 7.2, -37, 2.74, 0.17, 0.2, 0, cube, 0.84 * side);
    block(bulbs, side * 1.92, 5.68, -36.79, 0.144, 0.22, 0.144, 0, sphere);
  }
  block(roof, 0, 1.11, -40.17, 5.3, 0.42, 14.1);
  block(iron, 0, 1.51, -33.04, 5.42, 0.34, 0.22);
  block(roof, 0, 9.32, -38.2, 33, 0.44, 20.4);
  block(roof, 0, 0.47, -35.61, 32, 0.9, 24.37);
  for (let i = 0; i < 6; i++) {
    const z = -28.6 - i * 3.48;
    const edge = 10.29 + Math.max(0, -z - 32) * 0.42;
    block(iron, 0, 8.65, z, 2 * edge + 0.46, 0.45, 0.31);
    for (const side of [-1, 1]) {
      block(iron, side * edge, 4.71, z, 0.36, 8.9, 0.42);
      block(iron, side * (edge - 1.82), 7.34, z, 4.47, 0.24, 0.31, 0, cube, -side * 0.67);
      block(bulbs, side * 5.79, 8.34, z, 4.37, 0.114, 0.23);
    }
  }
  for (let i = 0; i < 6; i++) block(cream, 0, 0.1 + i * 0.146, -22.96 - i * 0.22, 19.84, 0.161, 3.31 - i * 0.44);
  block(brass, 0, 0.86, -23.45, 19.78, 0.086, 0.17);
  const trains = liverpoolTrains(group);

  // A projecting canopy carries the name and hanging platform signs.
  block(iron, 0, 8.71, -25.78, 20.3, 0.36, 5.29);
  block(iron, 0, 8.01, -23.23, 20.21, 1.71, 0.53);
  block(
    new THREE.MeshBasicMaterial({ map: title, color: new THREE.Color().setScalar(1.67) }),
    0,
    8.02,
    -22.92,
    15.52,
    1.56,
    1,
    0,
    plane
  );
  for (const y of [7.19, 8.89]) block(brass, 0, y, -22.91, 20.34, 0.094, 0.24);
  for (let i = -22; i <= 22; i++) block(bulbs, i * 0.44, 7.03, -23.03, 0.064, 0.064, 0.07, 0, sphere);

  const cap = new THREE.CylinderGeometry(1.69, 4.02, 3.65, 4).rotateY(Math.PI / 4);
  for (const side of [-1, 1]) {
    const x = side * 12.91;
    const number = makeTextTexture(side < 0 ? '6' : '4', {
      width: 128,
      height: 128,
      fontPx: 93,
      bg: '#062725',
      fg: '#ffe3a4',
      border: '#e7b969',
    });
    textures.push(number);
    block(iron, side * 6.41, 6.73, -25, 0.094, 0.89, 0.1);
    block(new THREE.MeshBasicMaterial({ map: number }), side * 6.41, 6.07, -24.95, 1.28, 1.28, 1, 0, plane);
    block(iron, side * 9.15, 3.76, -23.76, 0.21, 7.4, 0.21, 0, round);
    block(iron, side * 8.32, 6.38, -23.76, 2.43, 0.16, 0.17, 0, cube, -side * 0.79);
    block(brass, side * 9.15, 1.41, -23.76, 0.36, 0.96, 0.36, 0, round);

    // Red brick pavilions, arched sash windows, pale string courses and steep slate roofs.
    block(masonry, x, 8.55, -31, 6.06, 17.1, 8.4);
    for (const level of [1.08, 5.43, 8.94, 13.35, 16.67, 17.13]) {
      block(cream, x, level, -31, 6.46, 0.216, 8.82);
    }
    for (const dx of [-2.78, 2.78]) {
      block(terra, x + dx, 8.8, -26.71, 0.44, 16.77, 0.41);
      for (let i = 0; i < 26; i++) block(cream, x + dx, 1.26 + i * 0.604, -26.54, 0.49, 0.123, 0.22);
      block(masonry, x + dx, 17.46, -27.34, 0.72, 2.42, 0.81);
      block(cream, x + dx, 18.67, -27.34, 0.92, 0.21, 1);
      block(brass, x + dx, 18.99, -27.34, 0.18, 0.43, 0.18, 0, sphere);
    }
    for (const dx of [-1.58, 0, 1.58]) {
      for (const [y, h] of [
        [1.32, 3.54],
        [9.34, 3.45],
        [13.76, 2.46],
      ]) {
        block(cream, x + dx, y, -26.69, 1.38, h * 0.5, 1, 0, sash);
        block(shadow, x + dx, y, -26.62, 1.15, h * 0.47, 1, 0, sash);
        block(glow, x + dx, y + 0.09, -26.56, 0.951, h * 0.432, 1, 0, sash);
        block(iron, x + dx, y + h * 0.43, -26.49, 0.065, h * 0.87, 0.11);
        for (const dy of [0.32, 0.63]) block(iron, x + dx, y + h * dy, -26.49, 1, 0.081, 0.11);
        block(cream, x + dx, y, -26.56, 1.45, 0.17, 0.32);
      }
    }
    block(iron, x, 7.2, -26.58, 5.18, 2.88, 0.52);
    block(departures, x, 7.2, -26.27, 4.95, 2.56, 1, 0, plane);
    block(roof, x, 19.04, -31, 1, 1, 1, 0, cap);
    block(iron, x, 20.9, -31, 2.62, 0.26, 2.62);
    block(brass, x, 21.78, -31, 0.081, 1.68, 0.081, 0, round);
    block(brass, x, 22.68, -31, 0.21, 0.21, 0.21, 0, sphere);
    const wash = new THREE.PointLight(0xff993e, 54, 8);
    wash.position.set(x, 4.1, -24.01);
    group.add(wash);
  }
  addTo(group);

  const paving = new THREE.PlaneGeometry(30, 30);
  const tiles = paving.getAttribute('uv');
  for (let i = 0; i < tiles.count; i++) tiles.setXY(i, tiles.getX(i) * 7.5, tiles.getY(i) * 7.5);
  const plaza = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.37, color: 0x817489 })
  );
  plaza.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  plaza.position.set(0, 0.055, -22.5 * Math.SQRT2);
  plaza.receiveShadow = true;
  group.add(plaza);
  const reflections = wetSquare(glass, 24);
  const mist = platformMist(trains.puff);
  const clouds = eveningClouds();
  group.add(clouds);
  group.add(reflections.mesh, mist);
  const rush = streetCrowd(group, {
    seed: 159,
    count: 64,
    luggage: true,
    path(x, lane) {
      const arc = Math.hypot(x, 5.43);
      return { depth: 7.65 + arc + lane * 1.09, slope: x / arc };
    },
  });
  function tick(t: number) {
    if (reduced) return;
    const seconds = performance.now() / 1000;
    trains.tick(seconds);
    clouds.material.uniforms.time.value = t;
    mist.material.uniforms.time.value = t;
    reflections.time.value = t;
    rush(t * 1.31);
  }
  tick(0);
  return {
    group,
    tick,
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}

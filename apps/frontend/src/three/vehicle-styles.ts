import * as THREE from 'three';
import type { VehicleStyleId } from '../core/wardrobe';
import { brickwork } from './brickwork';
import { makeTextTexture, paintTexture } from './canvas-textures';
import {
  addPane,
  cachedTexture,
  chromeMat,
  lampMat,
  type Mat,
  mat,
  paintMat,
  rbox,
  type VehicleHandle,
  type VehicleKind,
} from './vehicle-kit';
import { createBus, createFerry, createTaxi, createUnderground, STATION_FOOTPRINT, STATION_WALLS } from './vehicles';

type Tailor = (targetNodeId: number) => VehicleHandle;

const TWINKLE = { slow: 1.7, low: 0.45, high: 1.7 };
const SIDES = [-1, 1] as const;

function put(
  { group }: VehicleHandle,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  at: readonly [number, number, number],
  turn: readonly [number, number, number] = [0, 0, 0]
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  group.add(mesh);
  return mesh;
}

function unionJack(): THREE.Texture {
  return cachedTexture('union-jack', () =>
    paintTexture(512, 256, (ctx) => {
      const [w, h] = [512, 256];
      const line = (color: string, width: number, from: readonly number[], to: readonly number[]) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(from[0], from[1]);
        ctx.lineTo(to[0], to[1]);
        ctx.stroke();
      };
      ctx.fillStyle = '#16285c';
      ctx.fillRect(0, 0, w, h);
      for (const [a, b] of [
        [
          [0, 0],
          [w, h],
        ],
        [
          [0, h],
          [w, 0],
        ],
      ]) {
        line('#f6f3ea', 50, a, b);
        line('#c8202c', 18, a, b);
      }
      for (const [color, thick] of [
        ['#f6f3ea', 84],
        ['#c8202c', 50],
      ] as const) {
        line(color, thick, [w / 2, 0], [w / 2, h]);
        line(color, thick, [0, h / 2], [w, h / 2]);
      }
    })
  );
}

function blackCab(target: number): VehicleHandle {
  const cab = createTaxi(target, { body: 0x101218, hover: 0x3a2c12 });
  const chrome = chromeMat();
  for (const side of SIDES) put(cab, rbox(0.02, 0.035, 3.7, 0.008), chrome, [side * 0.952, 1.04, -0.15]);
  put(cab, rbox(0.98, 0.32, 0.04, 0.02), chrome, [0, 0.7, 2.25]);
  return cab;
}

function unionJackCab(target: number): VehicleHandle {
  const cab = createTaxi(target, { body: 0x16285c, hover: 0x20408c });
  const flag = paintMat(0xffffff, 0.05);
  flag.map = unionJack();
  put(cab, new THREE.PlaneGeometry(1.5, 1.42), flag, [0, 1.765, -0.55], [-Math.PI / 2, 0, Math.PI / 2]);
  put(cab, new THREE.PlaneGeometry(1.6, 0.98), flag, [0, 1.098, 1.45], [-Math.PI / 2 + 0.06, 0, 0]);
  for (const side of SIDES) {
    put(cab, new THREE.PlaneGeometry(1.9, 0.56), flag, [side * 0.953, 0.77, -0.02], [0, (side * Math.PI) / 2, 0]);
  }
  put(cab, new THREE.PlaneGeometry(1.5, 0.34), flag, [0, 0.93, -2.226], [0, Math.PI, 0]);
  return cab;
}

function blackoutNet(): THREE.Texture {
  return cachedTexture('blackout-net', () =>
    paintTexture(128, 128, (ctx) => {
      ctx.clearRect(0, 0, 128, 128);
      ctx.strokeStyle = '#d9d2b4';
      ctx.lineWidth = 3;
      for (let i = -128; i < 256; i += 16) {
        for (const lean of [128, -128]) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i + lean, 128);
          ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.moveTo(64, 34);
      ctx.lineTo(94, 64);
      ctx.lineTo(64, 94);
      ctx.lineTo(34, 64);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeRect(36, 36, 56, 56);
    })
  );
}

function wartimePoster(): THREE.Texture {
  return cachedTexture('wartime-poster', () =>
    paintTexture(1024, 128, (ctx) => {
      ctx.fillStyle = '#f1e3bd';
      ctx.fillRect(0, 0, 1024, 128);
      ctx.fillStyle = '#a5201c';
      ctx.fillRect(0, 0, 1024, 12);
      ctx.fillRect(0, 116, 1024, 12);
      ctx.fillStyle = '#23262d';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 74px "Arial Black", Helvetica, Arial, sans-serif';
      ctx.fillText('CARELESS TALK COSTS TAXIS', 512, 68, 980);
    })
  );
}

function wartimeBus(target: number): VehicleHandle {
  const bus = createBus(target, { body: 0x566049, trim: 0xe9e4d2, pillar: 0x3c4433, hover: 0x66704a });
  const net = mat(0xffffff, 0.95);
  Object.assign(net, { map: blackoutNet(), transparent: true, depthWrite: false });
  for (const side of SIDES) {
    const turn = (side * Math.PI) / 2;
    for (const z of [2.55, 1.5, 0.45, -0.6, -1.65]) {
      addPane(bus.group, 0.86, 0.6, new THREE.Vector3(side * 1.212, 1.47, z), turn, net);
    }
    for (const z of [2.63, 1.58, 0.53, -0.52, -1.57, -2.62]) {
      addPane(bus.group, 0.86, 0.74, new THREE.Vector3(side * 1.212, 2.72, z), turn, net);
    }
  }
  const poster = mat(0xffffff, 0.85);
  poster.map = wartimePoster();
  for (const side of SIDES) {
    put(bus, new THREE.PlaneGeometry(4.6, 0.36), poster, [side * 1.214, 2.1, 0.1], [0, (side * Math.PI) / 2, 0]);
  }
  const white = mat(0xf4f1e6, 0.7);
  const hood = mat(0x14161a, 0.7);
  const slit = lampMat(0xfff0c4, 2.4);
  for (const z of [3.92, -3.91]) put(bus, rbox(2.3, 0.09, 0.05, 0.02), white, [0, 0.42, z]);
  for (const side of SIDES) {
    for (const z of [2.45, -2.35]) {
      const arch = new THREE.RingGeometry(0.6, 0.69, 24, 1, 0, Math.PI);
      put(bus, arch, white, [side * 1.213, 0.52, z], [0, (side * Math.PI) / 2, 0]);
    }
    put(bus, new THREE.CylinderGeometry(0.175, 0.175, 0.05, 18), hood, [side * 0.82, 0.72, 3.88], [Math.PI / 2, 0, 0]);
    put(bus, rbox(0.2, 0.032, 0.02, 0.008), slit, [side * 0.82, 0.73, 3.912]);
  }
  return bus;
}

/** Fairy lights that breathe in turn. The material keeps time, so the bulbs can still be merged. */
function fairyLight(color: number, turn: number): Mat {
  const bulb = lampMat(color, TWINKLE.high * 0.7, color);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return bulb;
  bulb.onBeforeRender = () => {
    const wave = Math.sin(performance.now() * 0.001 * TWINKLE.slow * 2 + (turn * Math.PI * 2) / 3);
    bulb.emissiveIntensity = TWINKLE.low + (TWINKLE.high - TWINKLE.low) * (0.5 + wave / 2) ** 2;
  };
  return bulb;
}

function christmasBus(target: number): VehicleHandle {
  const bus = createBus(target);
  const bulbs = [0xff1408, 0x08d83c, 0xff9a10].map(fairyLight);
  const pine = mat(0x1d5a34, 0.95);
  const snow = mat(0xf5f8ff, 0.9);
  const ribbon = mat(0xe3b341, 0.4, 0.4);
  let lit = 0;
  const swag = (from: THREE.Vector3, to: THREE.Vector3, dips: number, drop: number, turn: number) => {
    const at = (t: number) => {
      const point = from.clone().lerp(to, t);
      point.y -= Math.abs(Math.sin(t * Math.PI * dips)) * drop;
      return point;
    };
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: dips * 6 + 1 }, (_, i) => at(i / (dips * 6))));
    put(bus, new THREE.TubeGeometry(curve, dips * 8, 0.035, 5), pine, [0, 0, 0]);
    const count = dips * 4;
    for (let i = 0; i <= count; i++) {
      const point = at(i / count);
      const out = new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)).multiplyScalar(0.035);
      put(bus, new THREE.SphereGeometry(0.052, 6, 4), bulbs[lit++ % 3], [
        point.x + out.x,
        point.y - 0.02,
        point.z + out.z,
      ]);
    }
  };
  for (const side of SIDES) {
    const x = side * 1.225;
    swag(new THREE.Vector3(x, 3.3, 3.3), new THREE.Vector3(x, 3.3, -3.6), 6, 0.17, (side * Math.PI) / 2);
    swag(new THREE.Vector3(x, 2.14, 3.55), new THREE.Vector3(x, 2.14, -3.7), 6, 0.15, (side * Math.PI) / 2);
  }
  swag(new THREE.Vector3(-1.1, 2.12, 3.72), new THREE.Vector3(1.1, 2.12, 3.72), 2, 0.12, 0);
  swag(new THREE.Vector3(-1.1, 2.2, -3.84), new THREE.Vector3(1.1, 2.2, -3.84), 2, 0.16, Math.PI);

  put(bus, rbox(2.16, 0.13, 6.7, 0.06), snow, [0, 3.48, -0.1]);
  for (let i = 0; i < 9; i++) {
    put(bus, new THREE.SphereGeometry(0.16, 8, 6), snow, [Math.sin(i * 2.4) * 0.8, 3.52, -3 + i * 0.72]).scale.set(
      1.5,
      0.5,
      1.7
    );
  }
  put(bus, new THREE.TorusGeometry(0.3, 0.085, 8, 26), pine, [0, 1.72, 3.87]);
  put(bus, rbox(0.2, 0.1, 0.05, 0.02), ribbon, [0, 1.42, 3.94]);
  put(bus, new THREE.SphereGeometry(0.19, 16, 12), lampMat(0xe00c06, 1.1, 0xc00804), [0, 0.8, 3.92]);
  const antler = mat(0x7a5230, 0.9);
  for (const side of SIDES) {
    const horn = (x: number, y: number, length: number, lean: number) =>
      put(bus, new THREE.CapsuleGeometry(0.035, length, 3, 8), antler, [side * x, y, 3.58], [0, 0, side * lean]);
    horn(1.0, 3.34, 0.36, -0.5);
    horn(1.14, 3.42, 0.2, 0.15);
    horn(0.98, 3.5, 0.14, 0.35);
  }
  return bus;
}

function steamStation(target: number): VehicleHandle {
  const station = createUnderground(target, { hover: 0x7a5a2c });
  const { width: W, depth: D } = STATION_FOOTPRINT;
  const bricks = cachedTexture('steam-age-bricks', () => {
    const texture = paintTexture(512, 512, (ctx) => brickwork(1863, '#8a8272', 26)(ctx, 512));
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  });
  const point = new THREE.Vector3();
  station.group.updateMatrixWorld(true);
  station.group.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || (object.material as THREE.Material).name !== STATION_WALLS) return;
    const walls = object.material as Mat;
    if (!walls.map) {
      walls.map = bricks;
      walls.color.setHex(0xb98f5c);
    }
    const { position, normal, uv } = object.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
      uv.setXY(i, (Math.abs(normal.getX(i)) > 0.5 ? point.z : point.x) / 2.6, point.y / 2.6);
    }
  });

  const stone = mat(0xe6dcc4, 0.85);
  const iron = mat(0x16301f, 0.5, 0.4);
  const gas = lampMat(0xffb84d, 3.2, 0xffe2a8);
  const front = 0.03;
  for (const side of SIDES) {
    for (let i = 0; i < 9; i++) {
      put(station, new THREE.BoxGeometry(i % 2 ? 0.34 : 0.5, 0.3, 0.1), stone, [
        side * (W / 2 - (i % 2 ? 0.17 : 0.25)),
        0.32 + i * 0.6,
        front,
      ]);
    }
    const lamp = side * 2.3;
    put(station, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), iron, [lamp, 2.35, 0.3], [Math.PI / 2, 0, 0]);
    put(station, new THREE.CylinderGeometry(0.13, 0.08, 0.34, 6), gas, [lamp, 2.5, 0.52]);
    put(station, new THREE.ConeGeometry(0.17, 0.15, 6), iron, [lamp, 2.75, 0.52]);
    put(station, new THREE.CylinderGeometry(0.09, 0.07, 0.05, 6), iron, [lamp, 2.31, 0.52]);
  }
  const arch = new THREE.Shape();
  arch.absarc(0, 0, 1.62, 0, Math.PI, false);
  arch.absarc(0, 0, 1.4, Math.PI, 0, true);
  put(
    station,
    new THREE.ExtrudeGeometry(arch, { depth: 0.1, bevelEnabled: false, curveSegments: 20 }),
    stone,
    [0, 4.05, 0]
  );
  const fan = new THREE.CircleGeometry(1.4, 24, 0, Math.PI);
  put(station, fan, mat(0x1b2a22, 0.4), [0, 4.05, 0.012]);

  const enamel = cachedTexture('steam-age-sign', () =>
    paintTexture(1024, 160, (ctx) => {
      ctx.fillStyle = '#16402a';
      ctx.fillRect(0, 0, 1024, 160);
      ctx.strokeStyle = '#e6c063';
      ctx.lineWidth = 7;
      ctx.strokeRect(10, 10, 1004, 140);
      ctx.fillStyle = '#fbefcf';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 100px Georgia, "Times New Roman", serif';
      ctx.fillText('UNDERGROUND', 512, 84, 960);
    })
  );
  const sign = new THREE.MeshStandardMaterial({
    map: enamel,
    emissive: 0xffffff,
    emissiveMap: enamel,
    emissiveIntensity: 0.8,
  });
  put(station, new THREE.BoxGeometry(3.86, 0.76, 0.2), iron, [0, 3.75, 0.11]);
  put(station, new THREE.PlaneGeometry(3.84, 0.72), sign, [0, 3.75, 0.215]);
  const opened = cachedTexture('steam-age-date', () =>
    makeTextTexture('EST. 1863', {
      width: 384,
      height: 128,
      bg: '#1b2a22',
      fg: '#f0dca6',
      fontPx: 66,
      fontFamily: 'Georgia, serif',
    })
  );
  put(
    station,
    new THREE.PlaneGeometry(1.35, 0.45),
    new THREE.MeshStandardMaterial({ map: opened, emissive: 0xffffff, emissiveMap: opened, emissiveIntensity: 0.6 }),
    [0, 4.62, 0.03]
  );

  const steam = new THREE.MeshStandardMaterial({
    color: 0xf3efe6,
    roughness: 1,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const drift = (x: number, y: number, z: number, size: number) =>
    put(station, new THREE.SphereGeometry(size, 14, 10), steam, [x, y, z]).scale.set(1.35, 0.8, 1);
  for (let i = 0; i < 9; i++) {
    drift(Math.sin(i * 2.1) * 0.95, 2.75 - (i % 3) * 0.22, -0.5 + (i % 4) * 0.2, 0.3 + (i % 3) * 0.1);
  }
  const pots = mat(0xa5522f, 0.9);
  for (const x of [-0.32, 0, 0.32]) {
    put(station, new THREE.CylinderGeometry(0.1, 0.13, 0.2, 10), pots, [-W / 2 + 1 + x, 5.8, -D + 1]);
  }
  return station;
}

function royalStandard(): THREE.Texture {
  return cachedTexture('royal-crest', () =>
    paintTexture(256, 256, (ctx) => {
      ctx.fillStyle = '#7c1220';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#f0c04a';
      ctx.beginPath();
      ctx.moveTo(44, 190);
      for (const [x, y] of [
        [28, 76],
        [84, 124],
        [128, 46],
        [172, 124],
        [228, 76],
        [212, 190],
      ]) {
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(44, 200, 168, 20);
    })
  );
}

function royalBarge(target: number): VehicleHandle {
  const barge = createFerry(target, {
    hull: 0x8a1524,
    keel: 0xb98a2c,
    cabin: 0xf7efdc,
    roof: 0x8a1524,
    hover: 0x7a1c22,
  });
  const gilt = mat(0xf0c04a, 0.3, 0.65);
  const crimson = mat(0xa81d2e, 0.6);
  put(barge, rbox(3.28, 0.09, 7.26, 0.04), gilt, [0, 0.86, 0]);
  for (const side of SIDES) {
    for (let i = 0; i < 8; i++) {
      const z = -3 + i * 0.85;
      put(barge, new THREE.TorusGeometry(0.16, 0.035, 6, 16), gilt, [side * 1.62, 0.52, z], [0, Math.PI / 2, 0]);
    }
    for (let i = 0; i < 9; i++) {
      put(
        barge,
        new THREE.ConeGeometry(0.12, 0.2, 4),
        i % 2 ? gilt : crimson,
        [side * 1.27, 2.05, -2.36 + i * 0.44],
        [Math.PI, 0, 0]
      );
    }
    for (const z of [1.28, -2.48])
      put(barge, new THREE.CylinderGeometry(0.05, 0.05, 1.25, 10), gilt, [side * 1.24, 1.55, z]);
  }
  for (const [y, size] of [
    [2.34, 0.34],
    [2.5, 0.24],
    [2.64, 0.13],
  ]) {
    put(barge, new THREE.SphereGeometry(size, 16, 10), gilt, [0, y, -0.1]);
  }
  const crest = mat(0xffffff, 0.6);
  crest.map = royalStandard();
  crest.side = THREE.DoubleSide;
  put(barge, new THREE.PlaneGeometry(0.86, 0.52), crest, [0.45, 3.5, 0.61]);
  return barge;
}

export const VEHICLE_TAILORS: Record<VehicleKind, Partial<Record<VehicleStyleId, Tailor>>> = {
  taxi: { black: blackCab, jack: unionJackCab },
  bus: { wartime: wartimeBus, christmas: christmasBus },
  underground: { steam: steamStation },
  river: { barge: royalBarge },
};

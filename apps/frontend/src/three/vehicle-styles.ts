import * as THREE from 'three';
import type { VehicleStyleId } from '../core/wardrobe';
import { paintTexture } from './canvas-textures';
import { createUnderground, STATION_FOOTPRINT, stationSign } from './station-house';
import { createFerry, FERRY_HULL } from './vehicle-boats';
import { BUS_BODY, BUS_FLANK_PANES, createBus } from './vehicle-bus';
import {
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
import { every, type Outline, rectangle, type ShellFace } from './vehicle-shell';
import { createTaxi, TAXI_BODY, TAXI_CABIN } from './vehicle-taxi';

type Tailor = (targetNodeId: number, fine: boolean) => VehicleHandle;

const TWINKLE = { slow: 1.7, low: 0.45, high: 1.7 };
const SIDES = [-1, 1] as const;
const FLANKS = ['left', 'right'] as const;

function add({ group }: VehicleHandle, geometry: THREE.BufferGeometry, material: THREE.Material) {
  const mesh = new THREE.Mesh(geometry, material);
  group.add(mesh);
  return mesh;
}

function put(
  vehicle: VehicleHandle,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  at: readonly [number, number, number],
  turn: readonly [number, number, number] = [0, 0, 0]
) {
  const mesh = add(vehicle, geometry, material);
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  return mesh;
}

function hang(vehicle: VehicleHandle, geometry: THREE.BufferGeometry, material: THREE.Material, place: THREE.Matrix4) {
  return add(vehicle, geometry.applyMatrix4(place), material);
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

const FLANK_FLAG = { from: -0.94, to: 0.86, low: 0.36, high: 0.93 };

function blackCab(target: number, fine: boolean): VehicleHandle {
  const chrome = chromeMat();
  const cab = createTaxi(target, { body: 0x101218, hover: 0x3a2c12 }, fine);
  for (const face of FLANKS) {
    const strip = every(-0.9, 0.9, 0.45).map((z): [number, number] => [z, 0.56]);
    add(cab, TAXI_BODY.bead(face, strip, 0.014, { sides: 4 }), chrome);
  }
  for (const x of [-0.34, 0.34]) {
    hang(cab, rbox(0.03, 0.1, 0.05, 0.012), chrome, TAXI_BODY.seat('rear', x, 0.5, 0.09));
  }
  return cab;
}

function unionJackCab(target: number, fine: boolean): VehicleHandle {
  const flag = paintMat(0xffffff, 0.05);
  flag.map = unionJack();
  const rings = fine ? 4 : 2;
  const { from, to, low, high } = FLANK_FLAG;
  const cab = createTaxi(target, { body: 0x16285c, hover: 0x20408c }, fine);
  const roof = TAXI_CABIN.patch('top', rectangle(-0.62, -1.62, 0.62, 0.42), 0.007, rings);
  const { uv } = roof.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
  add(cab, roof, flag);
  add(cab, TAXI_BODY.patch('top', rectangle(-0.58, 1.16, 0.58, 2.02), 0.007, rings), flag);
  add(cab, TAXI_BODY.patch('rear', rectangle(-0.56, 0.765, 0.56, 1.0), 0.005, rings), flag);
  for (const face of FLANKS) add(cab, TAXI_BODY.patch(face, rectangle(from, low, to, high), 0.005, rings), flag);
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

function wartimeBus(target: number, fine: boolean): VehicleHandle {
  const bus = createBus(target, { body: 0x566049, hover: 0x66704a }, fine);
  const net = mat(0xffffff, 0.95);
  Object.assign(net, { map: blackoutNet(), transparent: true, depthWrite: false });
  const poster = mat(0xffffff, 0.85);
  poster.map = wartimePoster();
  const white = mat(0xf4f1e6, 0.7);
  for (const face of FLANKS) {
    for (const pane of BUS_FLANK_PANES) add(bus, BUS_BODY.patch(face, pane, 0.012, 1), net);
    add(bus, BUS_BODY.patch(face, rectangle(-2.25, 2.36, 2.35, 2.78), 0.03, 1), poster);
    for (const z of [2.62, -2.08]) {
      const arch = every(16, 164, 14.8).map((degrees): [number, number] => {
        const turn = THREE.MathUtils.degToRad(degrees);
        return [z + Math.cos(turn) * 0.65, 0.5 + Math.sin(turn) * 0.65];
      });
      add(bus, BUS_BODY.bead(face, arch, 0.035, { sides: 4 }), white);
    }
  }
  const hood = mat(0x14161a, 0.7);
  const slit = lampMat(0xfff0c4, 2.4);
  for (const [face, from, to] of [
    ['front', -0.95, 0.95],
    ['rear', -0.95, 0.1],
  ] as const) {
    const edge: Outline = every(from, to, (to - from) / 3).map((x): [number, number] => [x, 0.43]);
    add(bus, BUS_BODY.bead(face, edge, 0.045, { sides: 4, lift: 0.045 }), white);
  }
  for (const side of SIDES) {
    const lamp = (lift: number) => BUS_BODY.seat('front', side * 0.7, 0.86, lift);
    hang(bus, new THREE.CylinderGeometry(0.15, 0.15, 0.05, 18).rotateX(Math.PI / 2), hood, lamp(0.08));
    hang(bus, rbox(0.17, 0.03, 0.02, 0.008), slit, lamp(0.108));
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

function christmasBus(target: number, fine: boolean): VehicleHandle {
  const bus = createBus(target, {}, fine);
  const bulbs = [0xff1408, 0x08d83c, 0xff9a10].map(fairyLight);
  const pine = mat(0x1d5a34, 0.95);
  const snow = mat(0xf5f8ff, 0.9);
  const ribbon = mat(0xe3b341, 0.4, 0.4);
  let lit = 0;
  const swag = (face: ShellFace, [from, to]: readonly [number, number], y: number, dips: number, drop: number) => {
    const at = (t: number, lift: number) =>
      BUS_BODY.at(face, from + (to - from) * t, y - Math.abs(Math.sin(t * Math.PI * dips)) * drop, lift);
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: dips * 6 + 1 }, (_, i) => at(i / (dips * 6), 0.03)));
    add(bus, new THREE.TubeGeometry(curve, dips * 6, 0.035, 4), pine);
    for (let i = 0; i <= dips * 4; i++) {
      const spot = at(i / (dips * 4), 0.065);
      put(bus, new THREE.OctahedronGeometry(0.058, 0), bulbs[lit++ % 3], [spot.x, spot.y - 0.02, spot.z]);
    }
  };
  for (const face of FLANKS) {
    swag(face, [-3.5, 3.5], 3.86, 6, 0.17);
    swag(face, [-3.5, 3.5], 2.28, 6, 0.15);
  }
  swag('front', [-0.9, 0.9], 2.28, 2, 0.12);
  swag('rear', [-0.9, 0.9], 2.28, 2, 0.14);
  swag('rear', [-0.8, 0.8], 3.86, 2, 0.14);

  put(bus, rbox(1.7, 0.13, 6.5, 0.06), snow, [0, 4.26, 0.05]);
  for (let i = 0; i < 9; i++) {
    put(bus, new THREE.SphereGeometry(0.16, 7, 4), snow, [Math.sin(i * 2.4) * 0.7, 4.3, -2.9 + i * 0.72]).scale.set(
      1.5,
      0.5,
      1.7
    );
  }
  for (const [face, y] of [
    ['front', 0.86],
    ['rear', 3.24],
  ] as const) {
    hang(bus, new THREE.TorusGeometry(0.27, 0.075, 6, 20), pine, BUS_BODY.seat(face, 0, y, 0.05));
    hang(bus, rbox(0.2, 0.1, 0.05, 0.02), ribbon, BUS_BODY.seat(face, 0, y - 0.28, 0.12));
  }
  hang(
    bus,
    new THREE.SphereGeometry(0.17, 16, 12),
    lampMat(0xe00c06, 1.1, 0xc00804),
    BUS_BODY.seat('front', 0, 0.86, 0.06)
  );
  const antler = mat(0x7a5230, 0.9);
  for (const side of SIDES) {
    const horn = (x: number, y: number, length: number, lean: number) =>
      put(bus, new THREE.CapsuleGeometry(0.035, length, 3, 8), antler, [side * x, y, 3.5], [0, 0, side * lean]);
    horn(0.8, 4.14, 0.36, -0.5);
    horn(0.94, 4.22, 0.2, 0.15);
    horn(0.78, 4.28, 0.14, 0.35);
  }
  return bus;
}

function steamStation(target: number, fine: boolean): VehicleHandle {
  const station = createUnderground(target, { hover: 0x7a5a2c, walls: 'brick' }, fine);
  const { width: W, depth: D } = STATION_FOOTPRINT;
  const stone = mat(0xe6dcc4, 0.85);
  const iron = mat(0x16301f, 0.5, 0.4);
  const gas = lampMat(0xffb84d, 2.6, 0xffe2a8);
  for (const side of SIDES) {
    for (let i = 0; i < 5; i++) {
      put(station, new THREE.BoxGeometry(i % 2 ? 0.34 : 0.46, 0.28, 0.06), stone, [
        side * (W / 2 - (i % 2 ? 0.17 : 0.23)),
        0.58 + i * 0.56,
        0.14,
      ]);
    }
    const lamp = side * 2.34;
    put(station, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), iron, [lamp, 2.72, 0.2], [Math.PI / 2, 0, 0]);
    put(station, new THREE.CylinderGeometry(0.13, 0.08, 0.34, 6), gas, [lamp, 2.8, 0.46]);
    put(station, new THREE.ConeGeometry(0.17, 0.15, 6), iron, [lamp, 3.04, 0.46]);
    put(station, new THREE.CylinderGeometry(0.09, 0.07, 0.05, 6), iron, [lamp, 2.61, 0.46]);
  }
  const lit = station.group.getObjectByName('lamps');
  if (lit instanceof THREE.Mesh) {
    const opened = stationSign(new THREE.PlaneGeometry(1.2, 0.42), 'opened');
    add(station, opened.translate(0, 5.8, 0.09), lit.material as THREE.Material);
    put(station, new THREE.BoxGeometry(1.3, 0.5, 0.1), stone, [0, 5.8, 0.03]);
  }
  const steam = new THREE.MeshStandardMaterial({
    color: 0xf3efe6,
    roughness: 1,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  for (let i = 0; i < 9; i++) {
    const size = 0.3 + (i % 3) * 0.1;
    const spot = [Math.sin(i * 2.1) * 0.95, 2.6 - (i % 3) * 0.22, -0.7 + (i % 4) * 0.2] as const;
    put(station, new THREE.SphereGeometry(size, 14, 10), steam, spot).scale.set(1.35, 0.8, 1);
  }
  const pots = mat(0xa5522f, 0.9);
  for (const x of [-0.32, 0, 0.32]) {
    put(station, new THREE.CylinderGeometry(0.1, 0.13, 0.3, 10), pots, [-W / 2 + 1 + x, 5.94, -D + 1]);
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

function royalBarge(target: number, fine: boolean): VehicleHandle {
  const barge = createFerry(target, { hull: 0x8a1524, keel: 'brass', roof: 0x8a1524, hover: 0x7a1c22 }, fine);
  const gilt = mat(0xf0c04a, 0.3, 0.65);
  const crimson = mat(0xa81d2e, 0.6);
  add(barge, FERRY_HULL.belt(0.3, 0.035, { sides: 5 }), gilt);
  FLANKS.forEach((face, i) => {
    const side = i === 0 ? 1 : -1;
    for (const z of every(-2.25, 1.05, 1.1)) {
      hang(barge, new THREE.TorusGeometry(0.14, 0.032, 6, 16), gilt, FERRY_HULL.seat(face, z, 0.6, 0.07));
    }
    for (let k = 0; k < 9; k++) {
      put(
        barge,
        new THREE.ConeGeometry(0.12, 0.2, 4),
        k % 2 ? gilt : crimson,
        [side * 1.27, 2.62, -2.6 + k * 0.42],
        [Math.PI, 0, 0]
      );
    }
  });
  for (const [y, size] of [
    [2.92, 0.34],
    [3.08, 0.24],
    [3.22, 0.13],
  ]) {
    put(barge, new THREE.SphereGeometry(size, 16, 10), gilt, [0, y, -0.6]);
  }
  const crest = mat(0xffffff, 0.6);
  crest.map = royalStandard();
  hang(barge, new THREE.PlaneGeometry(0.62, 0.5), crest, FERRY_HULL.seat('rear', 0, 0.52, 0.09));
  return barge;
}

export const VEHICLE_TAILORS: Record<VehicleKind, Partial<Record<VehicleStyleId, Tailor>>> = {
  taxi: { black: blackCab, jack: unionJackCab },
  bus: { wartime: wartimeBus, christmas: christmasBus },
  underground: { steam: steamStation },
  river: { barge: royalBarge },
};

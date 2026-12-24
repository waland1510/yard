import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { DISC, FINE_RING } from '../front-shapes';
import { modelled } from '../modelled';
import { onWheel, wheelHolder } from '../stagecraft/waterloo-wheel';
import { BULB, lit, type StreetKit } from '../street-kit';
import { moonPhases, ORBITS, orbitShape } from './waterloo-planets';

const BRASS = 0xe2b45c;
const DARK = 0x7a5426;

const engravedSun = () =>
  paintTexture(512, 512, (ctx) => {
    ctx.translate(256, 256);
    const heat = ctx.createRadialGradient(-40, -60, 20, 0, 0, 262);
    heat.addColorStop(0, '#fff6cf');
    heat.addColorStop(0.45, '#ffd56e');
    heat.addColorStop(0.85, '#f49a2c');
    heat.addColorStop(1, '#c2611a');
    ctx.fillStyle = heat;
    ctx.fillRect(-256, -256, 512, 512);
    ctx.strokeStyle = '#8a3d12';
    ctx.fillStyle = '#8a3d12';
    ctx.lineCap = 'round';
    const curve = (
      width: number,
      from: readonly [number, number],
      by: readonly [number, number],
      to: readonly [number, number]
    ) => {
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(...from);
      ctx.quadraticCurveTo(...by, ...to);
      ctx.stroke();
    };
    for (const side of [-1, 1]) {
      curve(12, [side * 128, -62], [side * 74, -108], [side * 28, -62]);
      curve(7, [side * 118, -22], [side * 74, -62], [side * 34, -20]);
      curve(5, [side * 118, -22], [side * 74, 4], [side * 34, -20]);
      ctx.beginPath();
      ctx.arc(side * 74, -26, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#e4572a';
      ctx.beginPath();
      ctx.arc(side * 124, 52, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    curve(8, [14, -60], [-6, 20], [-24, 40]);
    curve(8, [-24, 40], [2, 62], [26, 42]);
    curve(11, [-84, 88], [0, 142], [84, 88]);
    curve(7, [-44, 104], [0, 92], [44, 104]);
    curve(6, [-26, 138], [0, 150], [26, 138]);
  });

function cog(teeth: number, fine: boolean) {
  const outline = new THREE.Shape();
  for (let i = 0; i < teeth * 4; i++) {
    const angle = ((i - 0.5) / (teeth * 4)) * Math.PI * 2;
    const reach = i % 4 < 2 ? 1.14 : 0.97;
    outline[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * reach, Math.sin(angle) * reach);
  }
  outline.closePath();
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    outline.holes.push(
      new THREE.Path().absarc(Math.cos(angle) * 0.56, Math.sin(angle) * 0.56, 0.23, 0, Math.PI * 2, true)
    );
  }
  const plate = new THREE.ExtrudeGeometry(outline, { depth: 0.16, bevelEnabled: false, curveSegments: fine ? 8 : 4 });
  return modelled((kit) => {
    kit.shape(plate, 'solid', BRASS, [0, 0, -0.08], [1, 1, 1]);
    kit.shape(DISC, 'solid', DARK, [0, 0, 0.09], [0.24, 0.24, 1]);
    kit.shape(FINE_RING, 'solid', 0xf0c878, [0, 0, 0.08], [0.82, 0.82, 0.3]);
    kit.ball('solid', 0xf0c878, [0, 0, 0.1], [0.12, 0.12, 0.08]);
  });
}

/** Neighbours turn against each other, and faster the smaller they are. */
const TRAIN = [
  [5.9, -11.35, 3.4, 2.7, 1],
  [9.95, -12.7, 3.4, 1.55, -1],
  [2.75, -13.05, 3.7, 1.1, -1],
  [-6.6, -11.9, 3.4, 2.2, -1],
  [-9.6, -13.3, 3.6, 1.2, 1],
] as const;

/** The two hoops stand on a ring that lies this far below the hub, as an angle. */
const HORIZON = 0.5;
const HOOP = 15.05;

const RAYS = 16;
const RAY = new THREE.ConeGeometry(1, 1, 4).translate(0, 0.5, 0);

function rays() {
  return modelled((kit) => {
    for (let i = 0; i < RAYS; i++) {
      const angle = (i / RAYS) * Math.PI * 2;
      const long = i % 2 ? 1 : 1.75;
      kit.shape(
        RAY,
        'solid',
        lit(i % 2 ? 0xffb347 : 0xffd98a, i % 2 ? 0.85 : 1.15),
        [Math.cos(angle) * 1.9, Math.sin(angle) * 1.9, 0],
        [0.38, long, 0.16],
        [0, 0, angle - Math.PI / 2]
      );
    }
  });
}

/** The great wheel's clockwork. Every ring, globe and cog keeps its own time. */
export function orrery(group: THREE.Group, fine: boolean, keep: <T extends THREE.Texture>(texture: T) => T) {
  const detail = fine ? 16 : 9;
  const holder = wheelHolder(group);
  const painted = new THREE.MeshBasicMaterial({ vertexColors: true });
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, emissive: 0x4a3410 });
  const add = (name: string, shape: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(shape, material);
    mesh.name = name;
    holder.add(mesh);
    return mesh;
  };
  const orbits = ORBITS.map((orbit) => add('orrery-orbit', orbitShape(orbit, detail), painted));
  const moons = add('orrery-moons', moonPhases(fine ? 32 : 16, 14.35, fine ? 14 : 8), painted);
  const crown = add('orrery-rays', rays(), painted);
  crown.position.z = 1.7;
  const sun = add(
    'orrery-sun',
    new THREE.SphereGeometry(2.05, fine ? 28 : 16, 14, 0, Math.PI, 0, Math.PI).scale(1, 1, 0.62),
    new THREE.MeshBasicMaterial({ map: keep(engravedSun()), color: new THREE.Color(1.25, 1.12, 0.95) })
  );
  sun.position.z = 1.6;
  const hoops = [HOOP + 0.12, HOOP - 0.12].map((reach) => {
    const arc = new THREE.TorusGeometry(reach, 0.13, fine ? 6 : 4, fine ? 70 : 36, Math.PI + HORIZON * 2);
    const shape = modelled((kit) => kit.shape(arc, 'solid', BRASS, [0, 0, 0], [1, 1, 1], [0, 0, -HORIZON]));
    return add('orrery-hoop', shape, metal);
  });
  const cogs = new THREE.InstancedMesh(cog(14, fine), metal, TRAIN.length);
  cogs.name = 'orrery-cogs';
  cogs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cogs.frustumCulled = false;
  holder.add(cogs);
  const wheel = new THREE.Object3D();
  return (t: number) => {
    orbits.forEach((orbit, i) => {
      orbit.rotation.z = ORBITS[i].from + t * ORBITS[i].speed;
    });
    moons.rotation.z = t * 0.018;
    crown.rotation.z = -t * 0.05;
    hoops[0].rotation.y = 0.5 + t * 0.05;
    hoops[1].rotation.y = 2.75 - t * 0.04;
    TRAIN.forEach(([x, y, z, size, way], i) => {
      wheel.position.set(x, y, z);
      wheel.rotation.z = (way * t * 0.5) / size;
      wheel.scale.set(size, size, 1.6);
      wheel.updateMatrix();
      cogs.setMatrixAt(i, wheel.matrix);
    });
    cogs.instanceMatrix.needsUpdate = true;
  };
}

const SKY = -78;
const FIGURES = [
  {
    at: [-36, 40],
    points: [
      [0, 0],
      [3.4, 1],
      [6, -0.4],
      [8.8, -1.6],
      [9.4, -5],
      [14.2, -5.4],
      [14, -1],
      [8.8, -1.6],
    ],
  },
  {
    at: [17, 44],
    points: [
      [0, 0],
      [2.6, -3.4],
      [5.4, -0.4],
      [8.4, -3.2],
      [10.8, 0.8],
    ],
  },
  {
    at: [43, 45],
    points: [
      [0, 0],
      [4.2, 1.2],
      [3.2, -4.2],
      [2.4, -4.7],
      [1.6, -5.2],
      [0, 0],
      [1.6, -5.2],
      [-0.6, -9.6],
      [4.4, -9],
      [3.2, -4.2],
    ],
  },
] as const;

/** Constellations, drawn the way a star map does. */
export function starMap(kit: StreetKit) {
  for (const {
    at: [x, y],
    points,
  } of FIGURES)
    points.forEach(([dx, dy], i) => {
      const spot = [x + dx, y + dy, SKY] as const;
      const size = 0.42 + ((i * 0.37) % 1) * 0.3;
      kit.shape(BULB, 'glow', lit(0xfff0cf, 5), spot, [size, size, 0.1]);
      const next = points[i + 1];
      if (next) kit.rod('glow', lit(0xc9b4ff, 0.85), spot, [x + next[0], y + next[1], SKY], 0.07);
    });
}

/** The tracks the globes run along, and the ring that carries the hoops. */
export function orbitTracks(kit: StreetKit) {
  onWheel(kit, () => {
    for (const { radius, out } of ORBITS) {
      const hoop = new THREE.TorusGeometry(radius, 0.055, kit.fine ? 5 : 3, kit.fine ? 72 : 36);
      kit.shape(hoop, 'glow', lit(0xffb450, 0.8), [0, 0, out - 0.45], [1, 1, 1]);
      hoop.dispose();
    }
    const ring = new THREE.TorusGeometry(Math.cos(HORIZON) * HOOP, 0.17, kit.fine ? 6 : 4, kit.fine ? 80 : 40);
    kit.shape(ring, 'trim', BRASS, [0, -Math.sin(HORIZON) * HOOP, 0], [1, 1, 1.6], [Math.PI / 2, 0, 0]);
    ring.dispose();
  });
}

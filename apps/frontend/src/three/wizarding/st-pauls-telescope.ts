import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { FINE_RING } from '../front-shapes';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import type { StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

const BRASS = 0xd9a24e;
const LEATHER = 0x5a1f28;
const COPPER = 0x4f8f7e;
const DARK = 0x0b0a12;
const ALONG = [Math.PI / 2, 0, 0] as const;
const TOWER = { x: 12.49, eaves: 18.97, z: -32.87 };
const PIVOT = 2.25;
const LENS = 1.5;

const SKYWARD = { yaw: 0.72, pitch: 0.66 };
const AT_YOU = { yaw: Math.atan2(-TOWER.x, -TOWER.z), pitch: -0.485 };
const ROUND = 30;

const FRAMES = 5;
const [GLASS, AHEAD, LEFT, RIGHT, SHUT] = [0, 1, 2, 3, 4];
const FACE = 256;

function pupils(ctx: CanvasRenderingContext2D) {
  const half = FACE / 2;
  const disc = (x: number, y: number, r: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (let i = 0; i < FRAMES; i++) {
    ctx.save();
    ctx.translate(i * FACE, 0);
    ctx.beginPath();
    ctx.rect(0, 0, FACE, FACE);
    ctx.clip();
    if (i === GLASS) {
      const sky = ctx.createRadialGradient(half * 0.7, half * 0.6, 10, half, half, half);
      sky.addColorStop(0, '#cfe4ff');
      sky.addColorStop(0.3, '#5f86d8');
      sky.addColorStop(1, '#141c4a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FACE, FACE);
      for (const [x, y, r] of [
        [150, 90, 5],
        [96, 160, 4],
        [178, 172, 6],
        [132, 214, 3],
      ])
        disc(x, y, r, '#fffbe6');
      ctx.restore();
      continue;
    }
    ctx.fillStyle = '#e8b48c';
    ctx.fillRect(0, 0, FACE, FACE);
    const look = i === LEFT ? -30 : i === RIGHT ? 30 : 0;
    if (i !== SHUT) {
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.ellipse(half, half + 6, 104, 82, 0, 0, Math.PI * 2);
      ctx.fill();
      disc(half + look, half + 6, 52, '#2f6f5a');
      disc(half + look, half + 6, 42, '#54b08a');
      disc(half + look, half + 6, 24, '#0c0a12');
      disc(half + look - 16, half - 12, 11, '#ffffff');
    }
    ctx.strokeStyle = '#4a2a22';
    ctx.lineWidth = 9;
    ctx.beginPath();
    if (i === SHUT) ctx.ellipse(half, half + 6, 104, 50, 0, 0, Math.PI);
    else ctx.ellipse(half, half + 6, 104, 82, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = -3; k <= 3; k++) {
      const [x, y] = i === SHUT ? [half + k * 27, half + 56 - Math.abs(k) * 9] : [half + k * 27, half - 74 + k * k * 5];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + k * 5, y + (i === SHUT ? 24 : -24));
      ctx.stroke();
    }
    ctx.restore();
  }
}

function barrel(kit: StreetKit, colour: number, profile: readonly (readonly [number, number])[]) {
  const shape = lathed(profile, 24);
  kit.shape(shape, 'solid', colour, [0, 0, 0], [1, 1, 1], ALONG);
  shape.dispose();
}

const tubeShape = () =>
  modelled((kit) => {
    barrel(kit, BRASS, [
      [0, -2.2],
      [0.5, -2.2],
      [0.6, -1.9],
      [0.6, 0],
    ]);
    barrel(kit, LEATHER, [
      [0.86, -0.3],
      [0.86, 3.6],
    ]);
    barrel(kit, LEATHER, [
      [1.1, 3.4],
      [1.1, 6.4],
    ]);
    barrel(kit, BRASS, [
      [1.32, 6.3],
      [1.32, 8.2],
      [LENS + 0.25, 8.8],
      [LENS + 0.28, 9.15],
      [LENS + 0.08, 9.2],
      [LENS, 8.95],
    ]);
    for (const [z, r] of [
      [-0.2, 0.9],
      [3.4, 1.16],
      [3.8, 1.16],
      [6.2, 1.38],
      [6.6, 1.38],
      [8.1, 1.4],
    ])
      kit.shape(FINE_RING, 'solid', 0xf0c878, [0, 0, z], [r, r, 1.4]);
    barrel(kit, DARK, [
      [0, 8.7],
      [LENS + 0.02, 8.7],
    ]);
    kit.at(0, 1.75, 4.2, 0, () => {
      barrel(kit, BRASS, [
        [0, -1.1],
        [0.2, -1.1],
        [0.24, 1],
        [0.34, 1.5],
      ]);
      for (const z of [-0.6, 0.9]) kit.rod('solid', BRASS, [0, 0, z], [0, -0.7, z], 0.07);
    });
  });

const turretShape = () =>
  modelled((kit) => {
    const roof = new THREE.SphereGeometry(2.5, 28, 9, 0, Math.PI * 2, 0, Math.PI / 2);
    kit.shape(roof, 'solid', COPPER, [0, 1.15, 0], [1, 1.04, 1]);
    const slit = new THREE.SphereGeometry(2.53, 6, 9, Math.PI / 2 - 0.42, 0.84, 0, Math.PI / 2);
    kit.shape(slit, 'solid', DARK, [0, 1.15, 0], [1, 1.04, 1]);
    kit.slab('solid', DARK, [0, 0.62, 2.42], [2, 1.1, 0.12]);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const point = (k: number) => {
          const a = (k / 8) * 1.45;
          const out = Math.cos(a) * 2.56;
          return [side * 0.42 * out, 1.15 + Math.sin(a) * 2.66, 0.91 * out] as const;
        };
        kit.rod('solid', BRASS, point(i), point(i + 1), 0.09);
      }
    }
    kit.shape(FINE_RING, 'solid', BRASS, [0, 1.15, 0], [2.56, 2.56, 2], ALONG);
    roof.dispose();
    slit.dispose();
  });

const ease = (at: number, from: number, to: number) => THREE.MathUtils.smootherstep(at, from, to);

function glance(at: number) {
  if (at < 7.6 || at > 15.6) return GLASS;
  const since = at - 7.6;
  if (since < 0.5 || (since > 3.4 && since < 3.65) || (since > 6.6 && since < 6.85)) return SHUT;
  if (since > 1.8 && since < 2.7) return LEFT;
  if (since > 4.4 && since < 5.5) return RIGHT;
  return AHEAD;
}

export function greatTelescope({ kit, group, keep, onTick }: Stage) {
  const { x, eaves, z } = TOWER;
  const wall = lathed(
    [
      [2.5, 0],
      [2.42, 0.2],
      [2.42, 1],
      [2.58, 1.15],
    ],
    28
  );
  kit.shape(wall, 'solid', 0xcdbfae, [x, eaves, z], [1, 1, 1]);
  wall.dispose();

  const metal = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.3,
    roughness: 0.42,
    emissive: 0x2c1a08,
    side: THREE.DoubleSide,
  });
  const turret = new THREE.Mesh(turretShape(), metal);
  turret.name = 'observatory';
  turret.position.set(x, eaves, z);
  const tube = new THREE.Mesh(tubeShape(), metal);
  tube.name = 'great-telescope';
  tube.position.y = PIVOT;
  const map = keep(paintTexture(FACE * FRAMES, FACE, pupils));
  map.repeat.x = 1 / FRAMES;
  const eye = new THREE.Mesh(
    new THREE.CircleGeometry(LENS, 28),
    new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.15, 1.12, 1.05) })
  );
  eye.name = 'telescope-eye';
  eye.position.z = 8.92;
  tube.add(eye);
  turret.add(tube);
  group.add(turret);

  onTick((t, visit = t) => {
    const at = (visit + 2) % ROUND;
    const down = ease(at, 5.4, 7.8) * (1 - ease(at, 15.6, 18.2));
    const drift = Math.sin(t * 0.24) * 0.16;
    turret.rotation.y = THREE.MathUtils.lerp(SKYWARD.yaw + drift, AT_YOU.yaw, down);
    tube.rotation.x = -THREE.MathUtils.lerp(SKYWARD.pitch + drift * 0.4, AT_YOU.pitch, down);
    map.offset.x = glance(at) / FRAMES;
  });
}

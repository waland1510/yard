import * as THREE from 'three';
import { clockSeconds } from '../core/westminster-time';
import { paintTexture } from './canvas-textures';
import {
  block,
  course,
  HIPPED,
  LANCET_PANE,
  OCTAGON_SPIRE,
  OGIVE,
  PYRAMID,
  pinnacle,
  teeth,
  turretShaft,
} from './masonry';
import { lit, type StreetKit } from './street-kit';
import { GILT, IRON_ROOF, STONE, TRIM } from './westminster-palace';

export const CLOCK_X = 7.44;
export const CLOCK_DEPTH = 45.3;
const FOOT = -2.46;
const TURN = 0.235;
const DIAL_Y = 21;
const DIAL = 2.36;
const LEVELS = [2.4, 4.7, 7.5, 10.3, 13.1, 15.9, 17.4];
const [SHAFT, CLOCK, BELFRY] = [2.52, 2.98, 2.66];
const RECESS = 0x8f8064;
const RIM = new THREE.TorusGeometry(1, 0.03, 5, 56);
const FOIL = new THREE.TorusGeometry(1, 0.2, 4, 12);
const SEEN = [0, 3];

function glassDial() {
  return paintTexture(512, 512, (ctx) => {
    const ink = '#101b26';
    ctx.scale(2 / 3, 2 / 3);
    ctx.translate(384, 384);
    const glow = ctx.createRadialGradient(0, -40, 60, 0, 0, 384);
    glow.addColorStop(0, '#fffdf2');
    glow.addColorStop(0.7, '#fbf0d0');
    glow.addColorStop(1, '#e6c98f');
    ctx.fillStyle = glow;
    ctx.fillRect(-384, -384, 768, 768);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    for (const [radius, width] of [
      [374, 16],
      [340, 6],
      [212, 9],
      [194, 4],
      [92, 6],
      [40, 5],
    ]) {
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.font = 'bold 92px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const digits = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 60; i++) {
      ctx.fillRect(-4, -368, 8, 28);
      if (i % 5 === 0) ctx.fillText(digits[i / 5], 0, -274, 120);
      if (i % 5 === 2) {
        ctx.save();
        ctx.rotate(Math.PI / 60);
        ctx.fillRect(-2.5, -338, 5, 128);
        ctx.restore();
      }
      if (i % 2 === 0) {
        ctx.globalAlpha = 0.5;
        ctx.fillRect(-1.5, -194, 3, 102);
        ctx.globalAlpha = 1;
      }
      ctx.rotate(Math.PI / 30);
    }
  });
}

function pointer(length: number, width: number) {
  const shape = new THREE.Shape();
  shape.moveTo(0, length);
  shape.lineTo(-width, length * 0.71);
  shape.lineTo(-width * 0.48, length * 0.58);
  shape.lineTo(-width * 0.63, -0.32);
  shape.lineTo(0, -0.49);
  shape.lineTo(width * 0.63, -0.32);
  shape.lineTo(width * 0.48, length * 0.58);
  shape.lineTo(width, length * 0.71);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function shaftFace(kit: StreetKit) {
  const reach = SHAFT * 0.92;
  const each = (reach * 2) / 9;
  kit.sheet('trim', kit.fine ? STONE : RECESS, [-SHAFT, 0, SHAFT], [SHAFT * 2, 0, 0], [0, LEVELS[6], 0]);
  for (let i = 0; i <= 9; i++) {
    const chief = i % 3 === 0;
    const out = chief ? 0.34 : 0.2;
    const rib = kit.fine ? 0.11 : 0.17;
    kit.box('trim', TRIM, [i * each - reach, 0, SHAFT + out / 2], [chief ? 0.2 : rib, LEVELS[6], out]);
  }
  for (const [n, y] of LEVELS.entries()) {
    course(kit, TRIM, [-SHAFT, SHAFT], y - 0.12, 0.3, 0.4, SHAFT);
    if (n === 0) continue;
    for (let i = 0; i < 9; i++) {
      const x = (i + 0.5) * each - reach;
      const head = each * 0.8;
      if (kit.fine) kit.shape(OGIVE, 'trim', TRIM, [x, y - 0.12 - head, SHAFT + 0.17], [each, head, 0.17]);
      if (i % 3 !== 1 || n === 6) continue;
      const lamp = (n * 5 + i) % 7 === 0;
      kit.shape(
        LANCET_PANE,
        lamp ? 'glow' : 'solid',
        lamp ? lit(0xffb765, 0.95) : 0x141618,
        [x, y - 1.75, SHAFT + 0.02],
        [each * 0.52, 1.05, 1]
      );
    }
  }
}

function clockFace(kit: StreetKit) {
  course(kit, TRIM, [-CLOCK, CLOCK], 17.5, 0.24, 0.18, CLOCK - 0.12);
  kit.sheet('solid', 0x1c3038, [-CLOCK, 18, CLOCK], [CLOCK * 2, 0, 0], [0, 6, 0]);
  for (const y of [18.02, 23.46]) course(kit, GILT, [-CLOCK, CLOCK], y, 0.2, 0.14, CLOCK, 'solid');
  for (const x of [-2.72, 2.72]) kit.box('trim', TRIM, [x, 18, CLOCK + 0.08], [0.34, 6, 0.16]);
  kit.shape(RIM, 'solid', GILT, [0, DIAL_Y, CLOCK + 0.05], [DIAL + 0.08, DIAL + 0.08, 3]);
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const [x, y] = [sx * 2.1, DIAL_Y + sy * 2.02];
    kit.shape(FOIL, 'solid', GILT, [x, y, CLOCK + 0.03], [0.27, 0.27, 0.3]);
    if (!kit.fine) continue;
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      const [dx, dy] = [Math.cos(angle) * 0.2, Math.sin(angle) * 0.2];
      kit.shape(FOIL, 'solid', GILT, [x + dx, y + dy, CLOCK + 0.03], [0.1, 0.1, 0.2]);
    }
    for (const [dx, dy] of [
      [0.42, 0.12],
      [0.12, 0.42],
    ])
      kit.bud('solid', GILT, [x - sx * dx, y - sy * dy * -0.6, CLOCK + 0.03], 0.07, 0.3);
  }
  if (!kit.fine) return;
  for (let i = 0; i < 9; i++) kit.box('solid', GILT, [(i - 4) * 0.58, 18.24, CLOCK + 0.02], [0.4, 0.05, 0.05]);
}

function belfryFace(kit: StreetKit) {
  course(kit, TRIM, [-CLOCK, CLOCK], 23.9, 0.36, 0.36, BELFRY);
  const each = (BELFRY * 2 - 0.7) / 7;
  kit.sheet(
    'glow',
    lit(0xffbe74, 0.55),
    [-BELFRY, 24.2, BELFRY - 0.45],
    [BELFRY * 2, 0, 0],
    [0, 2.5, 0],
    lit(0xff9f4a, 0.2)
  );
  for (let i = 0; i <= 7; i++) {
    const x = i * each - (each * 7) / 2;
    kit.box('trim', TRIM, [x, 24.2, BELFRY - 0.18], [i % 7 ? 0.16 : 0.3, 2.5, 0.4]);
    if (i === 7) continue;
    kit.shape(OGIVE, 'trim', TRIM, [x + each / 2, 25.9, BELFRY], [each, 0.62, 0.36]);
    if (!kit.fine) continue;
    for (let k = 0; k < 6; k++)
      kit.slab('solid', 0x2a2d30, [x + each / 2, 24.42 + k * 0.28, BELFRY - 0.26], [each, 0.05, 0.26], [0.6, 0, 0]);
  }
  kit.sheet('trim', STONE, [-BELFRY, 26.5, BELFRY], [BELFRY * 2, 0, 0], [0, 0.4, 0]);
  course(kit, TRIM, [-BELFRY - 0.2, BELFRY + 0.2], 26.7, 0.26, 0.34, BELFRY);
  teeth(kit, GILT, [-BELFRY, BELFRY], 11, 26.96, [0.5, 0.26, 0.12], BELFRY + 0.2);
}

function roofs(kit: StreetKit, fine: boolean) {
  kit.shape(HIPPED, 'solid', IRON_ROOF, [0, 26.9, 0], [2.7, 3.2, 2.7]);
  block(kit, 'solid', GILT, [0, 30.05, 0], [2.6, 0.16, 2.6]);
  block(kit, 'trim', TRIM, [0, 31.5, 0], [2.7, 0.24, 2.7]);
  kit.shape(PYRAMID, 'solid', IRON_ROOF, [0, 31.74, 0], [1.22, 3.6, 1.22]);
  for (let side = 0; side < 4; side++) {
    kit.at(0, 0, 0, (side * Math.PI) / 2, () => {
      kit.rod('solid', GILT, [2.7, 26.95, 2.7], [1.14, 30.1, 1.14], 0.055);
      kit.rod('solid', GILT, [1.2, 31.76, 1.2], [0, 35.3, 0], 0.035);
      kit.sheet('glow', lit(0xffc98a, 1.15), [-1.05, 30.2, 0.92], [2.1, 0, 0], [0, 1.3, 0]);
      for (let i = 0; i <= 5; i++) {
        kit.box('trim', TRIM, [i * 0.42 - 1.05, 30.2, 1.04], [i % 5 ? 0.09 : 0.2, 1.3, 0.2]);
        if (i < 5 && fine) kit.shape(OGIVE, 'trim', TRIM, [i * 0.42 - 0.84, 31.16, 1.12], [0.42, 0.34, 0.16]);
      }
      if (!fine) return;
      for (const [y, z, count] of [
        [27.35, 2.36, 3],
        [28.75, 1.62, 2],
        [32.3, 1.05, 1],
      ]) {
        for (let i = 0; i < count; i++) {
          const x = (i - (count - 1) / 2) * 1.15;
          kit.box('solid', GILT, [x, y, z], [0.34, 0.42, 0.3]);
          kit.shape(PYRAMID, 'solid', IRON_ROOF, [x, y + 0.42, z], [0.22, 0.44, 0.2]);
          kit.sheet('solid', 0x101214, [x - 0.1, y + 0.05, z + 0.155], [0.2, 0, 0], [0, 0.32, 0]);
        }
      }
    });
  }
  kit.rod('solid', GILT, [0, 35.1, 0], [0, 36.6, 0], 0.045);
  kit.shape(OCTAGON_SPIRE, 'solid', GILT, [0, 35.5, 0], [0.17, 0.4, 0.17]);
  kit.bud('glow', lit(0xffd9a0, 1.8), [0, 36, 0], 0.1, 0);
}

/** `kit` must be the palace's: its floodlights light the tower too. */
export function elizabethTower(kit: StreetKit) {
  kit.at(CLOCK_X, FOOT, -CLOCK_DEPTH, TURN, () => {
    kit.box('trim', STONE, [0, 0, 0], [SHAFT * 1.98, LEVELS[6], SHAFT * 1.98]);
    kit.box('trim', STONE, [0, 17.4, 0], [CLOCK * 1.98, 6.6, CLOCK * 1.98]);
    kit.box('solid', 0x17191b, [0, 24, 0], [BELFRY * 1.6, 2.9, BELFRY * 1.6]);
    for (const side of kit.fine ? [0, 1, 2, 3] : SEEN) {
      kit.at(0, 0, 0, (side * Math.PI) / 2, () => {
        const seen = SEEN.includes(side);
        if (seen) {
          shaftFace(kit);
          clockFace(kit);
        }
        belfryFace(kit);
        turretShaft(kit, STONE, [SHAFT + 0.06, 0, SHAFT + 0.06], 0.44, 23.9, kit.fine ? LEVELS : [10.3, 17.4]);
        pinnacle(kit, { stone: TRIM, tip: GILT }, [CLOCK - 0.12, 24.2, CLOCK - 0.12], {
          r: 0.3,
          shaft: 1.7,
          spire: 2.4,
        });
      });
    }
    roofs(kit, kit.fine);
  });

  const clocks = new THREE.Group();
  clocks.position.set(CLOCK_X, FOOT, -CLOCK_DEPTH);
  clocks.rotation.y = TURN;
  const map = glassDial();
  const opal = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.12, 1.06, 0.94) });
  const iron = new THREE.MeshBasicMaterial({ color: 0x0c141c });
  const glass = new THREE.CircleGeometry(DIAL, 56);
  const boss = new THREE.CircleGeometry(0.17, 16);
  const minuteShape = pointer(2.12, 0.154);
  const hourShape = pointer(1.48, 0.215);
  const minutes: THREE.Mesh[] = [];
  const hours: THREE.Mesh[] = [];
  for (const side of SEEN) {
    const yaw = (side * Math.PI) / 2;
    const clock = new THREE.Group();
    clock.position.set(Math.sin(yaw) * (CLOCK + 0.03), DIAL_Y, Math.cos(yaw) * (CLOCK + 0.03));
    clock.rotation.y = yaw;
    const minute = new THREE.Mesh(minuteShape, iron);
    const hour = new THREE.Mesh(hourShape, iron);
    const centre = new THREE.Mesh(boss, iron);
    hour.name = 'hour-hand';
    minute.name = 'minute-hand';
    hour.position.z = 0.048;
    minute.position.z = 0.082;
    centre.position.z = 0.09;
    hours.push(hour);
    minutes.push(minute);
    clock.add(new THREE.Mesh(glass, opal), hour, minute, centre);
    clocks.add(clock);
  }
  function setTime(visitSeconds: number) {
    const seconds = clockSeconds(visitSeconds);
    for (const minute of minutes) minute.rotation.z = (-seconds * Math.PI) / 1800;
    for (const hour of hours) hour.rotation.z = (-seconds * Math.PI) / 21600;
  }
  setTime(0);
  return { clocks, map, setTime };
}

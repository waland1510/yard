import * as THREE from 'three';
import { clockSeconds } from '../core/westminster-time';
import { paintTexture } from './canvas-textures';
import { landmarkDetails } from './landmark-details';

export const CLOCK_X = 7.44;
const CLOCK_HEIGHT = 21;
export const CLOCK_DEPTH = 45.3;

function glassDial() {
  return paintTexture(768, 768, (ctx) => {
    const ink = '#0a1529';
    ctx.fillStyle = '#141c31';
    ctx.fillRect(0, 0, 768, 768);
    ctx.translate(384, 384);
    function ring(r: number, width: number, color: string) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 2 * Math.PI);
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(-302, -302);
      for (let j = 0; j < 8; j++) {
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = '#ffca54';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(0, -39, 14, 34, 0, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.restore();
      ctx.rotate(Math.PI / 2);
    }
    const glow = ctx.createRadialGradient(0, -65, 40, 0, 0, 350);
    glow.addColorStop(0, '#fffeef');
    glow.addColorStop(0.85, '#fff6cc');
    glow.addColorStop(1, '#ffc66e');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 345, 0, 2 * Math.PI);
    ctx.fill();
    ring(352, 18, '#ffbf52');
    ring(339, 9, ink);
    ring(307, 7, ink);
    ring(209, 9, ink);
    ring(191, 5, ink);
    ring(84, 6, ink);
    ctx.fillStyle = ink;
    ctx.font = 'bold 86px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const digits = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 60; i++) {
      ctx.fillRect(-4, -337, 8, 30);
      if (i % 5 === 0) ctx.fillText(digits[i / 5], 0, -250, 113);
      if (i % 5 === 2) {
        ctx.save();
        ctx.rotate(Math.PI / 60);
        ctx.fillRect(-3, -305, 6, 94);
        ctx.restore();
      }
      if (i % 2 === 0) {
        ctx.fillStyle = '#706348';
        ctx.fillRect(-1.7, -190, 3.4, 104);
        ctx.fillStyle = ink;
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

export function elizabethTower() {
  const tower = new THREE.Group();
  tower.position.set(CLOCK_X, -2.46, -CLOCK_DEPTH);
  tower.rotation.y = 0.235;
  const { block, addTo, cube } = landmarkDetails();
  const finish = (color: number) => new THREE.MeshBasicMaterial({ color });
  const bronze = finish(0x532621);
  const sandstone = finish(0xae5620);
  const honey = finish(0xffbb56);
  const iron = finish(0x131329);
  const lead = finish(0x183041);
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.1, 1.46, 0.38) });
  const map = glassDial();
  const dial = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.65, 1.54, 1.31) });
  const face = new THREE.PlaneGeometry();
  const minuteShape = pointer(2.12, 0.154);
  const hourShape = pointer(1.48, 0.215);
  const minutes: THREE.Mesh[] = [];
  const hours: THREE.Mesh[] = [];
  const spire = new THREE.ConeGeometry(1, 1, 8);
  const pyramid = new THREE.CylinderGeometry(0.42, 1, 1, 4).rotateY(Math.PI / 4);
  const crown = new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4);
  const ball = new THREE.SphereGeometry(1, 12, 8);
  block(bronze, 0, 9, 0, 5.45, 18, 5.45);
  block(sandstone, 0, CLOCK_HEIGHT, 0, 5.99, 6.2, 5.99);
  block(iron, 0, 25.33, 0, 5.36, 2.67, 5.36);
  for (const y of [2.4, 4.7, 7.5, 10.3, 13.1, 15.9, 17.45, 17.97, 24, 24.43, 26.44]) {
    const span = y < 17 ? 5.78 : 6.42;
    block(bronze, 0, y - 0.15, 0, span, 0.23, span);
    block(honey, 0, y, 0, span + 0.08, 0.115, span + 0.08);
  }
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const x = side * 2.84;
      const z = end * 2.84;
      block(sandstone, x, 13.7, z, 0.45, 26.3, 0.45);
      block(honey, x * 1.041, 13.69, z * 1.041, 0.29, 26.52, 0.29);
      block(lead, x, 27.46, z, 0.51, 2.55, 0.51, 0, spire);
      block(honey, x, 28.79, z, 0.083, 0.68, 0.083);
    }
  }
  for (let side = 0; side < 4; side++) {
    const yaw = (side * Math.PI) / 2;
    const cos = Math.cos(yaw),
      sin = Math.sin(yaw);
    const panel = (mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) => {
      block(mat, x * cos + z * sin, y, z * cos - x * sin, w, h, d, yaw);
    };
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.552;
      panel(iron, x, 10, 2.74, 0.32, 13.63, 0.07);
      panel(sandstone, x, 10, 2.79, 0.114, 13.48, 0.06);
      panel(side === 0 ? honey : bronze, x + 0.242, 9.82, 2.83, 0.094, 14.8, 0.19);
      panel(honey, x, 25.4, 2.75, 0.124, 1.98, 0.14);
      for (const y of [4, 8.8, 11.62, 14.44, 16.63]) panel(lamp, x, y, 2.79, 0.18, 0.44, 0.04);
    }
    for (let i = -7; i <= 7; i++) panel(i % 2 ? honey : iron, i * 0.374, 17.69, 2.95, 0.211, 0.41, 0.168);
    for (const y of [18.33, 23.65]) panel(honey, 0, y, 3.04, 5.64, 0.124, 0.13);
    for (const x of [-2.67, 2.67]) panel(honey, x, CLOCK_HEIGHT, 3.04, 0.11, 5.33, 0.13);
    // The player can see the front and near side from the embankment.
    if (side === 1 || side === 2) continue;
    const clock = new THREE.Group();
    clock.position.set(sin * 3.03, CLOCK_HEIGHT, cos * 3.03);
    clock.rotation.y = yaw;
    tower.add(clock);
    const glass = new THREE.Mesh(face, dial);
    glass.scale.set(5.24, 5.24, 1);
    clock.add(glass);
    const minute = new THREE.Mesh(minuteShape, iron);
    const hour = new THREE.Mesh(hourShape, iron);
    hour.name = 'hour-hand';
    minute.name = 'minute-hand';
    hour.position.z = 0.048;
    minute.position.z = 0.082;
    hours.push(hour);
    minutes.push(minute);
    clock.add(hour, minute);
    block(bronze, 3.15 * sin, CLOCK_HEIGHT, 3.15 * cos, 0.141, 0.141, 0.141, 0, ball);
  }
  // Stepped slate roof, gilded hips and the small lantern below the fleche.
  block(lead, 0, 28.23, 0, 4.33, 3.56, 4.33, 0, pyramid);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    block(honey, 3.04 * Math.sin(a), 28.23, 3.04 * Math.cos(a), 0.088, 4.34, 0.088, a - Math.PI / 2, cube, 0.616);
  }
  block(honey, 0, 30, 0, 2.8, 0.17, 2.8);
  block(iron, 0, 30.72, 0, 2.38, 1.34, 2.38);
  for (let i = -2; i <= 2; i++) {
    block(lamp, i * 0.422, 30.73, 1.2, 0.19, 0.87, 0.055);
    block(lamp, -1.2, 30.73, i * 0.422, 0.055, 0.87, 0.19);
  }
  block(sandstone, 0, 31.45, 0, 2.7, 0.23, 2.7);
  block(lead, 0, 33.14, 0, 2.02, 3.32, 2.02, 0, crown);
  block(honey, 0, 34.87, 0, 0.108, 1.1, 0.108);
  block(lamp, 0, 35.18, 0, 0.13, 0.13, 0.13, 0, ball);
  addTo(tower);
  function setTime(visitSeconds: number) {
    const seconds = clockSeconds(visitSeconds);
    for (const minute of minutes) minute.rotation.z = (-seconds * Math.PI) / 1800;
    for (const hour of hours) hour.rotation.z = (-seconds * Math.PI) / 21600;
  }
  setTime(0);
  return { tower, map, setTime };
}

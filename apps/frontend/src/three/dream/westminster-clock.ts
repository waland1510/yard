import * as THREE from 'three';
import { clockSeconds } from '../../core/westminster-time';
import { paintTexture } from '../canvas-textures';
import { HEART } from '../confections';
import { DISC } from '../front-shapes';
import { limb } from '../stagecraft/bank-limb';
import { type Point, type Shade, type StreetKit, tinted } from '../street-kit';
import { CLOCK_DEPTH, CLOCK_X } from '../westminster-clock';

const FOOT = -2.46;
const TURN = 0.235;
const DIAL_Y = 21;
const FACE = 3.05;

const inTower = (kit: StreetKit, draw: () => void) => kit.at(CLOCK_X, FOOT, -CLOCK_DEPTH, TURN, draw);

function heartOn(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.5);
  ctx.bezierCurveTo(x - size * 0.95, y - size * 0.1, x - size * 0.45, y - size * 0.75, x, y - size * 0.25);
  ctx.bezierCurveTo(x + size * 0.45, y - size * 0.75, x + size * 0.95, y - size * 0.1, x, y + size * 0.5);
  ctx.fill();
}

export const heartDial = () =>
  paintTexture(512, 512, (ctx) => {
    ctx.translate(256, 256);
    const pearl = ctx.createRadialGradient(0, -40, 20, 0, 0, 256);
    pearl.addColorStop(0, '#fffdfb');
    pearl.addColorStop(0.62, '#ffe9f2');
    pearl.addColorStop(1, '#ffb9d8');
    ctx.fillStyle = pearl;
    ctx.fillRect(-256, -256, 512, 512);
    ctx.lineWidth = 13;
    ctx.strokeStyle = '#ff4f9e';
    ctx.beginPath();
    ctx.arc(0, 0, 246, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffc46b';
    ctx.beginPath();
    ctx.arc(0, 0, 230, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 60; i++) {
      const angle = (i * Math.PI) / 30;
      const [x, y] = [Math.sin(angle), -Math.cos(angle)];
      ctx.fillStyle = i % 15 === 0 ? '#e0187a' : i % 5 === 0 ? '#ff5fa8' : '#ffa0c9';
      if (i % 5 === 0) heartOn(ctx, x * 190, y * 190, i % 15 === 0 ? 58 : 38);
      else ctx.fillRect(x * 214 - 3, y * 214 - 3, 6, 6);
    }
    ctx.fillStyle = 'rgba(255,111,174,.2)';
    heartOn(ctx, 0, 10, 128);
  });

function hand() {
  const heart = new THREE.Shape()
    .moveTo(0, 0.62)
    .bezierCurveTo(-0.12, 0.7, -0.3, 0.76, -0.3, 0.92)
    .bezierCurveTo(-0.3, 1.12, -0.06, 1.12, 0, 0.98)
    .bezierCurveTo(0.06, 1.12, 0.3, 1.12, 0.3, 0.92)
    .bezierCurveTo(0.3, 0.76, 0.12, 0.7, 0, 0.62);
  const stem = new THREE.Shape().moveTo(-0.045, -0.2).lineTo(0.045, -0.2).lineTo(0.045, 0.7).lineTo(-0.045, 0.7);
  return new THREE.ShapeGeometry([stem, heart], 8);
}

/** The two dials that can be seen, and their hands. Two drawing calls. */
export function heartClock(group: THREE.Group, dial: THREE.Texture) {
  const faces = [0, -Math.PI / 2].map((yaw) => {
    const spot = new THREE.Vector3(Math.sin(yaw) * FACE, DIAL_Y, Math.cos(yaw) * FACE);
    return new THREE.Matrix4()
      .makeRotationY(TURN)
      .setPosition(CLOCK_X, FOOT, -CLOCK_DEPTH)
      .multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(spot));
  });
  const pearl = new THREE.MeshBasicMaterial({ map: dial });
  const dials = new THREE.InstancedMesh(new THREE.CircleGeometry(2.38, 48), pearl, 2);
  const hands = new THREE.InstancedMesh(hand(), new THREE.MeshBasicMaterial({ color: 0xd4106e }), 4);
  dials.name = 'heart-dials';
  hands.name = 'heart-hands';
  hands.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  hands.frustumCulled = false;
  faces.forEach((face, i) => {
    dials.setMatrixAt(i, face);
  });
  group.add(dials, hands);
  const pose = new THREE.Object3D();
  const placed = new THREE.Matrix4();
  return (_: number, visitSeconds = 0) => {
    const seconds = clockSeconds(visitSeconds);
    faces.forEach((face, i) => {
      for (const [k, [turn, long, wide]] of [
        [seconds / 21600, 1.35, 1.7],
        [seconds / 1800, 1.95, 1.35],
      ].entries()) {
        pose.position.z = 0.05 + k * 0.04;
        pose.rotation.z = -turn * Math.PI;
        pose.scale.set(wide, long, 1);
        pose.updateMatrix();
        hands.setMatrixAt(i * 2 + k, placed.multiplyMatrices(face, pose.matrix));
      }
    });
    hands.instanceMatrix.needsUpdate = true;
  };
}

const TAIL = (side: number) =>
  new THREE.ExtrudeGeometry(
    new THREE.Shape()
      .moveTo(0, 0.05)
      .bezierCurveTo(side * 0.1, -0.2, side * 0.06, -0.42, side * 0.26, -0.82)
      .lineTo(side * 0.4, -0.66)
      .lineTo(side * 0.6, -0.72)
      .bezierCurveTo(side * 0.4, -0.4, side * 0.42, -0.2, side * 0.14, 0.05),
    { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 6 }
  );

/** A gift ribbon with plump loops. Its knot is at the point given and its loops reach `size` to either side. */
export function giftBow(
  kit: StreetKit,
  [x, y, z]: Point,
  size: number,
  colour: number,
  layer: 'trim' | 'solid' = 'trim'
) {
  const under: Shade = tinted(colour, 0.62);
  const [sides, steps] = kit.fine ? [14, 16] : [8, 8];
  for (const side of [-1, 1]) {
    const loop = limb(
      [
        [0, 0, 0, 0.09],
        [side * 0.22, 0.05, 0.02, 0.2],
        [side * 0.52, 0.13, 0.03, 0.33],
        [side * 0.82, 0.18, 0, 0.36],
        [side * 0.97, 0.19, -0.02, 0.29],
      ],
      { sides, steps }
    );
    kit.shape(loop, layer, colour, [x, y, z], [size, size, size * 0.62]);
    kit.shape(
      DISC,
      layer,
      under,
      [x + side * size * 0.975, y + size * 0.19, z],
      [size * 0.18, size * 0.285, 1],
      [0, (side * Math.PI) / 2, 0]
    );
    const tail = TAIL(side);
    kit.shape(tail, layer, tinted(colour, 0.88), [x, y, z - size * 0.06], [size, size, size]);
    tail.dispose();
    loop.dispose();
  }
  kit.ball(layer, tinted(colour, 0.8), [x, y + size * 0.02, z + size * 0.07], [size * 0.15, size * 0.17, size * 0.17]);
}

export function wrappedTower(kit: StreetKit) {
  const [ribbon, pale] = [0xff5fa8, 0xffc4dd];
  inTower(kit, () => {
    for (let side = 0; side < 4; side++)
      kit.at(0, 0, 0, (side * Math.PI) / 2, () => {
        kit.box('trim', ribbon, [0, 14.3, 2.92], [6.1, 1.15, 0.16]);
        for (const y of [14.3, 15.33]) kit.box('trim', pale, [0, y, 2.95], [6.12, 0.12, 0.16]);
        kit.box('trim', ribbon, [0, 0, 2.86], [1.1, 14.3, 0.12]);
        for (const x of [-0.5, 0.5]) kit.box('trim', pale, [x, 0, 2.88], [0.12, 14.3, 0.13]);
      });
    giftBow(kit, [0, 14.9, 3.5], 4.6, ribbon);
    kit.shape(HEART, 'trim', 0xff5fa8, [0, 35.2, 0], [2.6, 2.6, 2.6]);
  });
}

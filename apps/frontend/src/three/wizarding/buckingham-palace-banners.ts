import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintTexture } from '../canvas-textures';
import { markRestless } from '../mesh-flags';
import type { Ctx } from '../street-atlas';
import type { Stage } from '../world-set';
import { BEASTS, drawBeast, GOLD } from './buckingham-palace-beasts';

const BANNER = { width: 256, height: 640 } as const;

/** Four long banners side by side. What is cut away at the foot stays clear. */
function paintBanners(ctx: Ctx) {
  const { width: w, height: h } = BANNER;
  BEASTS.forEach((beast, i) => {
    ctx.save();
    ctx.translate(i * w, 0);
    ctx.beginPath();
    for (const [x, y] of [
      [4, 0],
      [w - 4, 0],
      [w - 4, h - 90],
      [w / 2, h - 4],
      [4, h - 90],
    ])
      ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = beast.field;
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    for (let k = -6; k < 12; k++) {
      ctx.beginPath();
      ctx.moveTo(k * 64, 0);
      ctx.lineTo(k * 64 + 32, 0);
      ctx.lineTo(k * 64 + 32 + h * 0.5, h);
      ctx.lineTo(k * 64 + h * 0.5, h);
      ctx.fill();
    }
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 16;
    ctx.beginPath();
    for (const [x, y] of [
      [6, -10],
      [6, h - 92],
      [w / 2, h - 12],
      [w - 6, h - 92],
      [w - 6, -10],
    ])
      ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, 26, w, 7);
    ctx.fillRect(0, 440, w, 7);
    ctx.fillRect(0, 492, w, 7);
    ctx.font = '700 32px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(beast.motto, w / 2, 471, w - 44);
    ctx.font = '54px Georgia, serif';
    ctx.fillText('★', w / 2, 546);
    drawBeast(ctx, beast, [w / 2, 240], 1.22);
    ctx.restore();
  });
}

export function paintStandard(ctx: Ctx, w: number, h: number) {
  const [, hare] = BEASTS;
  ctx.beginPath();
  for (const [x, y] of [
    [0, 0],
    [w, 0],
    [w * 0.84, h / 2],
    [w, h],
    [0, h],
  ])
    ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = hare.field;
  ctx.fill();
  ctx.lineWidth = 22;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  drawBeast(ctx, hare, [w * 0.42, h * 0.53], h / 290);
}

/** For the gates: a gold wreath with a beast in the middle, on nothing. */
export function paintCrest(ctx: Ctx, size: number) {
  const [owl] = BEASTS;
  const middle = size * 0.54;
  ctx.fillStyle = GOLD;
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(
      size / 2 + Math.sin(angle) * size * 0.4,
      middle + Math.cos(angle) * size * 0.4,
      size * 0.03,
      size * 0.065,
      -angle + 0.7,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(size / 2, middle, size * 0.37, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = owl.field;
  ctx.beginPath();
  ctx.arc(size / 2, middle, size * 0.34, 0, Math.PI * 2);
  ctx.fill();
  drawBeast(ctx, owl, [size / 2, middle + size * 0.03], size / 450);
}

const MASTS = [-32, -15.6, 15.6, 32];
const ROOF = -42.6;
const CLOTH = { width: 3.5, height: 8.75, top: 28.2 };

export function banners({ group, kit, keep, onTick }: Stage) {
  const { width, height, top } = CLOTH;
  const cloths = MASTS.map((x, i) => {
    const cloth = new THREE.PlaneGeometry(width, height, 3, 12).translate(x, top - height / 2, ROOF + 0.35);
    const { uv } = cloth.attributes;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / BEASTS.length);
    kit.post('trim', 0x4d3a2c, [x, 15, ROOF], 0.11, top - 14);
    kit.rod('trim', 0xc99a45, [x - width / 2 - 0.2, top, ROOF + 0.3], [x + width / 2 + 0.2, top, ROOF + 0.3], 0.09);
    kit.ball('trim', 0xe2b45a, [x, top + 1.15, ROOF], [0.26, 0.34, 0.26]);
    return cloth;
  });
  const geometry = mergeGeometries(cloths);
  for (const cloth of cloths) cloth.dispose();
  const map = keep(paintTexture(BANNER.width * BEASTS.length, BANNER.height, paintBanners));
  const material = new THREE.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.42,
    roughness: 0.9,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  material.userData.surface = 'none';
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'beast-banners';
  markRestless(mesh);
  group.add(mesh);
  const { position } = geometry.attributes;
  const hung = position.clone();
  onTick((t) => {
    for (let i = 0; i < position.count; i++) {
      const [x, y] = [hung.getX(i), hung.getY(i)];
      const slack = (top - y) / height;
      const wave = Math.sin(t * 1.5 - slack * 5 + x * 0.7);
      position.setXYZ(i, x + slack * 0.25 * Math.sin(t * 0.7 + x), y, hung.getZ(i) + slack * 0.55 * wave);
    }
    position.needsUpdate = true;
  });
}

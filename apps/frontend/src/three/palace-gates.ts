import * as THREE from 'three';
import { PARADE_LENGTH } from '../core/guard-march';
import { paintTexture } from './canvas-textures';
import { landmarkDetails } from './landmark-details';
import { markRestless } from './mesh-flags';
import { gateLeaf, type MetalFinishes, raiseMetal } from './palace-ironwork';
import { solidly } from './throng';

// Gilded acanthus scrolls surround a crowned, quartered shield.
function royalBadge() {
  return paintTexture(640, 640, (ctx) => {
    ctx.translate(320, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const gilt = ctx.createLinearGradient(-260, 40, 250, 460);
    for (const [i, c] of ['#ab5509', '#ffdb75', '#fff6bb', '#cc760a', '#ffd776', '#ffab1a'].entries())
      gilt.addColorStop(i / 5, c);
    function stroke(width: number) {
      ctx.strokeStyle = '#532708';
      ctx.lineWidth = width + 6;
      ctx.stroke();
      ctx.strokeStyle = gilt;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    function bead(x: number, y: number, r: number) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fillStyle = gilt;
      ctx.fill();
    }
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.beginPath();
      ctx.moveTo(4, 571);
      ctx.bezierCurveTo(205, 567, 309, 350, 206, 237);
      ctx.bezierCurveTo(102, 125, 133, 379, 207, 277);
      stroke(16);
      for (let j = 0; j < 9; j++) {
        const a = j * 0.165;
        ctx.save();
        ctx.translate(242 * Math.cos(a), 343 + 222 * Math.sin(a));
        ctx.rotate(a + 0.77);
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 44, 0, 0, Math.PI * 2);
        ctx.fillStyle = gilt;
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.moveTo(0, 596);
      ctx.quadraticCurveTo(117, 517, 193, 580);
      ctx.bezierCurveTo(233, 626, 117, 627, 160, 581);
      stroke(14);
      // Arches of the crown.
      ctx.beginPath();
      ctx.moveTo(102, 170);
      ctx.bezierCurveTo(194, 33, 74, 80, 0, 52);
      stroke(13);
      for (let i = 0; i < 5; i++) bead(23 * i, 168, 11);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(0, 197);
    ctx.lineTo(148, 227);
    ctx.bezierCurveTo(145, 426, 103, 470, 0, 526);
    ctx.bezierCurveTo(-103, 470, -145, 426, -148, 227);
    ctx.closePath();
    ctx.fillStyle = '#9e1034';
    ctx.fill();
    stroke(18);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#14245d';
    ctx.fillRect(-142, 344, 142, 184);
    ctx.fillRect(0, 188, 142, 156);
    ctx.beginPath();
    ctx.moveTo(0, 206);
    ctx.lineTo(0, 514);
    ctx.moveTo(-137, 344);
    ctx.lineTo(137, 344);
    stroke(11);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) bead(s * 66, 246 + 34 * i, 11);
      ctx.beginPath();
      ctx.moveTo(s * 48, 370);
      ctx.lineTo(s * 48, 452);
      ctx.moveTo(s * 21, 397);
      ctx.lineTo(s * 75, 397);
      stroke(11);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, 166);
    ctx.moveTo(-25, 35);
    ctx.lineTo(25, 35);
    stroke(12);
    for (const x of [-92, -44, 0, 44, 92]) {
      ctx.beginPath();
      ctx.moveTo(x, 158);
      ctx.lineTo(1.21 * x, 112);
      stroke(12);
      bead(1.21 * x, 112, 15);
    }
  });
}

const SPAN = 4.66;
const DEPTH = 14.69;
const BAR = 0.5;

export function palaceGates(group: THREE.Group, textures: THREE.Texture[], finishes: MetalFinishes | null) {
  const badge = royalBadge();
  textures.push(badge);
  const cut = { map: badge, alphaTest: 0.46, side: THREE.DoubleSide };
  const crest = finishes
    ? new THREE.MeshStandardMaterial({ ...cut, metalness: 0.45, roughness: 0.42 })
    : new THREE.MeshBasicMaterial({ ...cut, color: new THREE.Color(1.49, 1.28, 1) });
  crest.userData.surface = 'none';
  const plain = finishes ? null : plainIron(group);
  const gates = [-1, 1].map((s) => {
    const gate = new THREE.Group();
    gate.name = 'palace-gate';
    gate.position.set(s * SPAN, 0, -DEPTH);
    markRestless(gate);
    group.add(gate);
    if (finishes) raiseMetal(gateLeaf(SPAN, -s), finishes, gate);
    else plain?.(gate, s);
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(2.563, 2.697), crest);
    shield.name = 'palace-crest';
    shield.position.set(-s * (finishes ? SPAN / 2 : 2.804), finishes ? 2.12 : 2.493, finishes ? 0.06 : 0.185);
    if (finishes) shield.scale.setScalar(0.72);
    gate.add(shield);
    return gate;
  });
  const shut = solidly(
    group,
    gates.map((of) => ({
      of,
      at: Array.from({ length: Math.floor(SPAN / BAR) }, (_, i) => [-Math.sign(of.position.x) * (i + 0.5) * BAR, 0, 0]),
      wide: BAR * 0.56,
      tall: 5,
    }))
  );
  return (seconds: number) => {
    const t = seconds % PARADE_LENGTH;
    const openness = THREE.MathUtils.smoothstep(t, 3, 7) - THREE.MathUtils.smoothstep(t, 15, 18.5);
    gates[0].rotation.y = openness * 1.294;
    gates[1].rotation.y = -openness * 1.294;
    shut();
  };
}

function plainIron(group: THREE.Group) {
  const iron = new THREE.MeshStandardMaterial({ color: 0x100f1d, metalness: 0.47, roughness: 0.36 });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xffc04e,
    emissive: 0xcf7512,
    metalness: 0.52,
    roughness: 0.31,
  });
  const leaf = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.93, 1.035, 0.217) });
  const sphere = new THREE.SphereGeometry(1, 10, 8);
  const spear = new THREE.OctahedronGeometry(1);
  const loop = new THREE.TorusGeometry(1, 0.093, 6, 20);
  const fence = landmarkDetails();
  for (const s of [-1, 1]) {
    const x = 17.331 * s;
    for (const y of [0.487, 2.938, 3.243]) {
      fence.block(iron, x, y, -DEPTH, 22.76, 0.129, 0.17);
      fence.block(gold, x, y, -DEPTH + 0.093, 22.76, 0.036, 0.023);
    }
    for (let i = 0; i < 66; i++) {
      const u = s * (6.112 + i * 0.344);
      fence.block(iron, u, 1.829, -DEPTH, 0.043, 3.045, 0.062);
      fence.block(gold, u, 3.435, -DEPTH, 0.077, 0.183, 0.078, 0, spear);
      if (i % 2) fence.block(gold, u, 3.076, -DEPTH + 0.045, 0.144, 0.137, 0.165, 0, loop);
    }
  }
  fence.addTo(group);
  return (gate: THREE.Group, s: number) => {
    const { block, addTo, cube } = landmarkDetails();
    const midpoint = (-s * SPAN) / 2;
    for (const y of [0.256, 0.896, 1.074, 3.541, 3.794]) {
      block(iron, midpoint, y, 0, SPAN, 0.132, 0.142);
      block(gold, midpoint, y, 0.081, SPAN, 0.049, 0.031);
    }
    for (let j = 0; j <= 16; j++) {
      const t = j / 16;
      const u = -s * (0.061 + t * (SPAN - 0.122));
      const y = 3.976 + 1.049 * t * t;
      block(iron, u, y / 2 + 0.093, 0, j % 4 ? 0.052 : 0.122, y - 0.189, 0.092);
      block(gold, u, y + 0.077, 0, 0.046, 0.37, 0.061);
      block(leaf, u, y + 0.337, 0, 0.098, 0.239, 0.098, 0, spear);
      for (const h of [0.57, 3.685, y]) block(gold, u, h, 0.048, 0.098, 0.102, 0.089, 0, sphere);
      if (j % 2 === 0) {
        block(gold, u, y, 0.062, 0.62, 0.1, 0.126, 0, cube, -s * Math.atan(0.456 * t));
        block(leaf, u, 3.651, 0.139, 0.07, 0.073, 0.05, 0, sphere);
      }
      if (j % 2) {
        block(gold, u, 0.594, 0.071, 0.254, 0.248, 0.27, 0, loop);
        block(gold, u, (y + 3.77) / 2, 0.056, 0.251, (y - 3.768) / 2, 0.27, 0, loop);
        for (const sign of [-1, 1]) {
          block(gold, u, 2.317, 0.072, 0.038, 2.41, 0.043, 0, cube, sign * 0.22);
          block(gold, u, 2.301 + sign * 0.893, 0.121, 0.178, 0.253, 0.189, 0, loop);
        }
      }
    }
    block(gold, -s * (SPAN - 0.078), 2.624, 0.093, 0.089, 4.849, 0.095);
    block(gold, -s * (SPAN - 0.109), 5.363, 0, 0.156, 0.34, 0.147, 0, spear);
    addTo(gate);
  };
}

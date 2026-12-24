import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ICE_LEVEL } from '../ice-skaters';
import { lathed, type Profile } from '../lathe';
import { patchMaterial } from '../material-patch';
import { lit } from '../street-kit';
import type { Stage } from '../world-set';

const MIDDLE = -18;
const DEEP = new THREE.Color(0x2566c8);
const PALE = new THREE.Color(0xd6f0ff);
const GATE = { half: 1.75, spring: 3.3, top: 5.6 };

interface Tower {
  x: number;
  z: number;
  r: number;
  high: number;
  spire: number;
  sides: number;
}

const TOWERS: readonly Tower[] = [-1, 1].flatMap((side) => [
  { x: side * 3.35, z: 0, r: 1.12, high: 6.1, spire: 4.9, sides: 8 },
  { x: side * 5.2, z: 0.1, r: 0.74, high: 3.9, spire: 3.2, sides: 6 },
  { x: side * 2.0, z: 0.55, r: 0.3, high: 6.6, spire: 1.9, sides: 6 },
]);

function tower({ x, z, r, high, spire, sides }: Tower) {
  const profile: Profile = [
    [r * 1.22, 0],
    [r * 1.16, high * 0.07],
    [r, high * 0.1],
    [r * 0.94, high * 0.52],
    [r * 1.05, high * 0.545],
    [r * 1.05, high * 0.575],
    [r * 0.9, high * 0.6],
    [r * 0.88, high * 0.88],
    [r * 1.22, high * 0.95],
    [r * 1.26, high],
    [r * 0.98, high + spire * 0.03],
    [r * 0.62, high + spire * 0.3],
    [r * 0.27, high + spire * 0.64],
    [0.02, high + spire],
  ];
  return lathed(profile, sides)
    .rotateY(Math.PI / sides)
    .translate(x, 0, z);
}

function shard(x: number, z: number, tall: number, wide: number, lean: number, turn: number) {
  const crystal: Profile = [
    [wide * 0.8, 0],
    [wide, tall * 0.55],
    [0.01, tall],
  ];
  return lathed(crystal, 5).rotateZ(lean).rotateY(turn).translate(x, 0, z);
}

function gatehouse() {
  const { half, spring, top } = GATE;
  const wall = new THREE.Shape();
  wall.moveTo(-3.1, 0);
  wall.lineTo(-half, 0);
  wall.lineTo(-half, spring);
  wall.quadraticCurveTo(-half, top - 0.7, 0, top);
  wall.quadraticCurveTo(half, top - 0.7, half, spring);
  wall.lineTo(half, 0);
  wall.lineTo(3.1, 0);
  wall.lineTo(3.1, 5.9);
  for (const [x, y] of [
    [1.9, 6.4],
    [1.5, 6.2],
    [0.75, 7.1],
    [0.45, 6.95],
    [0, 8.0],
    [-0.45, 6.95],
    [-0.75, 7.1],
    [-1.5, 6.2],
    [-1.9, 6.4],
    [-3.1, 5.9],
  ])
    wall.lineTo(x, y);
  return new THREE.ExtrudeGeometry(wall, {
    depth: 0.7,
    curveSegments: 6,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 1,
  }).translate(0, 0, -0.35);
}

function curtain(side: number) {
  const wall = new THREE.Shape();
  wall.moveTo(3.9, 0);
  wall.lineTo(5.1, 0);
  wall.lineTo(5.1, 2.7);
  for (let i = 0; i < 4; i++) wall.lineTo(4.95 - i * 0.3, i % 2 ? 2.7 : 3.05);
  wall.lineTo(3.9, 2.8);
  return new THREE.ExtrudeGeometry(wall, { depth: 0.5, bevelEnabled: false }).translate(0, 0, -0.25).scale(side, 1, 1);
}

/** Every facet takes the light its own way, deep blue at the foot and nearly white at the tips. */
function frozen(parts: THREE.BufferGeometry[]) {
  const flat = parts.map((part) => {
    const loose = part.index ? part.toNonIndexed() : part.clone();
    for (const name of Object.keys(loose.attributes)) if (name !== 'position') loose.deleteAttribute(name);
    part.dispose();
    return loose;
  });
  const ice = mergeGeometries(flat);
  for (const part of flat) part.dispose();
  ice.computeVertexNormals();
  const { position } = ice.attributes;
  const [colours, tone] = [new Float32Array(position.count * 3), new THREE.Color()];
  for (let i = 0; i < position.count; i++) {
    const facet = Math.floor(i / 3);
    const spark = Math.abs(Math.sin(facet * 12.9898) * 43758.5453) % 1;
    const up = Math.min(1, position.getY(i) / 10.5);
    tone.copy(DEEP).lerp(PALE, Math.min(1, 0.14 + up * 0.75 + (spark - 0.5) * 0.34));
    colours.set([tone.r, tone.g, tone.b], i * 3);
  }
  return ice.setAttribute('color', new THREE.BufferAttribute(colours, 3));
}

function iceMaterial(fine: boolean) {
  const ice = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.12,
    metalness: 0.08,
    envMapIntensity: fine ? 2.2 : 1,
    transparent: true,
    opacity: 0.8,
  });
  ice.userData.surface = 'none';
  return patchMaterial(ice, 'royal:ice', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float facing = abs(dot(normal, normalize(vViewPosition)));
      totalEmissiveRadiance += vColor.rgb * (.34 + .95 * pow(1. - facing, 2.));
      diffuseColor.a = mix(1., diffuseColor.a, pow(facing, .7));`
    );
  });
}

export function icePalace({ group, fine, kit, atlas }: Stage) {
  const parts = [...TOWERS.map(tower), gatehouse(), curtain(-1), curtain(1)];
  for (const side of [-1, 1]) {
    for (const [x, z, tall, wide, lean, turn] of [
      [6.1, 0.35, 1.7, 0.26, -0.28, 0.2],
      [5.75, 0.95, 1.1, 0.2, -0.2, 1.1],
      [4.4, 0.95, 1.25, 0.22, 0.12, 0.5],
      [4.15, 1.1, 0.7, 0.17, -0.3, 2],
      [2.35, 1.1, 1.0, 0.19, -0.18, 0.4],
      [2.05, 1.2, 0.6, 0.15, 0.2, 1.4],
    ])
      parts.push(shard(side * x, z, tall, wide, side * lean, side * turn));
  }
  const palace = new THREE.Mesh(frozen(parts), iceMaterial(fine));
  palace.name = 'ice-palace';
  palace.position.set(0, ICE_LEVEL - 0.02, MIDDLE);
  palace.castShadow = fine;
  group.add(palace);

  const candle = lit(0xffb562, 2.1);
  const lancet = (x: number, y: number, z: number, turn: number, w: number, h: number) =>
    kit.at(x, ICE_LEVEL + y, MIDDLE + z, turn, () => {
      kit.box('glow', candle, [0, 0, 0], [w, h, 0.05]);
      kit.slab('glow', candle, [0, h, 0], [w * 0.71, w * 0.71, 0.05], [0, 0, Math.PI / 4]);
    });
  for (const { x, z, r, high } of TOWERS) {
    if (r < 0.5) continue;
    const apothem = r * 0.93;
    for (const [turn, y, tall] of [
      [0, 0.18, 0.13],
      [0, 0.36, 0.1],
      [0, 0.68, 0.13],
      [Math.PI / 4, 0.27, 0.1],
      [-Math.PI / 4, 0.27, 0.1],
      [Math.PI / 4, 0.68, 0.13],
      [-Math.PI / 4, 0.68, 0.13],
    ]) {
      const out = apothem * (y > 0.6 ? 0.93 : 1) + 0.03;
      lancet(x + Math.sin(turn) * out, high * y, z + Math.cos(turn) * out, turn, r * 0.22, high * tall);
    }
    kit.ball(
      'glow',
      lit(0xffe2b0, 2.4),
      [x, ICE_LEVEL + high * (r > 1 ? 1.8 : 1.82) + 0.12, MIDDLE + z],
      [0.11, 0.16, 0.11]
    );
  }
  kit.light({ colour: 0x9fd2ff, intensity: 1.1, reach: 13, size: 3 }, [0, 3.2, MIDDLE + 2.4]);

  const name = atlas.cell('ice-name', 512, 84, (ctx, glow, w, h) => {
    const frost = ctx.createLinearGradient(0, 0, 0, h);
    frost.addColorStop(0, '#173a78');
    frost.addColorStop(1, '#0d2350');
    ctx.fillStyle = frost;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#bfe4ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    for (const layer of [ctx, glow]) {
      layer.fillStyle = '#eefaff';
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = '700 47px Georgia, serif';
      layer.fillText('SOMERSET HOUSE', w / 2, h * 0.53, w * 0.9);
    }
  });
  kit.at(0, 0, MIDDLE, 0, () => {
    kit.box('solid', 0x2f63ad, [0, 5.72, 0.98], [4.3, 0.78, 0.06]);
    kit.pane(name, 0, 5.76, 1.05, 4.16, 0.7);
  });
}

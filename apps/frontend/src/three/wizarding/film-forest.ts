import * as THREE from 'three';
import type { CityStage, Clearing } from '../city-look';
import { RIVER } from '../night-river';
import { makeRng, pickFloat } from '../rng';
import { LAKE, TRACK, WOODS } from './film-site';

function pine(sides: number) {
  const cone = new THREE.ConeGeometry(0.24, 1, sides, 1, true).translate(0, 0.5, 0).toNonIndexed();
  cone.computeVertexNormals();
  const { position, normal } = cone.attributes;
  const tints: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const light = 0.5 + 0.35 * position.getY(i) + 0.4 * Math.max(0, normal.getX(i) * 0.6 + normal.getZ(i) * 0.7);
    tints.push(light, light, light * 1.12);
  }
  cone.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  cone.deleteAttribute('uv');
  return cone;
}

const within = ({ x, z, radius }: Clearing, px: number, pz: number) => Math.hypot(px - x, pz - z) < radius - 0.3;

/** Out beyond the last houses London goes on. Here the trees begin. */
export function raiseForest({ group }: CityStage, count: number, sides: number) {
  const rng = makeRng(0xf0e);
  const [river, line] = [RIVER.getSpacedPoints(320), TRACK.getSpacedPoints(150)];
  const near = (points: readonly THREE.Vector3[], x: number, z: number, reach: number) =>
    points.some((at) => Math.abs(at.x - x) < reach && Math.abs(at.z - z) < reach);
  const pose = new THREE.Object3D();
  const [greens, tint] = [[0x1b3a34, 0x24453a, 0x182f33, 0x2c4636], new THREE.Color()];
  const trees = new THREE.InstancedMesh(pine(sides), new THREE.MeshBasicMaterial({ vertexColors: true }), count);
  let planted = 0;
  for (let tries = 0; planted < count && tries < count * 6; tries++) {
    const shore = tries % (count / 130) < 1;
    const [turn, bank] = [rng() * Math.PI * 2, pickFloat(rng, -0.4, 0.6)];
    const [x, z] = shore
      ? [LAKE.x + Math.cos(turn) * (LAKE.wide + bank), LAKE.z + Math.sin(turn) * (LAKE.deep + bank)]
      : [pickFloat(rng, -122, 122), pickFloat(rng, -104, 104)];
    if (!shore) {
      if (Math.hypot((x - LAKE.x) / LAKE.wide, (z - LAKE.z) / LAKE.deep) < 1.02) continue;
      if (!WOODS.some((wood) => within(wood, x, z))) continue;
    }
    if (near(river, x, z, 2.9) || near(line, x, z, 1.1)) continue;
    const tall = pickFloat(rng, 0.8, 1.75) * (shore ? 0.7 : 1);
    pose.position.set(x, 0, z);
    pose.rotation.set(pickFloat(rng, -0.05, 0.05), rng() * 3, pickFloat(rng, -0.05, 0.05));
    pose.scale.set(tall * pickFloat(rng, 0.9, 1.3), tall, tall * pickFloat(rng, 0.9, 1.3));
    pose.updateMatrix();
    trees.setMatrixAt(planted, pose.matrix);
    trees.setColorAt(
      planted,
      tint.setHex(greens[Math.floor(rng() * greens.length)]).multiplyScalar(pickFloat(rng, 0.45, 0.95))
    );
    planted++;
  }
  trees.count = planted;
  trees.name = 'forest';
  trees.frustumCulled = false;
  group.add(trees);
}

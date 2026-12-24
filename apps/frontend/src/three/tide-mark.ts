import * as THREE from 'three';
import { each, lumps } from './decal-tools';
import { PixelSheet } from './pixel-sheet';
import { makeRng } from './rng';

const TILE = 8;
const SHEET = { x: 0, y: 0, w: 512, h: 64 };
const BELOW = 0.05;

const share = (value: number) => Math.min(1, Math.max(0, value));

let weed: THREE.DataTexture | null = null;

function weedTexture(): THREE.DataTexture {
  if (weed) return weed;
  const sheet = new PixelSheet(SHEET.w, SHEET.h, [40, 44, 30]);
  const paint = () => {
    const rng = makeRng(4217);
    const [broad, strands, grit] = [lumps(rng, 512, 14), lumps(rng, 512, 96), lumps(rng, 512, 210)];
    each(SHEET, (x, y, _, v) => {
      const reach = broad(x, 0) * 0.45 + strands(x, 0) * 0.55;
      sheet.blend(x, y, 33, 31, 27, share((0.68 + 0.3 * reach - v) * 6) * (0.5 + 0.2 * grit(x, y)));
      const tone = 0.62 + 0.6 * grit(y, x) + 0.25 * strands(x, y);
      sheet.blend(x, y, 46 * tone, 55 * tone, 25 * tone, share((0.3 + 0.42 * reach - v) * 9) * 0.94);
    });
  };
  weed = sheet.texture([paint]);
  weed.wrapS = THREE.RepeatWrapping;
  return weed;
}

type Foot = readonly [x: number, z: number];

/** Each wall is given by the corners of its foot, from left to right as seen from the water. */
export function tideMark(walls: readonly (readonly Foot[])[], level: number, height: number) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (const feet of walls) {
    let run = 0;
    feet.forEach(([x, z], i) => {
      const base = positions.length / 3;
      if (i) {
        run += Math.hypot(x - feet[i - 1][0], z - feet[i - 1][1]);
        index.push(base - 2, base, base + 1, base - 2, base + 1, base - 1);
      }
      positions.push(x, level - BELOW, z, x, level + height, z);
      uvs.push(run / TILE, 0, run / TILE, 1);
    });
  }
  const geometry = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    .setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    .setIndex(index);
  geometry.computeVertexNormals();
  const mark = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ map: weedTexture(), transparent: true, depthWrite: false, roughness: 0.62 })
  );
  mark.name = 'tide-mark';
  mark.receiveShadow = true;
  return mark;
}

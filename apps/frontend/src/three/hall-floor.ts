import * as THREE from 'three';
import { sewn } from './front-shapes';
import { type Layer, type Shade, type StreetKit, shade } from './street-kit';

const WHITE = new THREE.Color(1, 1, 1);

interface Floor {
  from: readonly [x: number, y: number, z: number];
  wide: number;
  deep: number;
  tile: number;
  colours: readonly Shade[];
  light?: (x: number, z: number) => number;
}

export function chequers(kit: StreetKit, layer: Layer, floor: Floor) {
  const { from, wide, deep, tile, colours, light = () => 1 } = floor;
  const [left, y, front] = from;
  const [across, along] = [Math.ceil(wide / tile), Math.ceil(deep / tile)];
  const [w, d] = [wide / across, deep / along];
  const tones = colours.map(shade);
  const tiles = sewn(
    Array.from({ length: across * along }, (_, n) => {
      const [i, k] = [n % across, Math.floor(n / across)];
      const [x, z] = [left + i * w, front - k * d];
      const corner = (cx: number, cz: number) =>
        ({
          at: [cx, y, cz],
          facing: [0, 1, 0],
          uv: [0, 0],
          tone: tones[(i + k) % tones.length].clone().multiplyScalar(light(cx, cz)),
        }) as const;
      return [corner(x, z), corner(x + w, z), corner(x + w, z - d), corner(x, z - d)] as const;
    })
  );
  kit.shape(tiles, layer, WHITE, [0, 0, 0], [1, 1, 1]);
  tiles.dispose();
}

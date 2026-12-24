import * as THREE from 'three';
import { patchMaterial } from '../material-patch';

export interface Piece {
  /** On the sheet, in pixels from its top left corner. */
  cell: readonly [x: number, y: number, width: number, height: number];
  /** Where its pivot hangs in the picture, in metres. */
  at: readonly [x: number, y: number];
  size: readonly [width: number, height: number];
  /** As a part of the size, from the bottom left. */
  pivot?: readonly [x: number, y: number];
}

export interface Move {
  x?: number;
  y?: number;
  turn?: number;
  wide?: number;
  tall?: number;
}

const CORNERS = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

/** Pieces cut out of one painted sheet, like a paper theatre: one drawing call, back to front. `frame` hides the rest. */
export function livingPicture<Name extends string>(
  name: string,
  sheet: THREE.CanvasTexture,
  [sheetWidth, sheetHeight]: readonly [number, number],
  pieces: readonly (readonly [Name, Piece])[],
  frame: Name,
  brightness = 1
) {
  const position = new THREE.BufferAttribute(new Float32Array(pieces.length * 12), 3).setUsage(THREE.DynamicDrawUsage);
  const uvs = pieces.flatMap(([, { cell }]) =>
    CORNERS.flatMap(([u, v]) => [
      (cell[0] + 0.5 + u * (cell[2] - 1)) / sheetWidth,
      1 - (cell[1] + cell[3] - 0.5 - v * (cell[3] - 1)) / sheetHeight,
    ])
  );
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(pieces.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((corner) => i * 4 + corner)));
  const paint = new THREE.MeshBasicMaterial({
    map: sheet,
    color: new THREE.Color().setScalar(brightness),
    transparent: true,
    depthWrite: false,
  });
  const edges = { value: new THREE.Vector4() };
  const picture = new THREE.Mesh(
    geometry,
    patchMaterial(paint, 'cut-to-frame', (shader) => {
      shader.uniforms.edges = edges;
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'varying vec2 onPicture;\nvoid main() {')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nonPicture = position.xy;');
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'varying vec2 onPicture;\nuniform vec4 edges;\nvoid main() {')
        .replace(
          '#include <map_fragment>',
          'if (any(lessThan(onPicture, edges.xy)) || any(greaterThan(onPicture, edges.zw))) discard;\n#include <map_fragment>'
        );
    })
  );
  picture.name = name;
  picture.frustumCulled = false;
  const places = new Map(pieces.map(([key, piece], i) => [key, { piece, first: i * 4 }]));

  function move(key: Name, { x = 0, y = 0, turn = 0, wide = 1, tall = 1 }: Move) {
    const place = places.get(key);
    if (!place) return;
    const { at, size, pivot = [0.5, 0.5] } = place.piece;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    CORNERS.forEach(([u, v], i) => {
      const [dx, dy] = [(u - pivot[0]) * size[0] * wide, (v - pivot[1]) * size[1] * tall];
      position.setXYZ(place.first + i, at[0] + x + dx * cos - dy * sin, at[1] + y + dx * sin + dy * cos, 0);
    });
    position.needsUpdate = true;
  }
  for (const [key] of pieces) move(key, {});
  const corner = (places.get(frame)?.first ?? 0) * 3;
  const { array } = position;
  edges.value.set(array[corner], array[corner + 1], array[corner + 6], array[corner + 7]);
  return { picture, move };
}

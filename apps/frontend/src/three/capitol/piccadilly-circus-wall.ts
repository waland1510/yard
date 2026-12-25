import * as THREE from 'three';
import { FACETS } from '../stagecraft/piccadilly-circus-plan';
import { fragmentShader, ID, vertexShader } from './piccadilly-circus-shader';
import { CELLS, type Picture, SHEET } from './piccadilly-circus-sheet';

const { smoothstep } = THREE.MathUtils;

interface Item {
  seconds: number;
  /** From left to right. Without pictures, the hunters' badge has the wall. */
  show?: readonly [Picture, Picture, Picture];
}

const PROGRAMME: readonly Item[] = [
  { seconds: 8, show: ['hair', 'mandatory', 'wanted'] },
  { seconds: 8, show: ['wanted', 'host', 'odds'] },
  { seconds: 7.5 },
  { seconds: 6.5, show: ['rose', 'standBy', 'rose'] },
  { seconds: 8, show: ['odds', 'calm', 'hair'] },
];
const LOOP = PROGRAMME.reduce((sum, { seconds }) => sum + seconds, 0);

const [FOOT, HEIGHT, OUT] = [4.45, 11.8, 0.43];
const TICKER = { foot: 3.29, height: 0.66 };
const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

function screens(fine: boolean) {
  const [position, uv, panel, place, index]: number[][] = [[], [], [], [], []];
  function hang(
    { x, z, yaw }: (typeof FACETS)[number],
    middle: number,
    foot: number,
    [w, h]: readonly [number, number],
    out: number,
    along: number,
    number: number
  ) {
    const first = position.length / 3;
    for (const [u, v] of corners) {
      const across = middle + (u - 0.5) * w;
      position.push(
        x + across * Math.cos(yaw) + out * Math.sin(yaw),
        foot + v * h,
        z - across * Math.sin(yaw) + out * Math.cos(yaw)
      );
      uv.push(u, v);
      panel.push(number);
      place.push(along + (u - 0.5) * w, v * h);
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  for (const facet of FACETS) {
    const { side, middle } = facet;
    const along = side * 14.1 + middle;
    hang(facet, middle + side * 0.24, FOOT, [side ? 9.9 : 16.56, HEIGHT], OUT, along, side);
    hang(facet, middle, TICKER.foot, [side ? 10.4 : 16.7, TICKER.height], fine ? 0.79 : 1.02, along, 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('panel', new THREE.Float32BufferAttribute(panel, 1));
  geometry.setAttribute('place', new THREE.Float32BufferAttribute(place, 2));
  geometry.setIndex(index);
  return geometry;
}

const cells = Object.values(CELLS).map(
  ([x, y, w, h]) => new THREE.Vector4(x / SHEET[0], 1 - (y + h) / SHEET[1], w / SHEET[0], h / SHEET[1])
);

/** Three walls of pictures and the news below them, in one drawing call. The first item starts when the player arrives. */
export function programme(group: THREE.Group, sheet: THREE.Texture, fine: boolean) {
  const uniforms = {
    sheet: { value: sheet },
    cells: { value: cells },
    showing: { value: new THREE.Vector3() },
    time: { value: 0 },
    since: { value: 0 },
    tear: { value: 0 },
    fire: { value: 0 },
  };
  const wall = new THREE.Mesh(
    screens(fine),
    new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: fragmentShader(fine), fog: false })
  );
  wall.name = 'capitol-screens';
  group.add(wall);
  return (t: number, visitSeconds = t) => {
    let since = visitSeconds % LOOP;
    let i = 0;
    while (since >= PROGRAMME[i].seconds) since -= PROGRAMME[i++].seconds;
    const { show, seconds } = PROGRAMME[i];
    const { length } = PROGRAMME;
    const before = PROGRAMME[(i + length - 1) % length];
    const next = PROGRAMME[(i + 1) % length];
    if (show) uniforms.showing.value.set(ID[show[0]], ID[show[1]], ID[show[2]]);
    uniforms.fire.value = show ? 0 : 1;
    uniforms.time.value = t;
    uniforms.since.value = visitSeconds < 0.05 ? 6 : since;
    const opening = !show || !before.show ? 1 - smoothstep(since, 0, 1) : 0;
    const closing = !show || !next.show ? smoothstep(since, seconds - 1.5, seconds) : 0;
    uniforms.tear.value = Math.max(opening, closing, 0.7 * smoothstep(since, seconds - 0.22, seconds));
  };
}

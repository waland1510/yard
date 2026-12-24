import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Ashlar } from './ashlar';
import { raiseFronts } from './carved-front';
import { ledge } from './front-shapes';
import { markLamp } from './lamp-light';
import { makeRng } from './rng';
import { raiseDisplays, showcase } from './shop-window';
import { lit, type Point, type Shade, StreetKit } from './street-kit';

const FRONT = 23;
const GRANITE = 0x4a414c;
const FAIENCE = 0xc6b591;
const BRASS = 0x8a6a38;
const VELVET = 0x6d1024;
const RUBY = lit(0xff1c3a, 2.6);
const CREAM = lit(0xffd49a, 2.3);
const BULB_GLOW = lit(0xffb45c, 5);
const DOORS = 7.9;

function neon(kit: StreetKit, colour: Shade, points: readonly Point[], radius = 0.03) {
  for (let i = 1; i < points.length; i++) kit.rod('glow', colour, points[i - 1], points[i], radius);
}

function starPoint(i: number, radius: number): [number, number] {
  const r = i % 2 ? radius * 0.45 : radius;
  return [r * Math.sin((i * Math.PI) / 5), r * Math.cos((i * Math.PI) / 5)];
}

function facetedStar(radius: number, rise: number): THREE.BufferGeometry {
  const corners = Array.from({ length: 10 }, (_, i) => {
    const [a, b] = [starPoint(i, radius), starPoint((i + 1) % 10, radius)];
    return [0, 0, rise, b[0], b[1], 0, a[0], a[1], 0];
  }).flat();
  const star = new THREE.BufferGeometry();
  star.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  star.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(60).fill(0), 2));
  star.computeVertexNormals();
  return star;
}

function crown(kit: StreetKit, granite: Ashlar) {
  for (let i = 0; i < 4; i++) {
    const width = 14.4 - i * 2.87;
    const y = 9.67 + i * 0.86;
    const z = -22.85 - i * 0.12;
    granite.box(GRANITE, [0, y + 0.45, z - 2], [width, 0.9, 4]);
    for (let x = -width / 2 + 0.24; x < width / 2; x += 0.48) {
      kit.box('trim', 0x5d5260, [x, y, z + 0.04], [0.2, 0.78, 0.12]);
    }
    kit.box('trim', FAIENCE, [0, y + 0.8, z + 0.08], [width + 0.16, 0.12, 0.4]);
    neon(kit, CREAM, [
      [-width / 2, y + 0.74, z + 0.2],
      [width / 2, y + 0.74, z + 0.2],
    ]);
  }
  const [cx, cy, cz] = [0, 10.67, -22.2];
  const star = facetedStar(1.3, 0.34);
  kit.shape(star, 'trim', 0xd29a3e, [cx, cy, cz], [1, 1, 1]);
  star.dispose();
  const outline = Array.from({ length: 11 }, (_, i): Point => {
    const [x, y] = starPoint(i % 10, 1.42);
    return [cx + x, cy + y, cz + 0.05];
  });
  neon(kit, BULB_GLOW, outline, 0.045);
  for (let i = -7; i <= 7; i++) {
    const angle = i * 0.191;
    const length = 2.75 + Math.abs(i) * 0.19;
    const at = (r: number, z: number): Point => [Math.sin(angle) * r, 10.06 + Math.cos(angle) * r, z];
    kit.rod('trim', BRASS, at(1, cz - 0.1), at(length, cz - 0.1), 0.055);
    if (i % 2 === 0) neon(kit, CREAM, [at(1.7, cz - 0.02), at(length, cz - 0.02)], 0.026);
  }
}

function framed(kit: StreetKit, [x, y, z]: Point, w: number, h: number, bar: number, out: number) {
  for (const side of [-1, 1]) {
    kit.box('trim', BRASS, [x + side * (w / 2 + bar / 2), y - bar, z + out / 2], [bar, h + bar * 2, out]);
    kit.box('trim', BRASS, [x, side < 0 ? y - bar : y + h, z + out / 2], [w, bar, out]);
  }
}

function tower(kit: StreetKit, granite: Ashlar, side: number) {
  const x = side * 9.66;
  const face = -22.08;
  granite.box(GRANITE, [x, 5.7, -23.9], [5.24, 11.4, 3.64]);
  kit.box('trim', 0x2a242c, [x, 0, face + 0.1], [5.36, 0.86, 0.5]);
  ledge(kit, BRASS, [x, 0.86, face], [5.36, 0.05, 0.36]);
  for (const edge of [-1, 1]) {
    const px = x + edge * 2.28;
    kit.box('trim', FAIENCE, [px, 0.9, face + 0.08], [0.66, 10.3, 0.3]);
    for (const flute of [-0.2, 0, 0.2]) {
      kit.rod('trim', FAIENCE, [px + flute, 1.1, face + 0.24], [px + flute, 11, face + 0.24], 0.085);
    }
    kit.box('trim', FAIENCE, [px, 11, face + 0.1], [0.74, 0.2, 0.44]);
    const inner = px - edge * 0.42;
    neon(kit, CREAM, [
      [inner, 1.2, face + 0.1],
      [inner, 11, face + 0.1],
    ]);
  }
  for (let j = 0; j < 3; j++) {
    const [w, y, d] = [5.5 - 0.86 * j, 11.3 + 0.36 * j, 2.2 - j * 0.3];
    kit.box('trim', FAIENCE, [x, y, face - d / 2 + 0.36 - j * 0.12], [w, 0.36, d]);
    const z = face + 0.42 - j * 0.12;
    neon(kit, RUBY, [
      [x - w / 2, y + 0.2, z - 1],
      [x - w / 2 - 0.03, y + 0.2, z],
      [x + w / 2 + 0.03, y + 0.2, z],
      [x + w / 2, y + 0.2, z - 1],
    ]);
  }
  for (let i = 0; i < 5; i++) {
    const w = 3.5 - 0.62 * i;
    kit.box('trim', FAIENCE, [x, 9.86 + i * 0.22, face], [w, 0.12, 0.2 + (4 - i) * 0.04]);
  }
  framed(kit, [x, 2.75, face], 3.84, 6.84, 0.14, 0.4);
  kit.box('trim', 0x2a242c, [x, 9.72, face + 0.3], [4.2, 0.12, 0.6]);
  neon(kit, lit(0xffe6bf, 3), [
    [x - 1.85, 9.52, face + 0.3],
    [x + 1.85, 9.52, face + 0.3],
  ]);
  for (let i = -1; i <= 1; i++) framed(kit, [x + i * 1.24, 1.12, face], 0.86, 1.29, 0.05, 0.12);
}

function bills(group: THREE.Group, films: THREE.Texture) {
  const cards = [-1, 1].flatMap((side) =>
    [-1, 0, 1].map((i) => {
      const card = new THREE.PlaneGeometry(0.86, 1.29).translate(side * 9.66 + i * 1.24, 1.765, -22.04);
      const { uv } = card.attributes;
      for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + ((i + 4 + side) % 3)) / 3);
      return card;
    })
  );
  const sheets = new THREE.Mesh(mergeGeometries(cards), new THREE.MeshBasicMaterial({ map: films }));
  sheets.name = 'premiere-bills';
  group.add(sheets);
  for (const card of cards) card.dispose();
}

function chasingBulbs(group: THREE.Group) {
  const bulb = new THREE.SphereGeometry(0.075, 8, 6);
  const spot = new THREE.Matrix4();
  const circuits = [0, 1, 2].map((phase) => {
    const glow = new THREE.MeshBasicMaterial({ color: BULB_GLOW });
    const places = Array.from({ length: 57 }, (_, i) => i).filter((i) => i % 3 === phase);
    const mesh = new THREE.InstancedMesh(bulb, glow, places.length * 2);
    places.forEach((i, k) => {
      for (const row of [0, 1])
        mesh.setMatrixAt(k * 2 + row, spot.makeTranslation((i - 28) * 0.254, 4.12 + row * 2.36, -19.31));
    });
    group.add(mesh);
    return { glow, phase };
  });
  return (t: number) => {
    for (const { glow, phase } of circuits) {
      const swell = 0.5 + 0.5 * Math.cos(t * 3.1 - (phase * Math.PI * 2) / 3);
      glow.color.copy(BULB_GLOW).multiplyScalar(0.42 + 0.58 * swell);
    }
  };
}

function marquee(kit: StreetKit) {
  const [w, z] = [14.6, -19.62];
  kit.box('trim', 0x2b2027, [0, 4.06, -21.42], [w, 2.5, 3.5]);
  kit.box('trim', BRASS, [0, 6.56, -21.3], [w + 0.1, 0.1, 3.7]);
  for (const y of [4, 6.36]) {
    kit.box('trim', BRASS, [0, y, z + 0.12], [w + 0.1, 0.24, 0.34]);
    neon(kit, RUBY, [
      [-w / 2, y + (y > 5 ? 0.3 : -0.05), z + 0.22],
      [w / 2, y + (y > 5 ? 0.3 : -0.05), z + 0.22],
    ]);
  }
  for (const side of [-1, 1]) kit.box('trim', BRASS, [side * (w / 2 - 0.12), 4, z + 0.12], [0.34, 2.6, 0.34]);
  kit.slab('trim', 0x9c8152, [0, 4.015, -21.3], [w - 0.2, 0.05, 3.4]);
  for (let i = 0; i <= 14; i++) kit.slab('trim', 0x6b5230, [(i / 14 - 0.5) * 14.2, 3.95, -21.3], [0.07, 0.1, 3.4]);
  for (let row = 0; row < 5; row++) kit.slab('trim', 0x6b5230, [0, 3.95, -22.96 + row * 0.82], [14.2, 0.1, 0.07]);
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 14; i++) {
      const at: Point = [((i + 0.5) / 14 - 0.5) * 14.2, 3.93, -22.55 + row * 0.82];
      kit.ball('glow', BULB_GLOW, at, [0.1, 0.05, 0.1]);
    }
  }
}

function drapesAndLanterns(kit: StreetKit) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const x = side * (4.42 + i * 0.185);
      kit.rod('trim', i % 3 ? VELVET : 0x570c1c, [x, 0.1, -22.72], [x, 4, -22.76], 0.105);
    }
    kit.box('trim', BRASS, [side * 5.55, 0.08, -22.7], [2.6, 0.16, 0.3]);
    for (const at of [4.12, 6.94]) {
      const x = side * at;
      kit.box('trim', BRASS, [x, 0, -22.55], [0.42, 4, 0.5]);
      for (const y of [1.62, 3.5]) kit.box('trim', FAIENCE, [x, y, -22.26], [0.4, 0.08, 0.34]);
      for (let i = -2; i <= 2; i++) {
        const [dx, dz] = [Math.sin(i * 0.62) * 0.13, Math.cos(i * 0.62) * 0.13];
        kit.rod('glow', CREAM, [x + dx, 1.7, -22.27 + dz], [x + dx, 3.5, -22.27 + dz], 0.034);
      }
    }
  }
}

function foyer(kit: StreetKit, goods: StreetKit) {
  const z = -22.7;
  const leaf = DOORS / 8;
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * leaf;
    for (const edge of [-1, 1]) kit.box('trim', BRASS, [x + edge * (leaf / 2 - 0.035), 0, z], [0.06, 2.72, 0.08]);
    for (const [y, h] of [
      [0.04, 0.26],
      [2.36, 0.07],
      [2.66, 0.12],
    ]) {
      kit.box('trim', BRASS, [x, y, z], [leaf, h, 0.08]);
    }
    const grip = x + (i % 2 ? -1 : 1) * leaf * 0.36;
    kit.rod('trim', 0xe2c283, [grip, 0.95, z + 0.09], [grip, 1.65, z + 0.09], 0.02);
  }
  for (let i = 0; i <= 8; i++) kit.box('trim', BRASS, [(i - 4) * leaf, 2.78, z], [0.05, 1.2, 0.06]);
  const depth = 6;
  goods.at(0, 0, z - 0.04, 0, () => {
    showcase(goods, { width: DOORS, height: 3.9, depth, sill: 0.06, back: 0x8d3a30, floor: 0x5d1420 });
    for (let i = 0; i < 9; i++) {
      for (let j = i % 2; j < 7; j += 2) {
        goods.sheet('solid', 0xb08a55, [(i - 4.5) * 0.87, 0.07, -j * 0.84], [0.87, 0, 0], [0, 0, -0.84]);
      }
    }
    for (let step = 0; step < 9; step++) {
      const [y, back] = [0.06 + step * 0.17, -3.5 - step * 0.27];
      goods.box('solid', 0xc9b48c, [0, 0.06, back - 0.14], [2.9, y - 0.06 + 0.17, 0.28]);
      goods.box('solid', 0x8c1a2c, [0, y + 0.17, back - 0.13], [1.9, 0.015, 0.29]);
    }
    for (const side of [-1, 1]) {
      const rail = side * 1.42;
      goods.rod('solid', 0xc79a4e, [rail, 1.12, -3.3], [rail, 2.65, -5.75], 0.04);
      for (let i = 0; i < 8; i++) {
        const [y, back] = [0.2 + i * 0.19, -3.4 - i * 0.3];
        goods.rod('solid', 0xc79a4e, [rail, y, back], [rail, y + 0.95, back], 0.018);
      }
      goods.rod('solid', 0xd7c49e, [side * 2.05, 0.06, -3.1], [side * 2.05, 3.96, -3.1], 0.17);
      for (const y of [0.06, 3.7]) goods.box('solid', 0xc79a4e, [side * 2.05, y, -3.1], [0.46, 0.2, 0.46]);
      neon(goods, CREAM, [
        [side * 1.5, 3.6, -5.9],
        [side * 1.5, 1.75, -5.9],
      ]);
      goods.box('solid', 0x5c2a1e, [side * 3.05, 0.06, -2.7], [1.5, 1.05, 0.7], 0xa9793f);
      goods.box('solid', 0xc79a4e, [side * 3.05, 1.11, -2.7], [1.56, 0.05, 0.76]);
    }
    goods.sheet('solid', 0xe8b765, [-1.4, 1.7, -5.94], [2.8, 0, 0], [0, 2, 0], 0xf6dfa8);
    goods.box('solid', 0x9c1d2c, [2.75, 1.16, -2.7], [0.66, 0.24, 0.5]);
    goods.box('solid', 0xf0c766, [2.75, 1.4, -2.7], [0.58, 0.42, 0.42], 0xffe39a);
    goods.box('solid', 0x9c1d2c, [2.75, 1.96, -2.7], [0.7, 0.16, 0.54]);
    for (const dx of [-0.31, 0.31]) goods.box('solid', 0xc79a4e, [2.75 + dx, 1.4, -2.46], [0.03, 0.56, 0.03]);
    for (let i = 0; i < 5; i++) {
      goods.rod(
        'solid',
        i % 2 ? 0xd8d0c4 : 0xb42a3a,
        [3.3 + i * 0.09, 1.16, -2.6],
        [3.3 + i * 0.09, 1.34, -2.6],
        0.035
      );
    }
    goods.box('solid', 0xc79a4e, [-3.05, 1.16, -2.7], [1.3, 1.2, 0.05], 0xe7cf96);
    goods.sheet('solid', 0x2b2230, [-3.6, 1.24, -2.66], [1.1, 0, 0], [0, 0.96, 0], 0x5a4650);
    for (let ring = 0; ring < 3; ring++) {
      for (let i = 0; i < 12; i++) {
        const a = (i + ring * 0.5) * (Math.PI / 6);
        const r = 0.62 - ring * 0.2;
        const at: Point = [Math.sin(a) * r, 3.3 - ring * 0.18, -2.1 + Math.cos(a) * r];
        goods.ball('glow', lit(0xffe0b0, 3.6), at, [0.045, 0.07, 0.045]);
      }
      goods.rod('solid', 0xc79a4e, [0, 3.35 - ring * 0.18, -2.1], [0, 3.38 - ring * 0.18, -2.1], 0.6 - ring * 0.2);
    }
    goods.rod('solid', 0xc79a4e, [0, 3.3, -2.1], [0, 3.96, -2.1], 0.02);
  });
}

export function premiereFront(group: THREE.Group, films: THREE.Texture) {
  const kit = new StreetKit(true, makeRng(1937));
  const goods = new StreetKit(true, makeRng(1938));
  const granite = new Ashlar();
  for (const side of [-1, 1]) granite.box(GRANITE, [side * 8.1, 4.9, -FRONT - 3.5], [8.2, 9.8, 7]);
  granite.box(GRANITE, [0, 6.9, -FRONT - 3.5], [8.1, 5.8, 7]);
  crown(kit, granite);
  kit.box('trim', 0x3a1220, [0, 6.86, -22.86], [14.4, 2.62, 0.5]);
  framed(kit, [0, 7.4, -22.61], 13.2, 1.78, 0.13, 0.26);
  neon(kit, RUBY, [
    [-6.55, 7.46, -22.42],
    [6.55, 7.46, -22.42],
    [6.55, 9.12, -22.42],
    [-6.55, 9.12, -22.42],
    [-6.55, 7.46, -22.42],
  ]);
  for (const side of [-1, 1]) tower(kit, granite, side);
  marquee(kit);
  drapesAndLanterns(kit);
  foyer(kit, goods);
  granite.raise({ kind: 'panel', seed: 1937, wear: 0.4 }, group);
  raiseFronts(kit, { recipe: { kind: 'panel', seed: 1937 }, shine: 1 }, group);
  raiseDisplays(goods, new THREE.Color(1.5, 1.15, 0.72), group);
  for (const side of [-1, 1]) {
    markLamp(group, { colour: 0xffd2a0, intensity: 1.7, reach: 13, size: 1.2 }, { x: side * 9.66, y: 1.1, z: -20.1 });
  }
  markLamp(group, { colour: 0xffc890, intensity: 1.4, reach: 9, size: 1.2 }, { x: 0, y: 7.3, z: -20 });
  bills(group, films);
  return chasingBulbs(group);
}

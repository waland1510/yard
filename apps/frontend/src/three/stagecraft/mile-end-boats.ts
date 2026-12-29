import * as THREE from 'three';
import { darker } from '../court-kit';
import { PEA } from '../goods-shapes';
import { patchMaterial } from '../material-patch';
import type { UvRect } from '../mesh-batch';
import { makeRng, pickFloat } from '../rng';
import type { Painter } from '../street-atlas';
import { DOME, lit, type Point, type StreetKit } from '../street-kit';
import { bookFlock } from '../wizard-books';
import { flask } from '../wizard-flasks';
import { bookPile, cauldron, glassLantern, IRON } from '../wizard-props';

type Rng = () => number;

/** The plain narrowboats stand a little taller. */
export const roofOf = ({ fine }: StreetKit) => (fine ? 1.8 : 2.12);
const [OAK, BRASS] = [0x5a3b26, 0xc79a45];

const BREWS = [0x59f08a, 0xb06bff, 0xffa629, 0x4fc8ff, 0xff4f7d];

export interface Berth {
  at: Point;
  yaw: number;
}
/** Where London's narrowboats lie, by the side of the canal. */
export function berths(london: THREE.Group): Berth[] {
  const boats: Berth[] = [];
  london.traverse(({ name, position, rotation }) => {
    if (name === 'narrowboat') boats.push({ at: [position.x, 0.075, position.z], yaw: rotation.y });
  });
  return boats.sort((a, b) => a.at[0] - b.at[0]);
}

function board(kit: StreetKit, sign: UvRect, z: number, facing: 1 | -1) {
  kit.at(0, roofOf(kit), z, facing > 0 ? 0 : Math.PI, () => {
    for (const side of [-1, 1]) {
      kit.post('solid', OAK, [side * 0.86, -0.25, -0.06], 0.055, 2.3);
      kit.shape(PEA, 'trim', BRASS, [side * 0.86, 2.1, -0.06], [0.075, 0.09, 0.075]);
    }
    kit.slab('solid', OAK, [0, 1.42, -0.05], [2.34, 1, 0.06]);
    kit.pane(sign, 0, 0.96, 0, 2.24, 0.92);
    for (const side of [-1, 1]) {
      kit.slab('solid', darker(OAK, 0.7), [side * 0.5, 1.42, -0.1], [0.09, 0.86, 0.04]);
      kit.rod('trim', IRON, [side * 0.86, 1.98, -0.04], [side * 1.24, 2.04, 0.1], 0.018);
      kit.rod('trim', IRON, [side * 0.86, 1.72, -0.04], [side * 1.04, 2.01, 0.03], 0.012);
      glassLantern(kit, [side * 1.2, 2.03, 0.09], 0xffb659, 1.1, kit.fine);
    }
    kit.light({ colour: 0xffb566, intensity: 0.4, reach: 5 }, [0, 1.9, 1]);
  });
}

export function potionBoat(kit: StreetKit, rng: Rng, { at, yaw }: Berth, sign: UvRect) {
  const roof = roofOf(kit);
  kit.at(...at, yaw, () => {
    board(kit, sign, 1.35, 1);
    kit.light({ colour: 0x7dff9a, intensity: 0.55, reach: 5 }, [0, 2.1, 5.2]);
    cauldron(kit, [0, 0.62, 5.15], 1.15, 0x2a2730);
    kit.shape(DOME, 'glow', lit(0x59f08a, 1.35), [0, 1.47, 5.15], [0.42, 0.07, 0.42]);
    for (let i = 0; i < (kit.fine ? 9 : 3); i++) {
      const [turn, out, r] = [i * 2.4, 0.08 + 0.1 * Math.sqrt(i), 0.1 - (i % 4) * 0.02];
      const spot: Point = [Math.sin(turn) * out, 1.53 - out * 0.1, 5.15 + Math.cos(turn) * out];
      kit.ball('glow', lit(i % 3 ? 0x74f79c : 0xc4ffb8, 1.4), spot, [r, r * 0.8, r]);
    }
    const ashore = (Math.sign(at[0]) * Math.PI) / 2 - yaw;
    for (const side of [-1, 1])
      kit.slab('solid', darker(OAK, 1.2), [side * 0.8, roof + 0.02, -0.45], [0.04, 0.16, 6.4]);
    for (const z of [-3.65, 2.75]) kit.slab('solid', darker(OAK, 1.2), [0, roof + 0.02, z], [1.64, 0.16, 0.04]);
    for (let i = 0; i < 12; i++) {
      const [size, luck] = [pickFloat(rng, 0.8, 1.2), rng()];
      if (!kit.fine && i % 2) continue;
      const [x, z, kind] = [(i % 2 ? 1 : -1) * (0.32 + luck * 0.12), 2.35 - i * 0.52, (i * 3 + (i >> 2)) % 4];
      if (Math.abs(z - 1.35) < 0.28) continue;
      kit.at(x, roof - 0.05, z, ashore + (luck - 0.5) * 0.9, () =>
        flask(kit, [0, 0, 0], [(kind === 1 ? 0.2 : 0.3) * size, (kind === 3 ? 0.62 : 0.86) * size], {
          colour: BREWS[i % 5],
          kind,
          strength: 0.95,
          label: kit.fine ? 0xf0e2bd : undefined,
        })
      );
    }
  });
}

export function libraryBoat(kit: StreetKit, rng: Rng, { at, yaw }: Berth, sign: UvRect) {
  const roof = roofOf(kit);
  kit.at(...at, yaw, () => {
    const front = Math.cos(yaw) > 0 ? 1 : -1;
    board(kit, sign, front * 2.4 - 0.5, front);
    for (let i = 0; i < 9; i++) {
      const [x, z, count] = [pickFloat(rng, -0.42, 0.42), -3.7 + i * 0.75, 6 + Math.floor(rng() * 7)];
      const pile = makeRng(500 + i);
      if (Math.abs(z - front * 2.4 + 0.5) < 0.35 || (!kit.fine && i % 2)) continue;
      kit.within(new THREE.Matrix4().makeScale(1.7, 1.7, 1.7).setPosition(x, roof - 0.04, z), () =>
        bookPile(kit, pile, [0, 0, 0], count)
      );
    }
  });
}

const BUBBLES = 16;

/** Whatever it is, it is nearly ready. */
export function bubbles(group: THREE.Group, { at: [x, y, z], yaw }: Berth) {
  const film = patchMaterial(
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }),
    'potion-bubbles',
    (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'varying vec3 skin;\nvarying vec3 seen;\nvoid main() {')
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
skin = mat3(modelViewMatrix) * mat3(instanceMatrix) * position;
seen = -mvPosition.xyz;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'varying vec3 skin;\nvarying vec3 seen;\nvoid main() {')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
vec3 bent = normalize(skin);
float rim = 1. - abs(dot(bent, normalize(seen)));
float glint = smoothstep(.93, .97, dot(bent, normalize(vec3(-.45, .6, .66))));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.7), glint);
diffuseColor.a = clamp(.16 + .84 * pow(rim, 2.) + glint, 0., 1.);`
        );
    }
  );
  const froth = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), film, BUBBLES);
  froth.name = 'potion-bubbles';
  froth.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  froth.frustumCulled = false;
  for (let i = 0; i < BUBBLES; i++) froth.setColorAt(i, lit(i % 4 ? 0x6dff9d : 0xc8ff7a, 1.1));
  group.add(froth);
  const [potX, potZ] = [x + Math.sin(yaw) * 5.15, z + Math.cos(yaw) * 5.15];
  const bubble = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < BUBBLES; i++) {
      const u = (t * (0.1 + (i % 5) * 0.022) + i * 0.618) % 1;
      const drift = 0.2 + u * 0.75;
      bubble.position.set(
        potX + drift * Math.sin(i * 2.4 + t * 0.6),
        y + 1.5 + u * 4.4,
        potZ + drift * Math.cos(i * 2.4 + t * 0.6)
      );
      bubble.scale.setScalar((0.07 + (i % 4) * 0.035) * Math.min(1, u * 9) * (u > 0.95 ? 1.5 : 1));
      bubble.updateMatrix();
      froth.setMatrixAt(i, bubble.matrix);
    }
    froth.instanceMatrix.needsUpdate = true;
  };
}

const BOOKS = 7;

/** Books that stretch their covers and take a turn around the boat. */
export function flyingBooks(group: THREE.Group, { at: [x, , z] }: Berth) {
  return bookFlock(group, BOOKS, [0xb03a34, 0x2f7a5c, 0xc08a2c, 0x4a58b4], (t, i, book) => {
    const way = i % 2 ? 1 : -1;
    const angle = way * t * (0.42 + (i % 3) * 0.07) + i * 2.4;
    const reach = 1.7 + (i % 4) * 0.62;
    book.position.set(
      x + Math.cos(angle) * reach,
      4.4 + i * 0.52 + 0.4 * Math.sin(t * 0.9 + i * 1.7),
      z + Math.sin(angle) * reach * 1.5
    );
    book.rotation.set(-0.35, Math.atan2(-Math.sin(angle) * way, Math.cos(angle) * 1.5 * way), way * -0.3, 'YXZ');
    book.scale.setScalar(1.35);
  });
}

const trade =
  (title: string, small: string, [field, edge, ink]: readonly [string, string, string]): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    for (const layer of [ctx, glow]) {
      layer.fillStyle = ink;
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = '700 47px Georgia, serif';
      layer.fillText(title, w / 2, h * 0.4, w * 0.86);
      layer.font = 'italic 600 21px Georgia, serif';
      layer.fillText(small, w / 2, h * 0.74, w * 0.86);
    }
  };

export const POTIONS = trade('POTIONS', 'sip first, ask later', ['#143324', '#c79a45', '#b9ffb4']);
export const BOOKSHOP = trade('FLYING BOOKS', 'returns come back by themselves', ['#3a1420', '#c79a45', '#ffdf9c']);

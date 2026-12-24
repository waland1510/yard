import * as THREE from 'three';
import { CONE, DISC, DRUM } from '../front-shapes';
import { lathed } from '../lathe';
import type { UvRect } from '../mesh-batch';
import { modelled } from '../modelled';
import { makeRng, pickFloat } from '../rng';
import type { Painter } from '../street-atlas';
import { BULB, lit, type Point, type StreetKit } from '../street-kit';
import { bookPile, cauldron, IRON } from '../wizard-props';

type Rng = () => number;

/** The plain narrowboats stand a little taller. */
export const roofOf = ({ fine }: StreetKit) => (fine ? 1.8 : 2.12);
const [OAK, BRASS] = [0x5a3b26, 0xc79a45];

const FLASK = lathed(
  [
    [0.02, 0],
    [0.26, 0.05],
    [0.34, 0.22],
    [0.28, 0.4],
    [0.1, 0.54],
    [0.08, 0.76],
  ],
  10
);
const PHIAL = lathed(
  [
    [0.02, 0],
    [0.19, 0.02],
    [0.19, 0.5],
    [0.09, 0.62],
    [0.08, 0.8],
  ],
  9
);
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
      kit.shape(BULB, 'trim', BRASS, [side * 0.86, 2.1, -0.06], [0.09, 0.13, 0.09]);
    }
    kit.slab('solid', OAK, [0, 1.42, -0.05], [2.34, 1, 0.06]);
    kit.pane(sign, 0, 0.96, 0, 2.24, 0.92);
    for (const side of [-1, 1]) {
      kit.rod('trim', IRON, [side * 0.86, 1.98, -0.04], [side * 1.2, 2.02, 0.1], 0.018);
      kit.shape(CONE, 'trim', IRON, [side * 1.2, 1.84, 0.1], [0.12, 0.12, 0.12]);
      kit.shape(DRUM, 'glow', lit(0xffb659, 2.4), [side * 1.2, 1.62, 0.1], [0.075, 0.2, 0.075]);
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
    kit.shape(DISC, 'glow', lit(0x59f08a, 1.35), [0, 1.49, 5.15], [0.42, 0.42, 1], [-Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) {
      const [size, luck] = [pickFloat(rng, 0.85, 1.45), rng()];
      if (!kit.fine && i % 2) continue;
      const [x, z] = [(i % 2 ? 1 : -1) * (0.36 + luck * 0.2), 2.55 - i * 0.52];
      if (Math.abs(z - 1.35) < 0.28) continue;
      const [glass, tall] = i % 3 ? [FLASK, 0.76] : [PHIAL, 0.8];
      kit.shape(glass, 'glow', lit(BREWS[i % 5], 0.8), [x, roof - 0.05, z], [size, size, size]);
      kit.shape(DRUM, 'trim', 0x9a6b3e, [x, roof - 0.07 + tall * size, z], [0.1 * size, 0.14 * size, 0.1 * size]);
      if (kit.fine)
        kit.slab('trim', 0xf0e2bd, [x, roof + 0.22 * size, z + 0.33 * size], [0.26 * size, 0.18 * size, 0.02]);
    }
  });
}

export function libraryBoat(kit: StreetKit, rng: Rng, { at, yaw }: Berth, sign: UvRect) {
  const roof = roofOf(kit);
  kit.at(...at, yaw, () => {
    const front = Math.cos(yaw) > 0 ? 1 : -1;
    board(kit, sign, front * 2.4 - 0.5, front);
    for (let i = 0; i < 9; i++) {
      const [x, z, count] = [pickFloat(rng, -0.5, 0.5), -3.7 + i * 0.75, 5 + Math.floor(rng() * 8)];
      const pile = makeRng(500 + i);
      if (Math.abs(z - front * 2.4 + 0.5) < 0.35 || (!kit.fine && i % 2)) continue;
      kit.within(new THREE.Matrix4().makeScale(2, 2, 2).setPosition(x, roof - 0.04, z), () =>
        bookPile(kit, pile, [0, 0, 0], count)
      );
    }
  });
}

const BUBBLES = 16;

/** Whatever it is, it is nearly ready. */
export function bubbles(group: THREE.Group, { at: [x, y, z], yaw }: Berth) {
  const froth = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.72 }),
    BUBBLES
  );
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
  const leather = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  leather.userData.surface = 'none';
  const flock = new THREE.InstancedMesh(
    modelled((kit) => {
      kit.slab('solid', 0xffffff, [0.27, -0.03, 0], [0.54, 0.035, 0.74]);
      kit.slab('solid', 0xfff3d0, [0.25, 0.03, 0], [0.48, 0.09, 0.68]);
      for (let i = 0; i < 5; i++) kit.slab('solid', 0x8a7a5c, [0.26, 0.078, -0.24 + i * 0.12], [0.36, 0.006, 0.022]);
    }),
    leather,
    BOOKS * 2
  );
  flock.name = 'flying-books';
  flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flock.frustumCulled = false;
  const covers = [0xffb0a0, 0xa8e8c8, 0xffe0a0, 0xb8c4ff].map((c) => new THREE.Color(c));
  for (let i = 0; i < BOOKS * 2; i++) flock.setColorAt(i, covers[Math.floor(i / 2) % 4]);
  group.add(flock);
  const [book, half] = [new THREE.Object3D(), new THREE.Object3D()];
  book.add(half);
  return (t: number) => {
    for (let i = 0; i < BOOKS; i++) {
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
      const flap = 0.35 + 0.75 * Math.sin(t * (5 + (i % 3)) + i);
      for (const side of [0, 1]) {
        half.rotation.set(0, 0, flap);
        half.scale.set(side ? -1 : 1, 1, 1);
        half.rotation.z = side ? -flap : flap;
        book.updateMatrixWorld(true);
        flock.setMatrixAt(i * 2 + side, half.matrixWorld);
      }
    }
    flock.instanceMatrix.needsUpdate = true;
  };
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

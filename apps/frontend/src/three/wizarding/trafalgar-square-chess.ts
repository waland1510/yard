import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hill, smooth } from '../figure-sculpt';
import { GROUND_TILE, groundMaterial } from '../ground-surfaces';
import type { Steps } from '../in-turns';
import { markRestless } from '../mesh-flags';
import { contactMaterial, SHAPES } from '../street-puppet-shapes';
import { type Hulk, solidly } from '../throng';
import type { Stage } from '../world-set';
import { type Army, chessPiece, type Kind, knightAhead, TALL } from './trafalgar-square-pieces';

const WHITE: Army = { stone: 0xe9dcc2, shadow: 0x8f7c66 };
const BLACK: Army = { stone: 0x2c2838, shadow: 0x0d0b13 };
const LIGHT = 0xddcfb4;
const DARK = 0x2b2634;
const EDGE = 0xb98a42;

const SQUARE = 2.6;
const FRONT = -5.2;
const FLOOR = 0.082;
const CYCLE = 36;

/** `file` counts away from the player, `rank` from the middle: White has the minus side. */
type Place = readonly [rank: number, file: number];
const spot = ([rank, file]: Place) => [(rank - Math.sign(rank) * 0.5) * SQUARE, FRONT - (file + 0.5) * SQUARE] as const;

const STANDING: readonly (readonly [Kind, Place])[] = [
  ['king', [-4, 2]],
  ['queen', [-3, 2]],
  ['rook', [-4, 1]],
  ['pawn', [-2, 2]],
  ['pawn', [-1, 1]],
  ['pawn', [-3, 0]],
  ['king', [3, 3]],
  ['rook', [4, 2]],
  ['bishop', [4, 1]],
  ['pawn', [2, 2]],
  ['pawn', [4, 0]],
];

interface Mover {
  kind: Kind;
  home: Place;
  away: Place;
  leaves: number;
  returns: number;
  takes: number;
  leap?: number;
}

const MOVERS: readonly Mover[] = [
  { kind: 'knight', home: [-3, 3], away: [-2, 1], leaves: 2, returns: 20, takes: 1.7, leap: 2.7 },
  { kind: 'queen', home: [3, 2], away: [2, 1], leaves: 6, returns: 24, takes: 1.9 },
  { kind: 'bishop', home: [-3, 1], away: [-2, 0], leaves: 10, returns: 28, takes: 1.9 },
  { kind: 'knight', home: [3, 1], away: [1, 0], leaves: 14, returns: 32, takes: 1.8, leap: 3.1 },
];
const SCARED: Place = [1, 1];
const THUDS = [15.8, 33.8];

function board(quality: Stage['quality']) {
  const [places, uvs, colours] = [[] as number[], [] as number[], [] as number[]];
  const colour = new THREE.Color();
  const tile = (shade: number, x0: number, z0: number, x1: number, z1: number, y: number) => {
    colour.set(shade).multiplyScalar(shade === LIGHT ? 1.9 : 0.8);
    for (const [x, z] of [
      [x0, z1],
      [x1, z1],
      [x1, z0],
      [x0, z1],
      [x1, z0],
      [x0, z0],
    ]) {
      places.push(x, y, z);
      uvs.push(x / GROUND_TILE.paving, z / GROUND_TILE.paving);
      colours.push(colour.r, colour.g, colour.b);
    }
  };
  const [half, back] = [SQUARE * 4, FRONT - SQUARE * 8];
  tile(EDGE, -half - 0.22, back - 0.22, half + 0.22, FRONT + 0.12, FLOOR - 0.008);
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      const [x, z] = [-half + r * SQUARE, FRONT - f * SQUARE];
      tile((r + f) % 2 ? LIGHT : DARK, x, z - SQUARE, x + SQUARE, z, FLOOR);
    }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  shape.computeVertexNormals();
  const stone = groundMaterial('paving', { quality, wet: true, vertexColors: true });
  stone.polygonOffset = true;
  stone.polygonOffsetFactor = -2;
  stone.polygonOffsetUnits = -2;
  const mesh = new THREE.Mesh(shape, stone);
  mesh.name = 'chess-board';
  mesh.receiveShadow = quality === 'high';
  return mesh;
}

/** All the men are one skinned mesh, a bone for each that moves: that is one draw for the whole game. */
export function* knightsAhead(fine: boolean): Steps<void> {
  for (const army of [WHITE, BLACK]) yield* knightAhead(army, fine);
}

export function chess(
  { group, fine, quality, kit, onTick, keep }: Stage,
  scenery: readonly THREE.BufferGeometry[],
  inTheirWay: readonly Hulk[]
) {
  group.add(board(quality));
  const facing = (rank: number) => (rank < 0 ? 1 : -1) * Math.PI * 0.42;
  const shapes: THREE.BufferGeometry[] = [];
  const bones = [new THREE.Bone()];
  const enlist = (shape: THREE.BufferGeometry, bone: number) => {
    const { count } = shape.attributes.position;
    const [index, weight] = [new Uint16Array(count * 4), new Float32Array(count * 4)];
    for (let i = 0; i < count; i++) {
      index[i * 4] = bone;
      weight[i * 4] = 1;
    }
    shape.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
    shape.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
    shapes.push(shape);
  };
  const man = (kind: Kind, place: Place, moves: boolean) => {
    const bone = moves ? new THREE.Bone() : bones[0];
    const [x, z] = spot(place);
    if (moves) {
      bone.position.set(x, FLOOR, z);
      bones.push(bone);
    }
    const shape = chessPiece(kind, place[0] < 0 ? WHITE : BLACK, fine);
    enlist(shape.rotateY(facing(place[0])).translate(x, FLOOR, z), bones.indexOf(bone));
    return bone;
  };
  for (const [kind, place] of STANDING) man(kind, place, false);
  const movers = MOVERS.map((mover) => ({
    ...mover,
    man: man(mover.kind, mover.home, true),
    from: spot(mover.home),
    to: spot(mover.away),
  }));
  const timid = man('pawn', SCARED, true);
  const corner = spot(SCARED);
  for (const shape of scenery) enlist(shape, 0);

  const polished = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.06,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
  });
  polished.userData.surface = 'none';
  const men = new THREE.SkinnedMesh(mergeGeometries(shapes), polished);
  for (const shape of shapes) shape.dispose();
  men.name = 'chess-men';
  men.castShadow = fine;
  men.receiveShadow = fine;
  men.frustumCulled = false;
  markRestless(men);
  men.add(...bones);
  men.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  men.bind(skeleton);
  skeleton.computeBoneTexture();
  if (skeleton.boneTexture) keep(skeleton.boneTexture);
  group.add(men);

  for (const [kind, place] of STANDING) {
    const [x, z] = spot(place);
    if (kind !== 'rook') continue;
    for (const [turn, y] of [
      [-0.5, 1.02],
      [0.35, 1.28],
    ])
      kit.at(x, FLOOR, z, turn, () => kit.box('glow', 0xffb35c, [0, y, 0.33], [0.09, 0.2, 0.04]));
  }

  const stands = (of: THREE.Object3D, kind: Kind, x = 0, y = 0, z = 0): Hulk => ({
    of,
    at: [[x, y, z]],
    wide: 0.52,
    tall: TALL[kind],
  });
  const solid = solidly(group, [
    ...STANDING.map(([kind, place]) => {
      const [x, z] = spot(place);
      return stands(men, kind, x, FLOOR, z);
    }),
    ...movers.map(({ man: bone, kind }) => stands(bone, kind)),
    stands(timid, 'pawn'),
    ...inTheirWay,
  ]);

  const shades = new THREE.InstancedMesh(SHAPES.shade('far'), contactMaterial(), STANDING.length + MOVERS.length + 1);
  shades.name = 'life-shade';
  shades.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shades.frustumCulled = false;
  shades.renderOrder = 1;
  group.add(shades);
  const flat = new THREE.Object3D();
  const shade = (slot: number, x: number, z: number, lift = 0) => {
    flat.position.set(x, FLOOR + 0.012, z);
    flat.scale.setScalar(1.05 - lift * 0.18);
    flat.updateMatrix();
    shades.setMatrixAt(slot, flat.matrix);
  };
  STANDING.forEach(([, place], i) => {
    shade(i, ...spot(place));
  });

  onTick((t) => {
    const now = t % CYCLE;
    movers.forEach(({ man: { position, rotation }, from, to, home, leaves, returns, takes, leap = 0 }, i) => {
      const back = now >= returns;
      const run = Math.min(1, Math.max(0, (now - (back ? returns : leaves)) / takes));
      const share = back ? 1 - smooth(0, 1, run) : smooth(0, 1, run);
      const [x, z] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
      const lift = leap * Math.sin(run * Math.PI);
      position.set(x, FLOOR + lift, z);
      const lean = Math.sin(run * Math.PI * 2) * (back ? -1 : 1);
      const way = Math.sign(-home[0]);
      rotation.z = -way * lean * (leap ? 0.3 : 0.09);
      shade(STANDING.length + i, x, z, lift);
    });
    const fright = THUDS.reduce(
      (sum, thud) => sum + hill(now, thud + 0.24, 0.13) + 0.35 * hill(now, thud + 0.62, 0.09),
      0
    );
    timid.position.set(corner[0] + 0.07 * Math.sin(now * 37) * fright, FLOOR + 0.55 * fright, corner[1]);
    timid.rotation.z = 0.16 * Math.sin(now * 19) * fright;
    shade(STANDING.length + MOVERS.length, corner[0], corner[1], fright);
    shades.instanceMatrix.needsUpdate = true;
    solid();
  });
}

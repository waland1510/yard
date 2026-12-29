import * as THREE from 'three';
import { type CordonStyle, NOTICE, PANEL, type Post } from './cordon-styles';
import { DIRECTION_FORWARD, type Direction } from './directions';
import { FrontKit } from './front-kit';
import { MeshBatch, type UvRect } from './mesh-batch';
import { StreetAtlas } from './street-atlas';
import { type Layer, LIT_LAYERS, StreetKit } from './street-kit';
import { drawLimits, type Limit, limitPanels, limitSolids, limitsAt, UNCLIMBED } from './street-limits';
import { PAVEMENT_Y, ROAD_HALF, rotYForDirection } from './street-plan';
import type { Company } from './throng';

export const CORDON = 39.4;
export const GATE_ROOM = { from: CORDON - 1.4, to: CORDON + 5 } as const;

const ROAD_Y = 0.02;
const HEIGHT = 1.12;
const THICK = 0.12;
const FULLY_OPEN = 1.47;
const OPENS = 0.85;
const CLOSES = 1.3;
/** Longer than `OPENS` and `CLOSES`, so that the first tick puts every gate where it belongs. */
const LONG_AGO = 2;
const LEAVING = 0.4;
const BOARD = 0.78;
/** Much as in stall-keeper.ts, so that the panels change together with their posts. */
const NEAR = { comes: 12.5, goes: 15 };
const UP = THREE.Object3D.DEFAULT_UP;
const WHOLE = new THREE.Vector3(1, 1, 1);
const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);
const TURNED = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(PANEL, 0, 0);

type Side = 1 | -1;

interface Gate {
  hinge: number;
  panels: number;
  wide: number;
  y: number;
  before: number;
  beyond: number;
}

const GATES: readonly Gate[] = [
  { hinge: 0.08, panels: 3, wide: 1, y: ROAD_Y, before: 4.8, beyond: 7 },
  { hinge: ROAD_HALF + 0.08, panels: 2, wide: 1, y: PAVEMENT_Y, before: 1.8, beyond: 5.7 },
];
const EXIT = { before: CORDON, beyond: 12 };
const PAVING = ROAD_HALF + 0.16;
const WALL = PAVING + 2 * PANEL;
const BEFORE_A_SHOP = 0.42;
const SIDES = [-1, 1] as const;
const POSTS: readonly (readonly [Post, number, number])[] = [
  ['middle', 0, ROAD_Y],
  ['kerb', ROAD_HALF, PAVEMENT_Y],
  ['kerb', -ROAD_HALF, PAVEMENT_Y],
];

interface Piece {
  at: THREE.Matrix4;
  x: number;
  z: number;
  near: boolean;
  /** From afar a panel has a face on one side only, and nobody gets out behind it. */
  turned: boolean;
}

interface Leaf extends Gate {
  dir: Direction;
  side: Side;
  open: number;
  pieces: readonly Piece[];
}

export interface Cordon {
  readonly parts: readonly THREE.Object3D[];
  readonly solids: readonly THREE.Mesh[];
  /** Call it while they are parked: the gates open for whatever leaves that spot. */
  watch: (vehicles: readonly THREE.Object3D[]) => void;
  tick: (t: number, passers: Pick<Company, 'each'> | null) => void;
  dispose: () => void;
}

interface Site {
  roads: readonly Direction[];
  houses: (dir: Direction, side: Side) => number | null;
  limits?: readonly Limit[];
  parapet?: number;
  shine: number;
}

type Materials = Readonly<Record<Layer, THREE.Material>>;

const piece = (): Piece => ({ at: new THREE.Matrix4(), x: 0, z: 0, near: false, turned: false });

const facesOut = ({ elements }: THREE.Matrix4, x: number, z: number) => elements[8] * x + elements[10] * z > 0;

const edgeOf = ({ houses, parapet = WALL }: Site, dir: Direction, side: Side) => {
  const row = houses(dir, side);
  return Math.min(WALL, row === null ? parapet : row - BEFORE_A_SHOP);
};

export function layCordon(kit: StreetKit, style: CordonStyle, site: Site): (materials: Materials) => Cordon {
  for (const dir of site.roads)
    kit.at(0, 0, 0, rotYForDirection(dir), () => {
      // Turned round, so the left of the street is on the right of the posts.
      const edges = SIDES.map((side) => -side * edgeOf(site, dir, side));
      kit.at(0, 0, CORDON, Math.PI, () => kit.stall((own) => drawPosts(own, style, edges), { afar: new FrontKit() }));
    });
  const limits = limitsAt(site.limits ?? [], kit.fine ? 'high' : 'low', site.roads);
  drawLimits(kit, style, limits);
  return (materials) => hang(style, kit.fine, { ...site, limits }, materials);
}

function drawPosts(kit: StreetKit, style: CordonStyle, edges: readonly number[]) {
  for (const [which, x, y] of POSTS) kit.at(x, y, 0, 0, () => style.post(kit, which));
  for (const x of edges) kit.at(x, PAVEMENT_Y, 0, 0, () => style.post(kit, 'wall'));
  kit.at(0, ROAD_Y, BOARD, 0, () => {
    style.board(kit);
    if (kit instanceof FrontKit) drawNotice(kit, style);
    for (const side of [-1, 1] as const) style.extras?.(kit, side);
  });
}

function drawNotice(kit: StreetKit, { notice }: CordonStyle) {
  let top: number = NOTICE.y + NOTICE.h;
  for (const [share, colour] of notice) {
    const h = share * NOTICE.h;
    top -= h;
    kit.slab('iron', colour, [0, top + h / 2, NOTICE.z - 0.006], [NOTICE.w, h, 0]);
  }
}

function signsOf(style: CordonStyle, shine: number) {
  const atlas = new StreetAtlas(544, 840);
  const art = style.paint(atlas);
  const plain = atlas.cell('cordon plain', 12, 12, (ctx, _glow, w, h) => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
  });
  const lamp = (colour: THREE.Color): UvRect =>
    atlas.cell(`cordon lamp ${colour.getHexString()}`, 12, 12, (_ctx, glow, w, h) => {
      const most = Math.max(1, colour.r, colour.g, colour.b);
      glow.fillStyle = `#${colour
        .clone()
        .multiplyScalar(1 / most)
        .getHexString()}`;
      glow.fillRect(0, 0, w, h);
    });
  const material = () => {
    const { map, glow } = atlas.textures();
    return new THREE.MeshStandardMaterial({
      vertexColors: true,
      map,
      emissiveMap: glow,
      emissive: 0xffffff,
      emissiveIntensity: shine,
      roughness: 0.42,
      side: THREE.DoubleSide,
    });
  };
  return {
    art,
    texel: (layer: Layer, colour: THREE.Color) => (LIT_LAYERS.has(layer) ? lamp(colour) : plain),
    material,
  };
}

/** three.js calls `update` on its way through the scene: add this before what it changes. */
class Lookout extends THREE.LOD {
  constructor(private readonly look: (x: number, z: number) => void) {
    super();
    this.name = 'cordon-lookout';
  }

  override update({ matrixWorld: { elements } }: THREE.Camera) {
    this.look(elements[12], elements[14]);
  }
}

function hang(style: CordonStyle, fine: boolean, site: Site, materials: Materials): Cordon {
  const { roads, limits = [], shine } = site;
  const gardens = (dir: Direction, side: Side) =>
    Math.max(0, Math.ceil(((site.houses(dir, side) ?? 0) - WALL - 0.4) / PANEL));
  const [onRoad, onPavement] = GATES;
  const beside = (dir: Direction, side: Side): Gate => {
    const room = (edgeOf(site, dir, side) - PAVING) / PANEL;
    const panels = Math.max(1, Math.round(room));
    return { ...onPavement, panels, wide: room / panels };
  };
  const inGardens = { hinge: WALL + 0.08, wide: 1, y: PAVEMENT_Y, before: 0, beyond: 0 };
  const leaves = roads.flatMap((dir) =>
    SIDES.flatMap((side) =>
      [onRoad, beside(dir, side), { ...inGardens, panels: gardens(dir, side) }].map(
        (gate): Leaf => ({ ...gate, dir, side, open: 0, pieces: Array.from({ length: gate.panels }, piece) })
      )
    )
  );
  const gates = leaves.filter(({ before, beyond }) => before + beyond > 0);
  const fixed = limitPanels(limits).map((at): Piece => ({ ...piece(), at }));
  const pieces = [...leaves.flatMap((leaf) => leaf.pieces), ...fixed];

  const { art, texel, material } = signsOf(style, shine);
  const flat = new FrontKit(texel);
  flat.start(new THREE.Matrix4());
  style.panel(flat, art);
  const seen = new MeshBatch();
  for (const batch of flat.layers.values()) seen.join(batch);
  const signs = material();
  const afar = panels('afar', seen.geometry(), signs);

  const notices = noticesAt(roads, art.board, signs);
  const near = new THREE.Group();
  near.name = 'cordon-near';
  near.visible = false;
  let full: readonly THREE.InstancedMesh[] | null = null;

  function panels(name: string, geometry: THREE.BufferGeometry, by: THREE.Material) {
    const mesh = new THREE.InstancedMesh(geometry, by, pieces.length);
    mesh.name = `cordon-${name}`;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.receiveShadow = true;
    // They swing out of what three.js takes for their bounds.
    mesh.frustumCulled = false;
    return mesh;
  }
  function inFull(): readonly THREE.InstancedMesh[] {
    const kit = new StreetKit(fine);
    style.panel(kit, art);
    const made = [...kit.layers].map(([layer, batch]) => {
      const mesh = panels(layer, batch.geometry(), layer === 'pane' ? signs : materials[layer]);
      mesh.castShadow = fine && !LIT_LAYERS.has(layer);
      mesh.receiveShadow = !LIT_LAYERS.has(layer);
      return mesh;
    });
    near.add(...made);
    return made;
  }

  const hinge = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const spot = new THREE.Vector3();
  function swing() {
    for (const { dir, side, hinge: x, y, open, wide, pieces: own } of leaves) {
      const arm = rotYForDirection(dir);
      const swung = THREE.MathUtils.smoothstep(open, 0, 1) * FULLY_OPEN;
      turn.setFromAxisAngle(UP, arm + (side > 0 ? 0 : Math.PI) - side * swung);
      spot.set(side * x, y, CORDON).applyAxisAngle(UP, arm);
      hinge.compose(spot, turn, WHOLE);
      for (const [i, { at }] of own.entries())
        at.makeScale(wide, 1, 1)
          .setPosition(i * wide * PANEL, 0, 0)
          .premultiply(hinge);
    }
  }
  const front = new THREE.Matrix4();
  function show() {
    let count = 0;
    for (const [i, { at, near: close, turned }] of pieces.entries()) {
      afar.setMatrixAt(i, close ? NOWHERE : turned ? front.multiplyMatrices(at, TURNED) : at);
      if (!close) continue;
      for (const mesh of full ?? []) mesh.setMatrixAt(count, at);
      count++;
    }
    for (const mesh of full ?? []) mesh.count = count;
    for (const { instanceMatrix } of [afar, ...(full ?? [])]) instanceMatrix.needsUpdate = true;
  }
  swing();
  for (const each of pieces) {
    const { x, z } = spot.set(PANEL / 2, 0, 0).applyMatrix4(each.at);
    Object.assign(each, { x, z, turned: facesOut(each.at, x, z) });
  }
  show();

  function look(x: number, z: number) {
    let changed = false;
    let close = false;
    for (const each of pieces) {
      const is = Math.hypot(x - each.x, z - each.z) < (each.near ? NEAR.goes : NEAR.comes);
      changed ||= is !== each.near;
      close ||= is;
      each.near = is;
    }
    if (!changed) return;
    if (close) full ??= inFull();
    near.visible = close;
    show();
  }

  const seenBy = ({ dir, side, hinge: from }: Leaf, x: number, z: number) => {
    const { x: fx, z: fz } = DIRECTION_FORWARD[dir];
    return { beside: side * (x * fz - z * fx) - from, past: x * fx + z * fz - CORDON };
  };
  let parked: readonly { vehicle: THREE.Object3D; x: number; z: number }[] = [];
  const wanted = new Set<Leaf>();
  let last: number | null = null;
  function call(leaf: Leaf, x: number, z: number, { before, beyond }: Pick<Gate, 'before' | 'beyond'>) {
    const { beside, past } = seenBy(leaf, x, z);
    const far = leaf.panels * leaf.wide * PANEL;
    if (beside > -0.3 && beside < far + 0.3 && past > -before && past < beyond) wanted.add(leaf);
  }

  return {
    parts: [new Lookout(look), afar, near, notices],
    solids: [
      ...roads.map((dir) => {
        const [left, right] = SIDES.map((side) => side * (WALL + gardens(dir, side) * PANEL));
        const solid = new THREE.Mesh(
          new THREE.BoxGeometry(right - left, UNCLIMBED, THICK).translate((left + right) / 2, UNCLIMBED / 2, CORDON)
        );
        solid.rotation.y = rotYForDirection(dir);
        solid.updateMatrixWorld();
        return solid;
      }),
      ...limitSolids(limits, THICK),
    ],
    watch(vehicles) {
      parked = vehicles.map((vehicle) => ({ vehicle, x: vehicle.position.x, z: vehicle.position.z }));
    },
    tick(t, passers) {
      const dt = last === null ? LONG_AGO : Math.abs(t - last);
      last = t;
      wanted.clear();
      passers?.each((x, z, feet) => {
        if (feet < HEIGHT) for (const gate of gates) call(gate, x, z, gate);
      });
      for (const { vehicle, x, z } of parked) {
        const { position } = vehicle;
        for (const gate of gates) {
          const out = seenBy(gate, position.x, position.z).past - seenBy(gate, x, z).past;
          if (out > LEAVING) call(gate, position.x, position.z, EXIT);
        }
      }
      let moved = false;
      for (const gate of gates) {
        const open = THREE.MathUtils.clamp(gate.open + (wanted.has(gate) ? dt / OPENS : -dt / CLOSES), 0, 1);
        moved ||= open !== gate.open;
        gate.open = open;
      }
      if (!moved) return;
      swing();
      show();
    },
    dispose() {
      for (const mesh of [afar, ...(full ?? [])]) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      notices.geometry.dispose();
      signs.map?.dispose();
      signs.emissiveMap?.dispose();
      signs.dispose();
    },
  };
}

function noticesAt(roads: readonly Direction[], art: UvRect, signs: THREE.Material): THREE.Mesh {
  const batch = new MeshBatch();
  const frame = new THREE.Matrix4();
  const white = new THREE.Color(1, 1, 1);
  const { y, z, w, h } = NOTICE;
  for (const dir of roads) {
    const spot = DIRECTION_FORWARD[dir].clone().multiplyScalar(CORDON - BOARD);
    frame.makeRotationY(rotYForDirection(dir) + Math.PI).setPosition(spot.x, ROAD_Y, spot.z);
    batch.face(frame, [-w / 2, y, z], [w, 0, 0], [0, h, 0], white, white, art);
  }
  const mesh = new THREE.Mesh(batch.geometry(), signs);
  mesh.name = 'cordon-notices';
  mesh.receiveShadow = true;
  return mesh;
}

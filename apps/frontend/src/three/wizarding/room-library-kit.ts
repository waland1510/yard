import * as THREE from 'three';
import type { Spot, TubeKit } from '../tube-light';
import { type LibraryPrint, libraryPrints, SIZES } from './room-library-prints';
import { type WingDust, wingSheet } from './room-library-wings';
import { frameAt, Nook } from './room-nook';

const HERE: Spot = [0, 0, 0];
const BOX_GEOMETRY_ORDER = 'rltufb';

export const TONES = {
  moss: 0x3a5a33,
  shade: 0x24391f,
  honey: 0xc98f45,
  oak: 0x9a6a38,
  copper: 0xc4703f,
  lilac: 0xa892c6,
  ochre: 0xd09a35,
  linen: 0xe6d8b6,
  paper: 0xefe3c2,
  leather: 0x6b3f24,
  rust: 0x9c4426,
  night: 0x39499c,
  inlay: 0xf2b083,
} as const;
export const COPPER = { ground: 'steel', gloss: 0.72 } as const;
export const LACQUER = { gloss: 0.5 } as const;
export const HONEY = { ground: 'timber', gloss: 0.45 } as const;
export const JOINERY = { gloss: 0.4 } as const;
export const CLOTH = { ground: 'cloth', gloss: 0.06 } as const;
export const CHINA = { gloss: 0.62 } as const;

export function burnished(made: THREE.BufferGeometry, colour: number): THREE.BufferGeometry {
  const { normal } = made.attributes;
  const [base, warm, hue] = [new THREE.Color(colour), new THREE.Color(0xffd9a0), new THREE.Color()];
  const colours: number[] = [];
  for (let i = 0; i < normal.count; i++) {
    const [up, turn] = [normal.getY(i), Math.atan2(normal.getZ(i), normal.getX(i))];
    const ceiling = THREE.MathUtils.smoothstep(up, -0.05, 0.75);
    const lamps = Math.max(0, Math.cos(turn * 3 + 0.7)) ** 2 * (1 - Math.abs(up));
    hue.copy(base).multiplyScalar(0.34 + 0.85 * ceiling + 0.75 * lamps);
    hue.lerp(warm, 0.3 * ceiling * ceiling + 0.22 * lamps);
    colours.push(hue.r, hue.g, hue.b);
  }
  return made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
}

export type Crop = readonly [x0: number, y0: number, x1: number, y1: number];
const WHOLE: Crop = [0, 0, 1, 1];
export type Corners = readonly [Spot, Spot, Spot, Spot];

type Look = Parameters<Nook['shape']>[3];

interface Pile {
  position: number[];
  normal: number[];
  uv: number[];
  loose: number[];
  index: number[];
}

export class Press {
  private readonly piles = new Map<LibraryPrint, Pile>();
  private part = 0;

  loose(part: number, draw: () => void) {
    const before = this.part;
    this.part = part + 1;
    draw();
    this.part = before;
  }

  add(name: LibraryPrint, made: THREE.BufferGeometry, [x0, y0, x1, y1]: Crop = WHOLE) {
    const pile = this.piles.get(name) ?? { position: [], normal: [], uv: [], loose: [], index: [] };
    this.piles.set(name, pile);
    const { position, normal, uv } = made.attributes;
    const first = pile.position.length / 3;
    for (let i = 0; i < position.count; i++) {
      pile.position.push(position.getX(i), position.getY(i), position.getZ(i));
      pile.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      pile.uv.push(x0 + (x1 - x0) * uv.getX(i), y0 + (y1 - y0) * uv.getY(i));
      pile.loose.push(this.part, 0);
    }
    const { index } = made;
    for (let i = 0; i < (index?.count ?? position.count); i++) pile.index.push(first + (index?.getX(i) ?? i));
    made.dispose();
  }

  sheets(): THREE.BufferGeometry[] {
    return [...this.piles].map(([name, { position, normal, uv, loose, index }]) => {
      const made = new THREE.BufferGeometry();
      made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      made.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
      made.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      made.setAttribute('loose', new THREE.Float32BufferAttribute(loose, 2));
      made.setIndex(index);
      return libraryPrints.printed(made, name);
    });
  }
}

function sheetOf(corners: Corners, bow: number) {
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  made.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  made.setIndex([0, 1, 2, 0, 2, 3]);
  made.computeVertexNormals();
  if (!bow) return made;
  const { normal } = made.attributes;
  const [a, b, face] = [new THREE.Vector3(...corners[0]), new THREE.Vector3(...corners[1]), new THREE.Vector3()];
  const along = b.sub(a).normalize();
  for (let i = 0; i < 4; i++) {
    const side = i === 1 || i === 2 ? bow : -bow;
    face.fromBufferAttribute(normal, i).addScaledVector(along, side).normalize();
    normal.setXYZ(i, face.x, face.y, face.z);
  }
  return made;
}

export class Alcove extends Nook {
  constructor(
    kit: TubeKit,
    readonly press: Press,
    fine: boolean,
    private readonly place = new THREE.Matrix4()
  ) {
    super(kit, fine, place);
  }

  at(at: Spot, turn = 0, size = 1): Alcove {
    return new Alcove(this.kit, this.press, this.fine, this.place.clone().multiply(frameAt(at, turn, size)));
  }

  tilted(at: Spot, turn: Spot): Alcove {
    const frame = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)).setPosition(...at);
    return new Alcove(this.kit, this.press, this.fine, this.place.clone().multiply(frame));
  }

  placed(frame: THREE.Matrix4): Alcove {
    return new Alcove(this.kit, this.press, this.fine, this.place.clone().multiply(frame));
  }

  loose(part: number, draw: () => void) {
    this.press.loose(part, () => this.kit.loose(part, draw));
  }

  board(size: Spot, colour: number, at: Spot, look: Look, hidden: string, turn?: Spot) {
    const made = new THREE.BoxGeometry(...size);
    made.setIndex(
      [...(made.index?.array ?? [])].filter((_, i) => !hidden.includes(BOX_GEOMETRY_ORDER[Math.floor(i / 6)]))
    );
    this.shape(made, colour, at, look, turn);
  }

  sheet(name: LibraryPrint, made: THREE.BufferGeometry, crop?: Crop) {
    this.press.add(name, made.applyMatrix4(this.place), crop);
  }

  quad(name: LibraryPrint, corners: Corners, crop?: Crop, bow = 0) {
    this.sheet(name, sheetOf(corners, bow), crop);
  }

  card(name: LibraryPrint, at: Spot, turn = HERE, size = 1, crop: Crop = WHOLE) {
    const [wide, tall] = SIZES[name];
    const made = new THREE.PlaneGeometry(wide * (crop[2] - crop[0]) * size, tall * (crop[3] - crop[1]) * size);
    made
      .rotateX(turn[0])
      .rotateY(turn[1])
      .rotateZ(turn[2])
      .translate(...at);
    this.sheet(name, made, crop);
  }

  wing(kind: WingDust, at: Spot, size: number, way: 1 | -1, { turn = HERE, scallops = 1, behind = false } = {}) {
    const made = wingSheet(way, this.fine ? scallops : -1, behind);
    const frame = new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      new THREE.Vector3(size, size, size)
    );
    this.sheet(kind, made.applyMatrix4(frame));
  }
}

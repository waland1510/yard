import type { Cut } from './figure-bodies';
import type { Weave } from './figure-cloth';
import { FACE } from './figure-heads';
import type { Bearing, Vec } from './figure-maths';
import { type Physique, Rig } from './figure-rig';
import type { Body } from './street-figures';
import { type Haircut, type Hat, hairUnder } from './street-puppet-shapes';
import type { Look, Piece, Prop, Puppets } from './street-puppets';

export type { Hat } from './street-puppet-shapes';
export type Hairstyle = Haircut | 'none';

export interface Outfit {
  scale: number;
  physique: Physique;
  stoop: number;
  skin: number;
  hair: number;
  hairstyle: Hairstyle | Prop;
  beard: boolean;
  coat: number;
  cut: Cut;
  weave: Weave;
  shirt: number;
  trim: number;
  legs: number;
  shoes: number;
  gloves?: number;
  scarf?: number;
  hat?: { kind: Hat | Prop; colour: number; look?: Look };
  cowl?: number;
  umbrella?: number;
  bag?: { kind: 'tote' | 'case' | 'handbag'; colour: number };
  rucksack?: number;
  balloon?: number;
  phone?: boolean;
}

export const FLAT: Vec = [0.975, 0.84, 0.975];

const dyesOf = ({ skin, coat, legs, shoes, shirt, gloves = skin, trim }: Outfit) => [
  skin,
  coat,
  legs,
  shoes,
  shirt,
  gloves,
  trim,
];

export class Mannequin {
  readonly rig: Rig;
  private readonly body: Body;
  private readonly head: Piece;
  private readonly hair: Piece | null;
  private readonly hat: Piece | null;
  private readonly onHead: Piece[];
  private readonly onBack: Piece[] = [];
  private readonly shade: Piece;
  private readonly squeeze: Vec | null;

  constructor(
    readonly puppets: Puppets,
    readonly outfit: Outfit
  ) {
    const { skin, hair, cowl, scarf, rucksack, hairstyle, cut } = outfit;
    const hat = cowl === undefined ? outfit.hat : undefined;
    const under =
      typeof hat?.kind === 'string' && typeof hairstyle === 'string' && hairstyle !== 'none'
        ? hairUnder(hat.kind, hairstyle)
        : null;
    this.body = puppets.body(cut, dyesOf(outfit), outfit.weave);
    this.rig = new Rig(puppets.figures, this.body, outfit.physique);
    this.head = puppets.piece(FACE, skin, 'skin');
    this.shade = puppets.piece('shade', 0xffffff, 'shade');
    this.hair =
      cowl !== undefined
        ? puppets.piece(cut === 'parka' ? 'hood' : 'cowl', cowl)
        : hairstyle === 'none'
          ? null
          : puppets.piece(under ?? hairstyle, hair, 'hair');
    this.hat = hat ? puppets.piece(hat.kind, hat.colour, hat.look) : null;
    this.onHead = [
      this.head,
      ...[this.hair, this.hat].filter((piece) => piece !== null),
      ...(outfit.beard ? [puppets.piece('beard', hair, 'hair')] : []),
    ];
    if (scarf !== undefined) this.onBack.push(puppets.piece('scarf', scarf));
    if (rucksack !== undefined) this.onBack.push(puppets.piece('rucksack', rucksack));
    this.squeeze = hat && !under ? FLAT : null;
  }

  hide() {
    this.puppets.figures.hide(this.body);
    for (const piece of [...this.onHead, ...this.onBack, this.shade]) this.puppets.hide(piece);
  }

  stand(x: number, y: number, z: number, yaw: number, size = 1) {
    this.puppets.frame(x, y, z, yaw, this.outfit.scale * size);
    this.puppets.stand(this.body);
  }

  face(way: Bearing) {
    const { puppets, rig, hair, hat, squeeze } = this;
    const { head } = this.outfit.physique;
    for (const piece of this.onHead) {
      const size = piece === hat ? head * 1.06 : head;
      puppets.fix(
        piece,
        rig.neck,
        way,
        piece === hair && squeeze ? [head * squeeze[0], head * squeeze[1], head * squeeze[2]] : size
      );
    }
    const { at, way: across } = rig.back;
    for (const piece of this.onBack) puppets.fix(piece, at, across);
  }

  /** `lift` is how far the ground is below the feet, in the figure's own scale. */
  darken(x: number, z: number, wide: number, long: number, lift = 0) {
    this.puppets.put(this.shade, x, 0.012 - lift, z, [wide, 1, long]);
  }
}

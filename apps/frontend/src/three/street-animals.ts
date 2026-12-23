import type { Piece, Puppets, Vec } from './street-puppets';
import type { Moment } from './street-walks';

interface Breed {
  tall: number;
  long: number;
  girth: number;
  coat: number;
  belly: number;
  face: number;
  ears: 'up' | 'flop';
  tail: 'stub' | 'brush' | 'whip';
  head: number;
  snout: number;
}

export const BREEDS = {
  corgi: {
    tall: 0.27,
    long: 0.46,
    girth: 0.125,
    coat: 0xd98a3d,
    belly: 0xfff4e2,
    face: 0xfff4e2,
    ears: 'up',
    tail: 'stub',
    head: 0.115,
    snout: 0.1,
  },
  labrador: {
    tall: 0.5,
    long: 0.62,
    girth: 0.14,
    coat: 0xe3bd7c,
    belly: 0xf1d7a4,
    face: 0xe3bd7c,
    ears: 'flop',
    tail: 'whip',
    head: 0.125,
    snout: 0.14,
  },
  terrier: {
    tall: 0.3,
    long: 0.34,
    girth: 0.105,
    coat: 0xf4efe6,
    belly: 0xffffff,
    face: 0x9a6a44,
    ears: 'flop',
    tail: 'stub',
    head: 0.11,
    snout: 0.1,
  },
  bulldog: {
    tall: 0.3,
    long: 0.4,
    girth: 0.16,
    coat: 0xf3ead9,
    belly: 0xffffff,
    face: 0xb97a4a,
    ears: 'flop',
    tail: 'stub',
    head: 0.155,
    snout: 0.07,
  },
  fox: {
    tall: 0.36,
    long: 0.48,
    girth: 0.098,
    coat: 0xe0702a,
    belly: 0xfff2df,
    face: 0xfff2df,
    ears: 'up',
    tail: 'brush',
    head: 0.105,
    snout: 0.15,
  },
  poodle: {
    tall: 0.42,
    long: 0.4,
    girth: 0.13,
    coat: 0xff9fd0,
    belly: 0xffc4e2,
    face: 0xffc4e2,
    ears: 'flop',
    tail: 'stub',
    head: 0.13,
    snout: 0.12,
  },
  cat: {
    tall: 0.24,
    long: 0.34,
    girth: 0.075,
    coat: 0x23202a,
    belly: 0x2d2935,
    face: 0x2d2935,
    ears: 'up',
    tail: 'whip',
    head: 0.088,
    snout: 0.05,
  },
} as const satisfies Record<string, Breed>;

const DARK = 0x17130f;

export class Animal {
  private readonly body: Piece;
  private readonly bib: Piece;
  private readonly neck: Piece;
  private readonly head: Piece;
  private readonly snout: Piece;
  private readonly nose: Piece;
  private readonly eyes: Piece[];
  private readonly ears: Piece[];
  private readonly legs: Piece[];
  private readonly tail: Piece[];
  private readonly shade: Piece;
  private readonly collar: Piece | null;
  private readonly crown: Piece | null;
  private readonly lead: Piece | null;
  private readonly all: Piece[];
  private gone = false;
  readonly neckAt: [number, number, number] = [0, 0, 0];

  constructor(
    private readonly puppets: Puppets,
    private readonly breed: Breed,
    private readonly quirk: number,
    { collar, crowned = false, led = false }: { collar?: number; crowned?: boolean; led?: boolean } = {}
  ) {
    const { coat, belly, face } = breed;
    this.body = puppets.piece('ball', coat);
    this.bib = puppets.piece('ball', belly);
    this.neck = puppets.piece('limb', coat);
    this.head = puppets.piece('ball', coat);
    this.snout = puppets.piece('ball', face);
    this.nose = puppets.piece('ball', DARK);
    this.eyes = [0, 1].map(() => puppets.piece('ball', DARK));
    this.ears = [0, 1].map(() => puppets.piece(breed.ears === 'up' ? 'cone' : 'ball', coat));
    this.legs = [0, 1, 2, 3].map(() => puppets.piece('limb', breed.tail === 'brush' ? 0x2a1c18 : belly));
    this.tail = [puppets.piece('ball', coat)];
    if (breed.tail === 'brush') this.tail.push(puppets.piece('ball', 0xfff6e8));
    this.shade = puppets.piece('shade', 0xffffff, 'shade');
    this.collar = collar === undefined ? null : puppets.piece('ball', collar);
    this.crown = crowned ? puppets.piece('crown', 0xffc93d) : null;
    this.lead = led ? puppets.piece('limb', 0x7a2632) : null;
    this.all = [
      this.body,
      this.bib,
      this.neck,
      this.head,
      this.snout,
      this.nose,
      ...this.eyes,
      ...this.ears,
      ...this.legs,
      ...this.tail,
      this.shade,
      ...[this.collar, this.crown, this.lead].filter((piece) => piece !== null),
    ];
  }

  hide() {
    if (this.gone) return;
    this.gone = true;
    for (const piece of this.all) this.puppets.hide(piece);
  }

  pose(
    m: Moment,
    t: number,
    ground: number,
    {
      beside = 0,
      ahead = 0,
      lift = 0,
      hand,
      still = false,
    }: { beside?: number; ahead?: number; lift?: number; hand?: Vec; still?: boolean } = {}
  ) {
    if (m.size < 0.02) {
      this.hide();
      return;
    }
    this.gone = false;
    const { puppets, breed, quirk } = this;
    const { tall, long, girth, head, snout } = breed;
    const [sin, cos] = [Math.sin(m.yaw), Math.cos(m.yaw)];
    puppets.frame(m.x + beside * cos + ahead * sin, ground + lift, m.z + ahead * cos - beside * sin, m.yaw, m.size);

    const going = still ? 0 : Math.min(1, m.pace / 0.9);
    const sit = m.act === 'sit' ? m.still : 0;
    const phase = m.gone * (3.4 / tall) * 0.62 + quirk * 6;
    const trot = going * 0.018 * Math.sin(phase * 2);
    const rump: Vec = [0, tall * (1 - 0.42 * sit) + trot, -long * 0.36];
    const chest: Vec = [0, tall * (1 + 0.16 * sit) - trot, long * 0.36 - 0.05 * sit];
    const pitch = -Math.atan2(chest[1] - rump[1], chest[2] - rump[2]);
    const middle = (chest[1] + rump[1]) / 2;
    puppets.put(this.shade, 0, 0.012 - lift, 0, [girth * 1.7, 1, long * 0.72]);
    puppets.put(this.body, 0, middle, 0, [girth, girth * 1.06, long * 0.6], pitch);
    puppets.put(this.bib, 0, chest[1] - 0.02, chest[2] + 0.015, [girth * 0.86, girth * 0.98, girth * 0.9]);

    const bob = Math.sin(t * 1.4 + quirk * 5);
    const look = (1 - going) * 0.5 * Math.sin(t * 0.7 + quirk * 3) * (1 - sit);
    const crane: Vec = [
      0,
      chest[1] + girth * 0.7 + head * 1.1 + 0.012 * bob,
      chest[2] + girth * 0.7 + head * 0.35 - 0.05 * sit,
    ];
    puppets.rod(this.neck, [0, chest[1], chest[2]], crane, head * 0.72);
    puppets.put(this.head, crane[0], crane[1], crane[2], [head * 0.96, head * 0.9, head], 0, look);
    const on = (x: number, y: number, z: number): Vec => [
      crane[0] + x * Math.cos(look) + z * Math.sin(look),
      crane[1] + y,
      crane[2] + z * Math.cos(look) - x * Math.sin(look),
    ];
    const place = (piece: Piece, [x, y, z]: Vec, size: number | Vec, p = 0, roll = 0) =>
      puppets.put(piece, x, y, z, size, p, look, roll);
    place(this.snout, on(0, -head * 0.28, head * 0.75), [head * 0.52, head * 0.42, snout]);
    place(this.nose, on(0, -head * 0.12, head * 0.72 + snout), head * 0.19);
    this.eyes.forEach((eye, i) => {
      const side = i ? -1 : 1;
      const blink = Math.sin(t * 0.8 + quirk * 9) > 0.985 ? 0.15 : 1;
      place(eye, on(side * head * 0.42, head * 0.2, head * 0.83), [head * 0.14, head * 0.17 * blink, head * 0.1]);
    });
    this.ears.forEach((ear, i) => {
      const side = i ? -1 : 1;
      if (breed.ears === 'up')
        place(ear, on(side * head * 0.52, head * 0.55, 0), [head * 0.4, head * 1.05, head * 0.2], 0, -side * 0.22);
      else
        place(
          ear,
          on(side * head * 0.92, head * 0.02 + 0.012 * trot * 50, 0),
          [head * 0.2, head * 0.55, head * 0.36],
          0,
          side * 0.2
        );
    });

    this.legs.forEach((leg, i) => {
      const front = i < 2;
      const side = i % 2 ? -1 : 1;
      const step = going * 0.55 * Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI));
      const raise = going * 0.16 * Math.max(0, Math.cos(phase + (i === 0 || i === 3 ? 0 : Math.PI)));
      const top: Vec = [side * girth * 0.58, front ? chest[1] - 0.02 : rump[1], front ? chest[2] : rump[2]];
      const forward = front ? 0.02 : sit * long * 0.34;
      puppets.rod(
        leg,
        top,
        [top[0] * (1 + sit * 0.35), tall * raise + 0.015, top[2] + forward + step * tall * 0.8],
        girth * 0.33
      );
    });

    const wag = Math.sin(t * (breed.tail === 'brush' ? 1.6 : 11) + quirk) * (breed.tail === 'brush' ? 0.18 : 0.55);
    if (breed.tail === 'brush') {
      const [bx, by, bz] = [Math.sin(wag) * 0.2, rump[1] - 0.02 + 0.03 * Math.sin(phase), rump[2] - 0.22];
      puppets.put(this.tail[0], bx * 0.6, by, bz, [0.062, 0.062, 0.2], 0.1 - sit * 0.2, -wag);
      puppets.put(this.tail[1], bx * 1.15, by - 0.01, bz - 0.17, [0.044, 0.044, 0.09], 0.1, -wag);
    } else {
      const reach = breed.tail === 'whip' ? 0.17 : 0.055;
      const lifted = breed.tail === 'whip' ? 0.9 : 0.6;
      puppets.put(
        this.tail[0],
        Math.sin(wag) * -reach,
        rump[1] + girth * 0.5 + reach * 0.7,
        rump[2] - girth - reach * 0.5,
        [0.03, 0.03, reach + 0.02],
        lifted,
        wag
      );
    }
    if (this.collar)
      puppets.put(
        this.collar,
        0,
        chest[1] + girth * 0.62,
        chest[2] + girth * 0.55,
        [head * 0.82, 0.028, head * 0.82],
        0.5
      );
    if (this.crown) place(this.crown, on(0, head * 0.78, -head * 0.05), head * 0.52, -0.08);
    if (this.lead && hand)
      puppets.rod(
        this.lead,
        [0, chest[1] + girth * 0.75, chest[2] + girth * 0.4],
        [hand[0] - beside, hand[1] - lift, hand[2] - ahead],
        0.008
      );
  }
}

import type { Cut } from './figure-bodies';
import type { Vec } from './figure-maths';
import { smooth } from './figure-sculpt';
import { makeRng } from './rng';
import { createDresser, type Wardrobe } from './street-cast';
import { Mannequin, type Outfit } from './street-mannequin';
import type { Piece, Puppets } from './street-puppets';
import { type Stance, strike } from './street-stance';

type Manner = 'rest' | 'pockets' | 'fold' | 'clap' | 'film' | 'wave';

const MANNERS: readonly Manner[] = ['fold', 'clap', 'rest', 'film', 'pockets', 'clap', 'rest', 'wave', 'fold', 'film'];

export interface Place {
  x: number;
  z: number;
  /** A point, not a direction. */
  facing: { x: number; z: number };
  child?: boolean;
  manner?: Manner;
}

const HANGING: Stance['hands'] = [
  { at: [0.245, 0.9, 0.07], curl: 0.5 },
  { at: [-0.245, 0.9, 0.05], curl: 0.5 },
];

function hands(manner: Manner, t: number, quirk: number): Stance['hands'] {
  if (manner === 'pockets') return [{ at: [0.215, 0.965, 0.115] }, { at: [-0.215, 0.965, 0.115] }];
  if (manner === 'fold') {
    return [
      { at: [-0.1, 1.17, 0.2], curl: 0.5, pole: [0.8, -0.6, 0.1] },
      { at: [0.09, 1.22, 0.225], curl: 0.4, pole: [-0.8, -0.6, 0.1] },
    ];
  }
  if (manner === 'clap') {
    const keen = smooth(-0.4, 0.1, Math.sin(t * 0.6 + quirk * 2));
    const apart = 0.026 + (0.03 + 0.05 * keen) * (1 + Math.sin(t * (4 + 6 * keen) + quirk * 7));
    return [
      { at: [apart, 1.2, 0.27], curl: 0.1 },
      { at: [-apart, 1.215, 0.27], curl: 0.1 },
    ];
  }
  if (manner === 'film') {
    return [
      { at: [0.075, 1.4, 0.3], curl: 0.9 },
      { at: [-0.075, 1.4, 0.3], curl: 0.9 },
    ];
  }
  if (manner === 'wave') {
    const wave = Math.sin(t * 5 + quirk) * smooth(-0.3, 0.2, Math.sin(t * 0.5 + quirk));
    return [HANGING[0], { at: [-0.3 + 0.07 * wave, 1.78, 0.08], curl: 0.15, pole: [-1, -0.3, 0.1] }];
  }
  return HANGING;
}

class Onlooker {
  private readonly figure: Mannequin;
  private readonly phone: Piece[];
  private readonly yaw: number;

  constructor(
    private readonly puppets: Puppets,
    outfit: Outfit,
    private readonly place: Place,
    private readonly manner: Manner,
    private readonly quirk: number
  ) {
    this.figure = new Mannequin(puppets, outfit);
    this.yaw = Math.atan2(place.facing.x - place.x, place.facing.z - place.z) + 0.16 * Math.sin(quirk * 3);
    this.phone = manner === 'film' ? [puppets.piece('box', 0x15161a), puppets.piece('box', 0xa9cfe8, 'glow')] : [];
  }

  pose(t: number, ground: number) {
    const { figure, quirk, manner, puppets, place } = this;
    const rest = Math.sin(t * 0.31 + quirk * 3);
    const weight = smooth(0.15, 0.5, Math.abs(rest)) * Math.sign(rest);
    const breath = 0.004 * Math.sin(t * 1.6 + quirk);
    const glance = Math.sin(t * 0.43 + quirk * 5) + 0.6 * Math.sin(t * 0.97 + quirk * 2);
    const foot = (i: 0 | 1) => {
      const side = i ? -1 : 1;
      const free = smooth(0.1, 1, -side * weight);
      const at: Vec = [side * (0.1 + free * 0.025), 0.08, (i ? -0.018 : 0.02) + free * 0.07];
      return { at, out: 0.2 + free * 0.12 };
    };
    figure.stand(place.x, ground, place.z, this.yaw);
    strike(figure, {
      hips: [weight * 0.038, breath * 0.3 - Math.abs(weight) * 0.012, 0],
      pelvis: [0.01, 0, -weight * 0.06],
      chest: [0.03 + breath, 0.06 * Math.sin(t * 0.2 + quirk), weight * 0.027],
      head: [
        manner === 'film' ? 0.08 : -0.03 + 0.05 * Math.sin(t * 0.8 + quirk),
        0.22 * smooth(0.3, 1.1, Math.abs(glance)) * Math.sign(glance),
        0.04 * glance,
      ],
      feet: [foot(0), foot(1)],
      hands: hands(manner, t, quirk),
    });
    const [shell, screen] = this.phone;
    if (shell) {
      const { rig } = figure;
      const at = rig.onChest(0, 1.5, 0.36);
      puppets.put(shell, at[0], at[1] - 0.075, at[2], [0.15, 0.075, 0.009], -0.06);
      puppets.put(screen, at[0], at[1] - 0.071, at[2] - 0.0065, [0.142, 0.067, 0.003], -0.06);
    }
    figure.darken(weight * 0.03, 0, 0.34, 0.36);
  }
}

interface Audience {
  seed: number;
  wardrobe: Wardrobe;
  cuts?: readonly Cut[];
}

export class Onlookers {
  private readonly people: readonly Onlooker[];

  constructor(puppets: Puppets, places: readonly Place[], { seed, wardrobe, cuts }: Audience) {
    const rng = makeRng(seed);
    const dresser = createDresser(rng, wardrobe);
    this.people = places.map((place, i) => {
      const quirk = rng() * 6;
      const plain: Partial<Outfit> = {
        umbrella: undefined,
        phone: false,
        balloon: undefined,
        bag: undefined,
        ...(cuts && { cut: cuts[i % cuts.length] }),
      };
      const outfit = place.child ? dresser.child(plain) : dresser.dress(plain, i % 2 === 0);
      return new Onlooker(puppets, outfit, place, place.manner ?? MANNERS[(i * 7 + seed) % MANNERS.length], quirk);
    });
  }

  pose(t: number, ground: number) {
    for (const person of this.people) person.pose(t, ground);
  }
}

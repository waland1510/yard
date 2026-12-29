import { mix } from './figure-sculpt';
import { Manners } from './manners';
import { TOWER } from './street-finery';
import { Goose } from './street-goose';
import type { Outfit } from './street-mannequin';
import { Person } from './street-person';
import { spell, wrapped } from './street-pose';
import type { Procession } from './street-procession';
import type { Puppets } from './street-puppets';
import { castAs } from './street-stance';
import { newMoment } from './street-walks';

export const GEESE = { speed: 1.5, apart: 0.68, crew: 2.6 } as const;
const CHASE = 9;

const STYLIST: Outfit = castAs('woman', {
  cut: 'skater',
  coat: 0xe8684a,
  trim: 0xf4d98a,
  legs: 0x27b3a6,
  shoes: 0x2a1c3a,
  skin: 0xb07a56,
  hair: 0xf4f1ea,
  hairstyle: TOWER,
  physique: { girth: 0.94, shoulders: 1.08, hips: 1.02, legs: 1.02, head: 0.98 },
});

/** The last goose has taken somebody's wig, and somebody wants it back. */
export class GooseParade {
  private readonly geese: Goose[];
  private readonly stylist: Person;
  private readonly manners: Manners[];
  private readonly m = newMoment();

  constructor(
    puppets: Puppets,
    private readonly line: Procession,
    count: number,
    private readonly ground: (x: number, z: number) => number,
    fine = true
  ) {
    this.geese = Array.from({ length: count }, (_, i) => {
      const last = i === count - 1;
      return new Goose(puppets, [1.08, 0.98, 1.02, 0.94, 1.04][i % 5], i * 0.37, {
        feathers: i % 3 === 1 ? 0xe4ddcc : 0xf7f3e8,
        wig: last ? 0x7a4fc9 : undefined,
      });
    });
    this.stylist = new Person(puppets, fine ? STYLIST : { ...STYLIST, cut: 'dress' }, 'reach', 1.3);
    this.manners = Array.from({ length: count + 1 }, () => new Manners(puppets.throng));
  }

  tick(t: number) {
    const { geese, line, manners, m, ground } = this;
    const beat = wrapped(t, CHASE);
    const near = spell(beat, 0, 5.4, 5.7, CHASE);
    const fuss = spell(beat, 4.8, 5.3, 6.4, 7.2);
    for (let i = 0; i < geese.length; i++) {
      line.at(t, i * GEESE.apart, m);
      manners[i].mind(m, t);
      const last = i === geese.length - 1;
      const look = last ? 0.9 * near * (1 - fuss) : 0.35 * Math.sin(t * 0.6 + i * 2);
      geese[i].pose(m, t, ground(m.x, m.z), last ? fuss : 0, look);
    }
    const gap = (geese.length - 1) * GEESE.apart + mix(GEESE.crew, 1.0, near);
    line.at(t, gap, m);
    manners[geese.length].mind(m, t);
    m.act = 'puffed';
    this.stylist.pose(m, t, ground(m.x, m.z));
  }
}

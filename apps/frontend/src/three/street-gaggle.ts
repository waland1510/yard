import { mix } from './figure-sculpt';
import { Manners } from './manners';
import { Goose } from './street-goose';
import { Person } from './street-person';
import { spell, wrapped } from './street-pose';
import type { Procession } from './street-procession';
import type { Puppets } from './street-puppets';
import { castAs } from './street-stance';
import { newMoment } from './street-walks';

export const GAGGLE = { speed: 1.5, apart: 0.7, lead: 2.4 } as const;
const GRUDGE = 11;
const [FEATHERS, HOOD] = [0x8d7f6d, 0x1d1b1c];

const LATE_FOR_WORK = castAs('man', {
  cut: 'parka',
  coat: 0xb3262a,
  trim: 0x20242c,
  legs: 0x20242c,
  hat: { kind: 'beanie', colour: 0xf2f2ee },
});

/** Canada geese see somebody off the pavement. They have right of way, and they know it. */
export class Gaggle {
  private readonly geese: Goose[];
  private readonly trespasser: Person;
  private readonly manners: Manners[];
  private readonly m = newMoment();

  constructor(
    puppets: Puppets,
    private readonly line: Procession,
    count: number,
    private readonly ground: (x: number, z: number) => number
  ) {
    this.trespasser = new Person(puppets, LATE_FOR_WORK, 'plain', 0.7);
    this.manners = Array.from({ length: count + 1 }, () => new Manners(puppets.throng));
    this.geese = Array.from(
      { length: count },
      (_, i) => new Goose(puppets, [1.12, 0.98, 1.04, 0.94, 1][i % 5], i * 0.37, { feathers: FEATHERS, neck: HOOD })
    );
  }

  tick(t: number) {
    const { geese, line, manners, m, ground } = this;
    const near = spell(wrapped(t, GRUDGE), 1, 5.2, 6.4, GRUDGE - 1);
    line.at(t, 0, m);
    manners[geese.length].mind(m, t);
    m.act = 'puffed';
    this.trespasser.pose(m, t, ground(m.x, m.z));
    for (let i = 0; i < geese.length; i++) {
      line.at(t, mix(GAGGLE.lead, 1.1, near) + i * GAGGLE.apart, m);
      manners[i].mind(m, t);
      geese[i].pose(m, t, ground(m.x, m.z), i === 0 ? near * 0.9 : 0, i === 0 ? 0 : 0.35 * Math.sin(t * 0.6 + i * 2));
    }
  }
}

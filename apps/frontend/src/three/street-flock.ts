import { pickFloat } from './rng';
import type { Piece, Puppets } from './street-puppets';
import { newMoment, type Outing, RIDING, SIGNAL } from './street-walks';

const FLIGHT = 6.5;
const NERVOUS = 2.6;

interface Bird {
  body: Piece;
  wings: Piece[];
  shade: Piece;
  x: number;
  z: number;
  yaw: number;
  late: number;
  high: number;
  wide: number;
  quirk: number;
}

export class Flock {
  private readonly birds: Bird[];
  private readonly alarms: number[] = [];
  private readonly loop: number;

  constructor(
    private readonly puppets: Puppets,
    rng: () => number,
    count: number,
    private readonly corner: { sx: number; sz: number },
    bicycles: readonly Outing[]
  ) {
    const [cx, cz] = [corner.sx * 4.1, corner.sz * 4.1];
    this.birds = Array.from({ length: count }, (_, i) => {
      const angle = i * 2.4;
      const reach = 0.28 * Math.sqrt(i + 0.4);
      return {
        body: puppets.piece('pigeon', [0x9aa3b2, 0x7f8a9c, 0xb9bcc6, 0xa58f86][i % 4]),
        wings: [0, 1].map(() => puppets.piece('wing', [0xb4bbc8, 0x98a2b3, 0xd6d8de, 0xb9a59c][i % 4], 'thin')),
        shade: puppets.piece('shade', 0xffffff, 'shade'),
        x: cx + Math.cos(angle) * reach,
        z: cz + Math.sin(angle) * reach,
        yaw: rng() * Math.PI * 2,
        late: rng() * 0.45,
        high: pickFloat(rng, 2.6, 4.4),
        wide: pickFloat(rng, -1, 1),
        quirk: rng() * 9,
      };
    });
    this.loop = bicycles.reduce((all, { period }) => Math.max(all, period), SIGNAL);
    const m = newMoment();
    let near = false;
    for (let t = 0; t < this.loop; t += 0.1) {
      const now = bicycles.some((outing) => outing.at(t, m).size > 0 && Math.hypot(m.x - cx, m.z - cz) < NERVOUS);
      if (now && !near) this.alarms.push(t);
      near = now;
    }
    if (this.alarms.length === 0) this.alarms.push(RIDING.from + 3);
  }

  private since(t: number) {
    const now = t % this.loop;
    return Math.min(...this.alarms.map((alarm) => (now - alarm + this.loop) % this.loop));
  }

  tick(t: number) {
    const { puppets, corner } = this;
    const since = this.since(t);
    for (const bird of this.birds) {
      const u = Math.min(1, Math.max(0, (since - bird.late) / FLIGHT));
      const flying = u > 0 && u < 1;
      const arc = Math.sin(Math.PI * u);
      const swoop = Math.sin(Math.PI * 2 * u);
      const out = 2.5 * arc;
      const [x, z] = [
        bird.x + corner.sx * out + corner.sz * swoop * bird.wide * 0.7,
        bird.z + corner.sz * out - corner.sx * swoop * bird.wide * 0.7,
      ];
      const stroll = flying ? 0 : 0.12 * Math.sin(t * 0.5 + bird.quirk);
      const turn =
        bird.yaw + (flying ? u * Math.PI * 2 * (bird.wide > 0 ? 1 : -1) : 0.6 * Math.sin(t * 0.4 + bird.quirk));
      const height = bird.high * arc ** 0.75;
      puppets.frame(x + stroll * Math.sin(turn), 0.012, z + stroll * Math.cos(turn), turn);
      const peck = flying ? 0 : 0.75 * Math.max(0, Math.sin(t * 2.2 + bird.quirk)) ** 6;
      puppets.put(bird.shade, 0, 0.012, 0, [0.1 * (1 - arc * 0.6), 1, 0.15 * (1 - arc * 0.6)]);
      puppets.put(bird.body, 0, height, 0, 1.15, peck - (flying ? 0.35 : 0));
      const beat = flying ? 1.05 * Math.sin(t * 21 + bird.quirk) : 0;
      bird.wings.forEach((wing, i) => {
        const side = i ? -1 : 1;
        if (!flying) puppets.put(wing, side * 0.058, 0.145, 0.02, [side * 0.3, 1, 1.25], peck, 0, -side * 1.25);
        else puppets.put(wing, side * 0.045, height + 0.16, 0.02, [side * 1.35, 1, 1.25], -0.3, 0, side * beat);
      });
    }
  }
}

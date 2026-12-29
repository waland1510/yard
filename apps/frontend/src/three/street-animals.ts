import { BREEDS, type Breed, beastBody, beastFrame, type Frame, HEAD, LEG, RIBS, RUMP, TAIL } from './figure-beasts';
import { bearing, bend, carried, hanging, LEFT, type Vec, within } from './figure-maths';
import { mix, Sculpt, smooth } from './figure-sculpt';
import type { Body } from './street-figures';
import type { Piece, Prop, Puppets } from './street-puppets';
import type { Moment } from './street-walks';

const DARK = 0x14100e;
const DOWN = 0.54;

const CROWN: Prop = {
  name: 'crown',
  model: (grain) => {
    const [points, split] = [5, grain === 'near' ? 4 : 2];
    const sculpt = new Sculpt().sheet(4, points * split, (r, c) => {
      const angle = (c / split / points) * Math.PI * 2;
      const [rim, inner] = [r === 1 || r === 2, r > 1];
      const peak = Math.abs(((c % split) / split) * 2 - 1);
      const out = (rim ? 1.14 : 1) - (inner ? 0.14 : 0);
      return {
        x: Math.sin(angle) * out,
        y: rim ? 0.55 + peak * 0.6 : 0,
        z: Math.cos(angle) * out,
        tone: inner ? 0.55 : 1,
      };
    });
    for (let i = 0; grain === 'near' && i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      sculpt.ball(Math.sin(angle) * 1.08, 1.2, Math.cos(angle) * 1.08, 0.17, 0.17, 0.17, 6, 4);
    }
    return sculpt.finish();
  },
};

export class Animal {
  private readonly body: Body;
  private readonly shade: Piece;
  private readonly crown: Piece | null;
  private readonly lead: Piece | null;
  private readonly breed: Breed;
  private readonly frame: Frame;
  private gone = false;

  constructor(
    private readonly puppets: Puppets,
    kind: keyof typeof BREEDS,
    private readonly quirk: number,
    { collar, crowned = false, led = false }: { collar?: number; crowned?: boolean; led?: boolean } = {}
  ) {
    const breed = BREEDS[kind];
    this.breed = breed;
    this.frame = beastFrame(breed);
    const { coat, belly, face, socks, tip } = breed.colours;
    this.body = puppets.figures.enrol(
      kind,
      (grain) => beastBody(breed, grain),
      [coat, belly, face, socks, DARK, collar ?? coat, tip],
      'fur'
    );
    this.shade = puppets.piece('shade', 0xffffff, 'shade');
    this.crown = crowned ? puppets.piece(CROWN, 0xffc93d, 'gloss') : null;
    this.lead = led ? puppets.piece('limb', 0x5a2028) : null;
  }

  hide() {
    if (this.gone) return;
    this.gone = true;
    this.puppets.figures.hide(this.body);
    this.puppets.hide(this.shade);
    if (this.crown) this.puppets.hide(this.crown);
    if (this.lead) this.puppets.hide(this.lead);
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
    const { puppets, body, breed, quirk } = this;
    const { figures } = puppets;
    const { rests, legs } = this.frame;
    const { tall, long, wide } = breed;
    const [sin, cos] = [Math.sin(m.yaw), Math.cos(m.yaw)];
    puppets.frame(m.x + beside * cos + ahead * sin, ground + lift, m.z + ahead * cos - beside * sin, m.yaw, m.size);
    puppets.stand(body, Math.max(0.14, long * 0.32), tall + 0.15);
    puppets.put(this.shade, 0, 0.012 - lift, 0, [wide * 1.9, 1, long * 0.75]);

    const going = still ? 0 : smooth(0.05, 0.6, m.pace);
    const sit = m.act === 'sit' ? m.still : 0;
    const stride = tall * 1.7;
    const cycle = m.gone / stride + quirk;
    const trot = going * tall * 0.022 * Math.sin(cycle * Math.PI * 4);
    const brace = still ? 0.03 * Math.sin(t * 2.6) : 0;
    const pitch = -0.62 * sit;
    const way = bearing(pitch, 0, brace);
    const rump: Vec = [brace * 0.4, mix(rests[RUMP][1], tall * 0.38, sit) + trot, rests[RUMP][2]];
    const ribs = carried(way, rump, 0, rests[RIBS][1] - rests[RUMP][1], rests[RIBS][2] - rests[RUMP][2]);
    const breath = 1 + 0.012 * Math.sin(t * (still ? 4 : 2.4) + quirk);
    const chest = bearing(pitch, 0, brace);
    figures.bone(body, RUMP, rump, way, rests[RUMP]);
    figures.bone(
      body,
      RIBS,
      ribs,
      [[chest[0][0] * breath, chest[0][1] * breath, chest[0][2] * breath], chest[1], chest[2]],
      rests[RIBS]
    );

    const glance = Math.sin(t * 0.7 + quirk * 3) + 0.5 * Math.sin(t * 1.63 + quirk);
    const look = (1 - going * 0.75) * 0.75 * smooth(0.2, 1.1, Math.abs(glance)) * Math.sign(glance) * (1 - sit * 0.6);
    const nose = 0.06 * Math.sin(t * 1.4 + quirk * 5) + 0.1 * going + 0.03 * going * Math.sin(cycle * Math.PI * 4 + 1);
    const neck = carried(way, ribs, 0, rests[HEAD][1] - rests[RIBS][1], rests[HEAD][2] - rests[RIBS][2]);
    const head: Vec = [neck[0] + look * 0.03, neck[1] - going * tall * 0.05 - sit * 0.01, neck[2] - sit * long * 0.06];
    const facing = bearing(nose, look);
    figures.bone(body, HEAD, head, facing, rests[HEAD]);
    if (this.crown) {
      const { skull } = breed;
      puppets.fix(this.crown, carried(facing, head, 0, skull * 0.9, skull * 0.3), facing, skull * 0.52);
    }

    const brush = breed.tail === 'brush';
    const wag = brush ? 0.2 * Math.sin(t * 1.6 + quirk) : (0.25 + 0.3 * going) * Math.sin(t * 9 + quirk);
    const tail = carried(way, rump, 0, rests[TAIL][1] - rests[RUMP][1], rests[TAIL][2] - rests[RUMP][2]);
    const raised = brush ? -0.32 + 0.1 * sit : breed.tail === 'whip' ? 0.35 - 0.8 * sit : 0.8;
    figures.bone(body, TAIL, tail, bearing(raised, wag), rests[TAIL]);

    for (const i of [0, 1, 2, 3]) {
      const hind = i > 1;
      const from = hind ? RUMP : RIBS;
      const joint = LEG + i * 2;
      const rest = rests[joint];
      const at = carried(way, hind ? rump : ribs, rest[0], rest[1] - rests[from][1], rest[2] - rests[from][2]);
      const phase = (((cycle + (i === 0 || i === 3 ? 0 : 0.5) + (hind ? 0.04 : 0)) % 1) + 1) % 1;
      const { forward, up } = this.paw(phase, stride);
      const home = rest[2] + (hind ? -0.03 * tall : 0.01) + sit * (hind ? long * 0.34 : -0.02);
      const paw: Vec = [rest[0] * (1 + sit * (hind ? 0.5 : 0)), 0.004 + going * up, home + going * forward];
      const { upper, lower } = legs[i];
      const foot = within(at, paw, upper + lower - 1e-3);
      const knee = bend(at, foot, upper, lower, [0, 0, hind ? -1 : 1]);
      figures.bone(body, joint, at, hanging(at, knee, LEFT), rest);
      figures.bone(body, joint + 1, knee, hanging(knee, foot, LEFT), rests[joint + 1]);
    }

    if (this.lead && hand) {
      const clip: Vec = [head[0], mix(ribs[1], head[1], 0.72) + 0.02, mix(ribs[2], head[2], 0.5)];
      puppets.line(this.lead, clip, [hand[0] - beside, hand[1] - lift, hand[2] - ahead], 0.006);
    }
  }

  private paw(phase: number, stride: number) {
    const travel = stride * DOWN;
    if (phase < DOWN) return { forward: travel * (0.5 - phase / DOWN), up: 0 };
    const w = (phase - DOWN) / (1 - DOWN);
    return { forward: travel * (smooth(0, 1, w) - 0.5), up: this.breed.tall * 0.17 * Math.sin(Math.PI * w) };
  }
}

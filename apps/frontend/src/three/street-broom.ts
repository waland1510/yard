import type { Direction } from './directions';
import type { Vec } from './figure-maths';
import { mix, Sculpt, smooth } from './figure-sculpt';
import { angleOf, bank, comeIn, entrance, goOut, sweep } from './street-airways';
import { Flight, newAirborne } from './street-flight';
import { Mannequin } from './street-mannequin';
import { MINUTE } from './street-owl-post';
import { aim, newAxis, newHeading, reach, wrapped } from './street-pose';
import { slab } from './street-post';
import type { Piece, Prop, Puppets } from './street-puppets';
import { castAs } from './street-stance';
import { tint } from './street-tint';

const TURN = Math.PI * 2;

const BROOM: Prop = {
  name: 'flying-broom',
  model: (grain) => {
    const near = grain === 'near';
    const [wood, twine, straw, dark] = [0x8a5a30, 0x9a2430, 0xd0a052, 0x7a5424].map((hex) => tint(hex));
    const around = near ? 7 : 4;
    const sculpt = new Sculpt()
      .bar([0, 0.03, 1.12], [0, -0.012, 0.5], 0.02, 0.023, around, wood)
      .bar([0, -0.012, 0.5], [0, 0, -0.62], 0.023, 0.025, around, wood)
      .ball(0, 0.03, 1.13, 0.026, 0.026, 0.026, around, 4, wood);
    sculpt.tube(
      [
        { at: [0, 0, -1.42] as const, rx: 0.05, ry: 0.045, tone: dark },
        { at: [0, 0, -1.36] as const, rx: 0.135, ry: 0.115, tone: straw },
        { at: [0, 0, -1.1] as const, rx: 0.155, ry: 0.13, tone: straw },
        { at: [0, 0, -0.86] as const, rx: 0.105, ry: 0.095, tone: straw },
        { at: [0, 0, -0.7] as const, rx: 0.046, ry: 0.046, tone: dark },
        { at: [0, 0, -0.6] as const, rx: 0.03, ry: 0.03, tone: dark },
      ],
      near ? 12 : 7,
      'z'
    );
    for (const z of [-0.72, -0.86]) {
      const r = z > -0.8 ? 0.055 : 0.108;
      sculpt.tube(
        [-0.018, 0, 0.018].map((d, i) => ({
          at: [0, 0, z + d] as const,
          rx: i === 1 ? r + 0.01 : r - 0.02,
          ry: i === 1 ? r : r - 0.02,
          tone: twine,
        })),
        near ? 12 : 7,
        'z'
      );
    }
    for (let i = 0; i < (near ? 16 : 7); i++) {
      const angle = i * 2.4;
      const out = 0.05 + 0.09 * ((i * 0.37) % 1);
      const [x, y] = [Math.sin(angle) * out, Math.cos(angle) * out * 0.85];
      sculpt.bar(
        [x, y, -1.25],
        [x * 1.55, y * 1.5, -1.5 - 0.1 * ((i * 0.61) % 1)],
        0.017,
        0.003,
        3,
        i % 3 ? straw : dark
      );
    }
    return sculpt.finish();
  },
};

const RIBBON: Prop = {
  name: 'scarf-end',
  model: () => slab(new Sculpt(), [0, 0, -0.12], [0.16, 0.02, 0.26]).finish(),
};

const SEAT: Vec = [0, 0.1, -0.16];
const LINKS = 5;
const SPARKS = 11;
const SPARK = 0.042;

const air = newAirborne();
const tail = newAirborne();
const way = newHeading();
const lean = newHeading();
const hips = newHeading();
const flap = newHeading();
const at = newAxis();
const link = newAxis();

export class BroomRider {
  readonly flight: Flight;
  private readonly rider: Mannequin;
  private readonly broom: Piece;
  private readonly lamp: Piece;
  private readonly ribbon: Piece[];
  private readonly sparks: Piece[];
  private gone = false;

  constructor(
    private readonly puppets: Puppets,
    roads: readonly Direction[],
    rng: () => number,
    fine: boolean
  ) {
    const from = roads[Math.floor(rng() * roads.length)];
    const [a, turned] = [angleOf(from), rng() < 0.5 ? 1 : -1];
    const others = roads.filter((dir) => dir !== from);
    const to = others[Math.floor(rng() * others.length)] ?? from;
    const direct = sweep(a, angleOf(to), turned) || TURN;
    const by = direct < Math.PI * 1.2 ? direct + TURN : direct;
    const route = (start: number) => {
      const flight = new Flight(entrance(from), start);
      comeIn(flight, from, 14, 8.5);
      bank(flight, {
        from: a + turned * 0.75,
        by: by - 1.5,
        way: turned,
        reach: 4.9,
        speed: 6.8,
        high: (k) => mix(7, 4.5, smooth(0, 0.3, k)) + 3 * smooth(0.72, 1, k),
      });
      goOut(flight, to, 8, 14);
      return flight;
    };
    this.flight = route(MINUTE - 1 - route(0).now);
    this.rider = new Mannequin(
      puppets,
      castAs('woman', {
        cut: 'coat',
        coat: 0x3f8a5c,
        trim: 0xe9c46a,
        shirt: 0xe9c46a,
        legs: 0x4a2f6a,
        shoes: 0x2a1a14,
        gloves: 0x7a4a2c,
        skin: 0x9a6442,
        hair: 0x2a1610,
        hairstyle: 'long',
        scarf: 0xe2542e,
        hat: { kind: 'wizard', colour: 0x5a3f8a },
      })
    );
    this.broom = puppets.piece(BROOM, 0xffffff);
    this.lamp = puppets.piece('ball', 0xffd27a, 'glow');
    this.ribbon = Array.from({ length: LINKS }, (_, i) => puppets.piece(RIBBON, i % 2 ? 0xf0c04a : 0xe2542e));
    this.sparks = Array.from({ length: fine ? SPARKS : 0 }, (_, i) =>
      puppets.piece('ball', i % 3 === 0 ? 0xfff0b8 : 0xffb23a, 'glow')
    );
  }

  private hide() {
    if (this.gone) return;
    this.gone = true;
    this.rider.hide();
    for (const piece of [this.broom, this.lamp, ...this.ribbon, ...this.sparks]) this.puppets.hide(piece);
  }

  pose(minute: number, t: number) {
    const { flight, puppets, rider } = this;
    const { rig } = rider;
    const u = wrapped(minute - flight.start, MINUTE) + flight.start;
    if (u > flight.now) {
      this.hide();
      return;
    }
    this.gone = false;
    flight.at(u, air);
    const size = smooth(flight.start, flight.start + 0.6, u) * smooth(flight.now, flight.now - 0.6, u);
    const bob = 0.05 * Math.sin(t * 2.7);
    const pitch = Math.max(-0.5, Math.min(0.55, -Math.atan2(air.rise, Math.max(3, air.speed)) * 0.75));
    const roll = air.bank * 0.9 + 0.05 * Math.sin(t * 1.9);
    rider.stand(air.x, air.y + bob, air.z, air.yaw, Math.max(0.001, size));

    aim(way, pitch, 0, roll);
    puppets.fix(this.broom, CENTRE, way);
    reach(at, way, CENTRE, 0, -0.12, 1.02);
    puppets.fix(this.lamp, at, way, 0.055);

    reach(at, way, CENTRE, SEAT[0], SEAT[1], SEAT[2]);
    aim(hips, pitch + 0.5, 0, roll);
    aim(lean, pitch + 0.86, 0, roll * 0.85);
    rig.trunk([at[0], at[1], at[2]], hips, lean);
    for (const i of [0, 1]) {
      const side = i ? -1 : 1;
      const ankle = reach(at, way, CENTRE, side * 0.15, -0.36 + 0.02 * side, -0.5 + 0.03 * Math.sin(t * 3 + i));
      rig.leg(i, [ankle[0], ankle[1], ankle[2]], pitch + 1.15, 0.12, [side * 0.55, -0.25, 1]);
      const wrist = reach(at, way, CENTRE, side * 0.035, 0.045, 0.5 + 0.09 * side);
      rig.arm(i, [wrist[0], wrist[1], wrist[2]], 1.7, [side * 0.9, -0.5, 0]);
    }
    aim(flap, pitch * 0.4 - 0.05, air.bank * -0.5 + 0.12 * Math.sin(t * 0.9), roll * 0.45);
    rider.face(flap);

    const { neck } = rig;
    link[0] = neck[0];
    link[1] = neck[1] - 0.02;
    link[2] = neck[2] - 0.1;
    for (let i = 0; i < LINKS; i++) {
      const wave = Math.sin(t * 9 - i * 1.1) * (0.12 + i * 0.07);
      aim(flap, 0.22 + wave, 0.35 * Math.sin(t * 5.3 - i * 0.8), wave * 0.8);
      puppets.fix(this.ribbon[i], link, flap);
      reach(link, flap, link, 0, 0, -0.22);
    }

    for (let i = 0; i < this.sparks.length; i++) {
      const age = ((t * 1.6 + i / this.sparks.length) % 1) * 0.9;
      flight.at(Math.max(flight.start, u - age), tail);
      const drift = age * 0.7;
      puppets.frame(tail.x, tail.y, tail.z, tail.yaw);
      const twinkle = 0.6 + 0.4 * Math.sin(t * 23 + i * 2);
      puppets.put(
        this.sparks[i],
        0.22 * Math.sin(i * 2.4) * (0.3 + drift),
        0.14 * Math.cos(i * 1.7) - drift * 0.6,
        -1.35,
        SPARK * twinkle * (1 - age / 0.9) * size
      );
    }
  }
}

const CENTRE: Vec = [0, 0, 0];

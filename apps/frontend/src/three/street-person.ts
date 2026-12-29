import { footfall, planted, RUNNING } from './figure-gait';
import { type Bearing, bearing, type Vec } from './figure-maths';
import type { Rig } from './figure-rig';
import { mix, smooth } from './figure-sculpt';
import { Mannequin, type Outfit } from './street-mannequin';
import type { Piece, Puppets } from './street-puppets';
import type { Act, Moment } from './street-walks';

export type Carriage = 'plain' | 'lead' | 'linkLeft' | 'linkRight' | 'reach' | 'hail' | 'push' | 'tow';

const BAGS = {
  tote: { size: [0.34, 0.62, 0.36], drop: 0.02 },
  case: { size: [0.3, 0.42, 0.42], drop: 0 },
  handbag: { size: [0.32, 0.34, 0.27], drop: 0 },
} as const;

const TURN = Math.PI * 2;

export class Person {
  private readonly figure: Mannequin;
  private readonly rig: Rig;
  private readonly umbrella: Piece[] = [];
  private readonly bag: Piece | null;
  private readonly balloon: Piece[] = [];
  private readonly phone: Piece | null;
  private readonly rolling: Piece | null;
  private readonly all: Piece[];
  private gone = false;

  constructor(
    private readonly puppets: Puppets,
    private readonly outfit: Outfit,
    private readonly carriage: Carriage = 'plain',
    private readonly quirk = 0,
    rolling = 0x2a2d35
  ) {
    this.figure = new Mannequin(puppets, outfit);
    this.rig = this.figure.rig;
    if (outfit.umbrella !== undefined) {
      this.umbrella.push(puppets.piece('canopy', outfit.umbrella, 'thin'), puppets.piece('limb', 0x2a2622));
    }
    this.bag = outfit.bag ? puppets.piece('bag', outfit.bag.colour) : null;
    if (outfit.balloon !== undefined) {
      this.balloon.push(puppets.piece('ball', outfit.balloon), puppets.piece('limb', 0xf4efe2));
    }
    this.phone = outfit.phone ? puppets.piece('phone', 0xffffff, 'glow') : null;
    this.rolling =
      carriage === 'push'
        ? puppets.piece('buggy', rolling, 'thin')
        : carriage === 'tow'
          ? puppets.piece('suitcase', rolling)
          : null;
    this.all = [
      ...this.umbrella,
      ...this.balloon,
      ...[this.bag, this.phone, this.rolling].filter((piece) => piece !== null),
    ];
  }

  hide() {
    if (this.gone) return;
    this.gone = true;
    this.figure.hide();
    for (const piece of this.all) this.puppets.hide(piece);
  }

  pose(m: Moment, t: number, ground: number, beside = 0, ahead = 0) {
    if (m.size < 0.02) {
      this.hide();
      return;
    }
    this.gone = false;
    const { puppets, outfit, carriage, quirk, rig } = this;
    const { legs } = outfit.physique;
    const [sin, cos] = [Math.sin(m.yaw), Math.cos(m.yaw)];
    const x = m.x + beside * cos + ahead * sin;
    const z = m.z + ahead * cos - beside * sin;
    this.figure.stand(x, ground, z, m.yaw, m.size);

    const size = outfit.scale * legs;
    const cycle = m.strides / size + quirk / TURN;
    const running = m.pace > RUNNING;
    const rush = smooth(1.6, 2.4, m.pace);
    const going = smooth(0.05, 0.75, m.pace);
    const doing = (act: Act) => (m.act === act ? m.still : 0);
    const puffed = doing('puffed');
    const breath = Math.sin(t * (1.6 + 3 * puffed) + quirk) * (0.004 + 0.008 * puffed);

    const rest = (1 - going) * Math.sin(t * 0.31 + quirk * 3);
    const weight = smooth(0.15, 0.5, Math.abs(rest)) * Math.sign(rest) * (1 - puffed);
    const beat = (offset: number) => Math.cos((cycle - offset) * TURN * 2);
    const bounce = mix(0.017 * beat(planted(false) / 2), 0.04 * beat(0.43), rush) * going;
    const hipY = rig.hipHeight - going * 0.026 - Math.abs(weight) * 0.012 - puffed * 0.09 + bounce;
    const twist = going * mix(0.11, 0.16, rush) * Math.cos(cycle * TURN);
    const list = going * 0.055 * Math.sin((cycle - 0.03) * TURN) + weight * 0.06;
    const shift = -going * 0.018 * Math.sin((cycle - 0.03) * TURN) + weight * 0.038;
    const lean =
      outfit.stoop +
      going * 0.03 +
      rush * 0.16 +
      puffed * 0.62 +
      (carriage === 'reach' ? 0.34 * going : 0) +
      (outfit.phone ? 0.06 : 0);
    const pelvis = bearing(lean * 0.45, -twist, -list);
    const chest = bearing(lean, twist * 0.9, list * 0.45);
    rig.trunk([shift, hipY + breath * 0.3, -Math.sin(lean) * 0.12], pelvis, chest);

    for (const i of [0, 1]) this.step(i, cycle, m.step / outfit.scale, going, running, weight, size);
    for (const i of [0, 1]) {
      const swing = -going * Math.cos((cycle - 0.06 + (i ? 0.5 : 0)) * TURN);
      const palm = rig.arm(i, this.reach(i, swing, rush, m, t, breath), this.grips(i) ? 1.75 : mix(0.42, 1.5, rush));
      if (i === 0) this.carry(palm, cycle, going);
      else this.shelter(palm, t);
    }
    this.look(m, t, lean, chest, cycle, going, puffed);
    this.figure.darken(shift, 0, 0.34, 0.36 + 0.13 * going, ground * 0.1);
    if (carriage === 'push' && this.rolling) puppets.put(this.rolling, 0, 1.0 / outfit.scale, 0.45, 1 / outfit.scale);
    if (carriage === 'tow' && this.rolling) puppets.put(this.rolling, -0.27, 0, -0.42, 1, -0.5);
  }

  private step(i: number, cycle: number, step: number, going: number, running: boolean, weight: number, size: number) {
    const side = i ? -1 : 1;
    const { hips, legs } = this.outfit.physique;
    const at = (((cycle + (i ? 0.5 : 0)) % 1) + 1) % 1;
    const { ahead, up, tilt } = footfall(at, step / legs, running);
    const free = smooth(0.1, 1, -side * weight);
    const standing = { x: 0.098 * hips + free * 0.025, z: (i ? -0.018 : 0.02) + free * 0.07 };
    const ankle: Vec = [
      side * mix(standing.x, 0.052, going),
      mix(0.08, 0.08 + (up - 0.08) * legs, going),
      mix(standing.z, ahead * legs, going),
    ];
    this.rig.leg(i, ankle, tilt * going, mix(0.2 + free * 0.12, 0.09, going) * (size < 0.75 ? 0.5 : 1));
  }

  private grips(i: number) {
    const { carriage } = this;
    if (carriage === 'push') return true;
    if (i === 0) return this.bag !== null || carriage === 'lead';
    return this.umbrella.length > 0 || this.balloon.length > 0 || carriage === 'tow';
  }

  private look(m: Moment, t: number, lean: number, chest: Bearing, cycle: number, going: number, puffed: number) {
    const { outfit, quirk } = this;
    const chatting = m.act === 'chat' ? m.still : 0;
    const wander = Math.sin(t * 0.43 + quirk * 5) + 0.6 * Math.sin(t * 0.97 + quirk * 2);
    const glance = smooth(0.35, 1.1, Math.abs(wander)) * Math.sign(wander);
    const idle = outfit.phone ? 0 : glance * mix(0.75, 0.3, going) * (1 - 0.75 * chatting);
    const curious = outfit.phone ? 0 : m.regard * smooth(-0.7, -0.35, Math.sin(quirk * 7));
    const turn = mix(idle, m.glance, curious);
    const nod =
      (outfit.phone ? 0.42 : 0.02) +
      lean * 0.18 +
      puffed * 0.2 +
      chatting * 0.09 * Math.sin(t * 2.6 + quirk * 4) * Math.max(0, Math.sin(t * 0.7 + quirk)) +
      0.018 * going * Math.cos((cycle - 0.1) * TURN * 2);
    const way = bearing(nod, turn, 0.05 * glance * (1 - going) + chest[0][1] * 0.3);
    this.figure.face(way);
  }

  private reach(i: number, swing: number, rush: number, m: Moment, t: number, breath: number): Vec {
    const { outfit, carriage, quirk, rig } = this;
    const side = i ? -1 : 1;
    const right = i === 1;
    const on = (x: number, y: number, z: number) => rig.onChest(x, y + breath, z);
    if (right && this.umbrella.length > 0) return on(-0.15, 1.16, 0.27);
    if (right && this.phone) {
      const hand = on(-0.07, 1.22, 0.29);
      this.puppets.put(this.phone, hand[0] + 0.04, hand[1] + 0.045, hand[2] + 0.06, [0.072, 0.15, 0.009], -0.75);
      return hand;
    }
    if (carriage === 'push') return on(side * 0.19, 1.02 / outfit.scale, 0.36);
    if (carriage === 'tow' && right) return on(-0.22, 0.93, -0.12);
    if (carriage === 'reach') return on(side * 0.12, 0.98 + 0.05 * Math.sin(t * 9 + side), 0.5);
    if (carriage === 'hail' && right && m.pace > 1.9) return on(-0.32, 1.86, 0.1 + 0.09 * Math.sin(t * 9));
    if (carriage === 'lead' && !right) return on(0.2, 1.0, 0.24);
    if (carriage === 'linkLeft' && !right) return on(0.17, 1.12, 0.17);
    if (carriage === 'linkRight' && right) return on(-0.17, 1.1, 0.16);
    if (this.balloon.length > 0 && right) return on(-0.2, 1.2, 0.2);
    const angle = swing * mix(0.36, 0.75, rush) + 0.05;
    const flex = mix(0.16 + 0.22 * Math.max(0, swing), 1.35, rush);
    const [upper, fore] = [0.285, 0.25];
    const hanging = on(
      side * (mix(0.245, 0.225, rush) + 0.02 * (outfit.physique.girth - 1)),
      1.4 - upper * Math.cos(angle) - fore * Math.cos(angle + flex) + 0.006,
      upper * Math.sin(angle) + fore * Math.sin(angle + flex)
    );
    if (m.act === 'puffed' && m.still > 0.02) return blend(hanging, [side * 0.13, 0.6, 0.2], m.still);
    if (outfit.bag?.kind === 'handbag' && !right) return on(0.2, 1.1, 0.17);
    if (m.act === 'chat' && m.still > 0.02) {
      const wave = smooth(0.1, 0.9, Math.sin(t * 0.7 + quirk * 4 + side)) * m.still * (outfit.bag && !right ? 0 : 1);
      return blend(hanging, on(side * 0.2, 1.16 + 0.05 * Math.sin(t * 3.4 + side), 0.27), wave);
    }
    if ((m.act === 'wait' || m.act === 'queue') && m.still > 0.02) {
      const idle = Math.sin(quirk * 9);
      if (idle > 0.3 && !outfit.bag) return blend(hanging, on(side * 0.215, 0.965, 0.115), m.still);
      const watch = smooth(0.75, 0.9, Math.sin(t * 0.37 + quirk * 7)) * m.still;
      if (idle < -0.2 && right) return blend(hanging, on(-0.03, 1.2, 0.26), watch);
    }
    return hanging;
  }

  private carry([x, y, z]: Vec, cycle: number, going: number) {
    const { bag } = this.outfit;
    if (!bag || !this.bag) return;
    const { size, drop } = BAGS[bag.kind];
    const swing = 0.1 * going * Math.sin(cycle * TURN - 0.5);
    this.puppets.put(this.bag, x, y - drop, z, size, swing);
  }

  private shelter(hand: Vec, t: number) {
    const { puppets, quirk } = this;
    if (this.umbrella.length > 0) {
      const sway = 0.02 * Math.sin(t * 1.3 + quirk);
      const top: Vec = [hand[0] + 0.1 + sway, 2.02, hand[2] - 0.2];
      puppets.line(this.umbrella[1], [hand[0] - 0.012, hand[1] - 0.12, hand[2] + 0.024], top, 0.0095);
      puppets.put(this.umbrella[0], top[0], top[1] - 0.26, top[2], [0.53, 1.08, 0.53], -0.16, 0, -0.1 - sway);
    }
    if (this.balloon.length > 0) {
      const [bx, by, bz] = [
        hand[0] - 0.08 + 0.09 * Math.sin(t * 0.9 + quirk),
        hand[1] + 1.35,
        hand[2] - 0.12 + 0.07 * Math.sin(t * 1.3 + quirk),
      ];
      puppets.put(this.balloon[0], bx, by, bz, [0.23, 0.28, 0.23]);
      puppets.line(this.balloon[1], hand, [bx, by - 0.28, bz], 0.004);
    }
  }
}

const blend = (a: Vec, b: Vec, k: number): Vec => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

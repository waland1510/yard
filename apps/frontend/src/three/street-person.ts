import { bend, type Piece, type Puppets, type Vec } from './street-puppets';
import type { Act, Moment } from './street-walks';

export type Hat = 'bowler' | 'brim' | 'beanie' | 'cap' | 'wizard';

export interface Outfit {
  scale: number;
  skin: number;
  hair: number;
  hairstyle: 'short' | 'bob' | 'bun' | 'tail' | 'none';
  beard: boolean;
  coat: number;
  cut: 'coat' | 'jacket' | 'dress';
  legs: number;
  scarf?: number;
  hat?: { kind: Hat; colour: number };
  umbrella?: number;
  bag?: { kind: 'tote' | 'case' | 'handbag'; colour: number };
  balloon?: number;
  phone?: boolean;
}

export type Carriage = 'plain' | 'lead' | 'linkLeft' | 'linkRight' | 'reach' | 'hail';

const THIGH = 0.44;
const SHIN = 0.42;
const HIP = 0.86;
const UPPER = 0.29;
const FORE = 0.27;
const STRIDE = 3.9;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export class Person {
  private readonly head: Piece;
  private readonly torso: Piece;
  private readonly shade: Piece;
  private readonly thighs: Piece[];
  private readonly shins: Piece[];
  private readonly uppers: Piece[];
  private readonly fores: Piece[];
  private readonly hands: Piece[];
  private readonly onHead: Piece[] = [];
  private readonly hairPieces: { piece: Piece; at: Vec; size: Vec }[] = [];
  private readonly scarf: Piece[] = [];
  private readonly umbrella: Piece[] = [];
  private readonly bag: Piece[] = [];
  private readonly balloon: Piece[] = [];
  private readonly phone: Piece | null;
  private readonly all: Piece[];
  private gone = false;

  constructor(
    private readonly puppets: Puppets,
    private readonly outfit: Outfit,
    private readonly carriage: Carriage = 'plain',
    private readonly quirk = 0
  ) {
    const { skin, hair, coat, cut, legs } = outfit;
    const pair = <T>(make: () => T) => [make(), make()];
    const slim = cut === 'dress' ? skin : legs;
    this.head = puppets.piece('head', skin);
    this.torso = puppets.piece(cut, coat);
    this.shade = puppets.piece('shade', 0xffffff, 'shade');
    this.thighs = pair(() => puppets.piece('limb', legs));
    this.shins = pair(() => puppets.piece('shin', slim));
    this.uppers = pair(() => puppets.piece('limb', coat));
    this.fores = pair(() => puppets.piece('limb', coat));
    this.hands = pair(() => puppets.piece('ball', skin));
    if (outfit.hairstyle !== 'none') this.onHead.push(puppets.piece(outfit.hairstyle === 'bob' ? 'bob' : 'hair', hair));
    if (outfit.hat) this.onHead.push(puppets.piece(outfit.hat.kind, outfit.hat.colour));
    if (outfit.hairstyle === 'bun') this.hairball(hair, [0, 0.13, -0.13], [0.075, 0.07, 0.07]);
    if (outfit.hairstyle === 'tail') this.hairball(hair, [0, -0.06, -0.19], [0.045, 0.14, 0.05]);
    if (outfit.beard) this.hairball(hair, [0, -0.115, 0.075], [0.1, 0.085, 0.085]);
    if (outfit.scarf !== undefined) {
      this.scarf.push(puppets.piece('scarf', outfit.scarf), puppets.piece('box', outfit.scarf));
    }
    if (outfit.umbrella !== undefined) {
      this.umbrella.push(puppets.piece('canopy', outfit.umbrella, 'thin'), puppets.piece('limb', 0x2a2622));
    }
    if (outfit.bag) {
      this.bag.push(puppets.piece('box', outfit.bag.colour), puppets.piece('limb', outfit.bag.colour));
    }
    if (outfit.balloon !== undefined) {
      this.balloon.push(
        puppets.piece('ball', outfit.balloon),
        puppets.piece('limb', 0xf4efe2),
        puppets.piece('cone', outfit.balloon)
      );
    }
    this.phone = outfit.phone ? puppets.piece('box', 0xbfe4ff, 'glow') : null;
    this.all = [
      this.head,
      this.torso,
      this.shade,
      ...this.thighs,
      ...this.shins,
      ...this.uppers,
      ...this.fores,
      ...this.hands,
      ...this.onHead,
      ...this.hairPieces.map(({ piece }) => piece),
      ...this.scarf,
      ...this.umbrella,
      ...this.bag,
      ...this.balloon,
      ...(this.phone ? [this.phone] : []),
    ];
  }

  private hairball(colour: number, at: Vec, size: Vec) {
    this.hairPieces.push({ piece: this.puppets.piece('ball', colour), at, size });
  }

  hide() {
    if (this.gone) return;
    this.gone = true;
    for (const piece of this.all) this.puppets.hide(piece);
  }

  pose(m: Moment, t: number, ground: number, beside = 0, ahead = 0) {
    if (m.size < 0.02) {
      this.hide();
      return;
    }
    this.gone = false;
    const { puppets, outfit, carriage, quirk } = this;
    const [sin, cos] = [Math.sin(m.yaw), Math.cos(m.yaw)];
    const x = m.x + beside * cos + ahead * sin;
    const z = m.z + ahead * cos - beside * sin;
    puppets.frame(x, ground, z, m.yaw, outfit.scale * m.size);

    const running = Math.min(1, Math.max(0, (m.pace - 1.9) / 0.8));
    const going = Math.min(1, m.pace / 1.1);
    const swing = going * mix(0.46, 0.78, running);
    const phase = (m.gone / outfit.scale) * mix(STRIDE, 2.55, running) + quirk;
    const doing = (act: Act) => (m.act === act ? m.still : 0);
    const puffed = doing('puffed');
    const breath = Math.sin(t * (1.7 + 3 * puffed) + quirk);
    const bob = going * mix(0.022, 0.06, running) * Math.cos(phase * 2) - 0.02 * going;
    const hip = HIP + bob - puffed * 0.05 + breath * 0.003;
    const lean = 0.05 * going + 0.22 * running + 0.75 * puffed + (carriage === 'reach' ? 0.3 * going : 0);
    const sway = 0.03 * going * Math.sin(phase) + (1 - going) * 0.025 * Math.sin(t * 0.6 + quirk * 3);

    puppets.put(this.shade, 0, 0.012 - ground * 0.1, 0, [0.39, 1, 0.46 + 0.16 * Math.abs(Math.sin(phase)) * going]);
    puppets.put(this.torso, 0, hip - HIP * Math.cos(lean), -HIP * Math.sin(lean), 1, lean, 0, sway);
    const [up, fore] = [Math.cos(lean), Math.sin(lean)];
    const chest = (cx: number, cy: number, cz: number): Vec => [
      cx - (cy - HIP) * sway,
      hip + (cy - HIP) * up - cz * fore,
      (cy - HIP) * fore + cz * up,
    ];

    for (const i of [0, 1]) {
      const side = i === 0 ? 1 : -1;
      const ph = phase + (i === 0 ? 0 : Math.PI);
      const theta = swing * Math.sin(ph) + 0.05;
      const knee =
        0.1 * going + swing * mix(1.35, 1.75, running) * Math.max(0, Math.cos(ph + 0.25)) + 0.05 + puffed * 0.25;
      const joint: Vec = [side * 0.085, hip - THIGH * Math.cos(theta), THIGH * Math.sin(theta)];
      const drop = theta - knee;
      const ankle: Vec = [side * 0.09, joint[1] - SHIN * Math.cos(drop), joint[2] + SHIN * Math.sin(drop)];
      puppets.rod(this.thighs[i], [side * 0.08, hip, 0], joint, 0.088);
      puppets.rod(this.shins[i], joint, ankle, 0.062);
      const shoulder = chest(side * 0.195, 1.345, 0);
      const hand = this.reach(side, -swing * Math.sin(ph), running, m, t, chest);
      const elbow = bend(shoulder, hand, UPPER, FORE, [side * 0.5, -0.55, -0.75]);
      puppets.rod(this.uppers[i], shoulder, elbow, 0.066);
      puppets.rod(this.fores[i], elbow, hand, 0.052);
      puppets.put(this.hands[i], hand[0], hand[1], hand[2], 0.052);
      if (i === 0) this.carry(hand);
      else this.shelter(hand, t);
    }

    const looks = (1 - going) * 0.55 * Math.sin(t * 0.55 + quirk * 5) * (m.act === 'chat' ? 0.25 : 1);
    const nod =
      (outfit.phone ? 0.34 : 0) +
      puffed * 0.2 -
      lean * 0.75 +
      doing('chat') * 0.09 * Math.sin(t * 3.1 + quirk * 4) +
      0.03 * going * Math.sin(phase * 2);
    const [hx, hy, hz] = chest(0, 1.595, 0.02);
    puppets.put(this.head, hx, hy, hz, 1.06, nod + lean, looks, sway);
    for (const piece of this.onHead) puppets.put(piece, hx, hy, hz, 1.06, nod + lean, looks, sway);
    for (const { piece, at, size } of this.hairPieces) {
      const [px, pz] = [at[2] * Math.sin(looks), at[2] * Math.cos(looks)];
      const bounce = at[1] < 0 && at[2] < 0 ? 0.03 * going * Math.sin(phase * 2) : 0;
      puppets.put(piece, hx + px, hy + at[1] + bounce, hz + pz, size, 0, looks);
    }
    if (this.scarf.length > 0) {
      const [sx, sy, sz] = chest(0, 0.03, 0);
      puppets.put(this.scarf[0], sx, sy, sz, 1, lean, 0, sway);
      const [tx, ty, tz] = chest(0.07, 1.24, 0.17 + 0.02 * going * Math.sin(phase * 2));
      puppets.put(this.scarf[1], tx, ty, tz, [0.085, 0.3, 0.022], lean - 0.1, 0, 0.12);
    }
  }

  private reach(
    side: number,
    swing: number,
    running: number,
    m: Moment,
    t: number,
    chest: (x: number, y: number, z: number) => Vec
  ): Vec {
    const { outfit, carriage, quirk } = this;
    if (side < 0 && outfit.umbrella !== undefined) return chest(-0.17, 1.14, 0.24);
    if (side < 0 && this.phone) {
      const hand = chest(-0.06, 1.25, 0.32);
      this.puppets.put(this.phone, hand[0], hand[1] + 0.05, hand[2] + 0.01, [0.055, 0.1, 0.012], -0.5);
      return hand;
    }
    if (carriage === 'reach') return chest(side * 0.12, 0.98 + 0.05 * Math.sin(t * 9 + side), 0.5);
    if (carriage === 'hail' && side < 0 && m.pace > 1.9) return chest(-0.32, 1.82, 0.1 + 0.09 * Math.sin(t * 9));
    if (m.act === 'puffed' && m.still > 0.02) {
      const rest = chest(side * 0.22, 0.86, 0.12);
      const knee: Vec = [side * 0.13, HIP - THIGH + 0.06, 0.16];
      return [mix(rest[0], knee[0], m.still), mix(rest[1], knee[1], m.still), mix(rest[2], knee[2], m.still)];
    }
    if (carriage === 'lead' && side > 0) return chest(0.2, 1.02, 0.27);
    if (carriage === 'linkLeft' && side > 0) return chest(0.2, 1.08, 0.2);
    if (carriage === 'linkRight' && side < 0) return chest(-0.2, 1.08, 0.2);
    if (this.balloon.length > 0 && side < 0) return chest(-0.2, 1.2, 0.2);
    if (outfit.bag?.kind === 'handbag' && side > 0) return chest(0.2, 1.05, 0.18);
    if (m.act === 'chat' && m.still > 0.02) {
      const wave = Math.max(0, Math.sin(t * 0.9 + quirk * 4 + side)) * m.still;
      return chest(
        side * (0.24 - 0.04 * wave),
        0.84 + 0.34 * wave + 0.04 * Math.sin(t * 5 + side) * wave,
        0.06 + 0.24 * wave
      );
    }
    if (m.act === 'wait' && m.still > 0.02 && side > 0 && !outfit.bag && Math.sin(t * 0.35 + quirk * 7) > 0.55) {
      return chest(0.02, 1.2, 0.27);
    }
    const angle = swing * mix(0.85, 1.1, running);
    const tuck = mix(0.5, 0.32, running);
    return chest(side * 0.245, 1.345 - tuck * Math.cos(angle) - 0.02, tuck * Math.sin(angle) + mix(0.05, 0.2, running));
  }

  private carry(hand: Vec) {
    const { bag } = this.outfit;
    if (!bag) return;
    const [w, h, d, drop] = {
      tote: [0.1, 0.32, 0.26, 0.2],
      case: [0.09, 0.27, 0.38, 0.06],
      handbag: [0.09, 0.17, 0.22, 0.12],
    }[bag.kind];
    this.puppets.put(this.bag[0], hand[0] + 0.03, hand[1] - drop - h / 2, hand[2], [w, h, d]);
    this.puppets.rod(
      this.bag[1],
      [hand[0] + 0.03, hand[1] - drop - 0.02, hand[2]],
      [hand[0], hand[1] + 0.03, hand[2]],
      0.012,
      0.05
    );
  }

  private shelter(hand: Vec, t: number) {
    const { puppets, quirk } = this;
    if (this.umbrella.length > 0) {
      const tilt = 0.12 + 0.03 * Math.sin(t * 1.3 + quirk);
      const top: Vec = [hand[0] + 0.05, hand[1] + 1.02, hand[2] - 0.2 + tilt * 0.4];
      puppets.rod(this.umbrella[1], [hand[0], hand[1] - 0.1, hand[2]], top, 0.012);
      puppets.put(this.umbrella[0], top[0], top[1] - 0.24, top[2], [0.66, 0.92, 0.66], tilt - 0.1);
    }
    if (this.balloon.length > 0) {
      const [bx, by, bz] = [
        hand[0] - 0.08 + 0.09 * Math.sin(t * 0.9 + quirk),
        hand[1] + 1.35,
        hand[2] - 0.12 + 0.07 * Math.sin(t * 1.3 + quirk),
      ];
      puppets.put(this.balloon[0], bx, by, bz, [0.24, 0.29, 0.24]);
      puppets.put(this.balloon[2], bx, by - 0.34, bz, [0.045, 0.08, 0.045]);
      puppets.rod(this.balloon[1], hand, [bx, by - 0.32, bz], 0.006);
    }
  }
}

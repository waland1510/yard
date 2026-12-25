import type { Direction } from './directions';
import type { Vec } from './figure-maths';
import { mix, smooth } from './figure-sculpt';
import { Addressee, POST, voice } from './street-addressee';
import { angleOf, bank, comeIn, entrance, goOut, round, sweep } from './street-airways';
import { Flight, newAirborne } from './street-flight';
import { newManner, Owl, type Plumage } from './street-owls';
import { armSideQuadrant, type Quadrant, quadrantSign } from './street-plan';
import { type Axis, aim, newAxis, newHeading, spell, wrapped } from './street-pose';
import { LETTER, LOWER_JAW, MAILBAG, UPPER_JAW } from './street-post';
import type { Piece, Puppets } from './street-puppets';
import { armSpot, SIGNAL } from './street-walks';

type Rng = () => number;

export const MINUTE = SIGNAL * 2;
const TURN = Math.PI * 2;
const ROAD_Y = 0.02;
const LAMP_TOP = 4.47;
const LAMP = { across: 5.55, along: 8.2 } as const;
const ORBIT = 4.7;
const ENVELOPE = 0.36;

interface Corner {
  quadrant: Quadrant;
  angle: number;
  x: number;
  z: number;
}

const cornerAt = (quadrant: Quadrant, reach: number): Corner => {
  const { sx, sz } = quadrantSign(quadrant);
  const angle = Math.atan2(sx, sz);
  return { quadrant, angle, x: Math.sin(angle) * reach, z: Math.cos(angle) * reach };
};

function lampBy(roads: readonly Direction[], { quadrant, angle }: Corner, way: number): Vec | null {
  const lamps = roads.flatMap((dir) =>
    ([1, -1] as const)
      .filter((side) => armSideQuadrant(dir, side) === quadrant)
      .map((side): Vec => {
        const [x, z] = armSpot(dir, side * LAMP.across, LAMP.along);
        return [x, LAMP_TOP, z];
      })
  );
  const ahead = ([x, , z]: Vec) => sweep(angle, Math.atan2(x, z), way) < Math.PI;
  return lamps.find(ahead) ?? lamps[0] ?? null;
}

const inwards = ([x, , z]: Vec) => Math.atan2(-x, -z);

function longWay(from: number, to: number) {
  const by = sweep(from, to, 1);
  return by >= Math.PI * 0.55 && by <= Math.PI * 1.45 ? 1 : TURN - by >= Math.PI * 0.55 && by < Math.PI ? -1 : 1;
}

interface Round {
  flight: Flight;
  drop: number;
}

function arrival(roads: readonly Direction[], rng: Rng, to: Corner) {
  const dir = roads[Math.floor(rng() * roads.length)];
  const from = angleOf(dir);
  const way = longWay(from, to.angle);
  const lamp = lampBy(roads, to, way);
  const route = (start: number): Round => {
    const flight = new Flight(entrance(dir), start);
    comeIn(flight, dir, 13, 8.5);
    const total = sweep(from, to.angle, way);
    const first = Math.min(0.85, total * 0.4);
    bank(flight, {
      from: from + way * first,
      by: total - first - 0.12,
      way,
      reach: ORBIT,
      speed: 6.6,
      high: (k) => mix(6.4, 3.45, smooth(0, 0.85, k)),
    });
    const drop = flight.now;
    if (!lamp) {
      bank(flight, {
        from: to.angle,
        by: Math.max(0.1, sweep(to.angle, from, way) - 0.5),
        way,
        reach: ORBIT + 0.2,
        speed: 6.8,
        high: (k) => mix(3.6, 7.8, k),
      });
      goOut(flight, dir, 7, 12);
      return { flight, drop };
    }
    flight.to(round(to.angle + way * 0.14, 6.6, 4.3), 5);
    flight.to(lamp, 3.4, inwards(lamp));
    flight.until(24);
    const exits = roads.filter((road) => road !== dir);
    const out = exits.length > 0 ? exits[Math.floor(roads.length * 0.6) % exits.length] : dir;
    const at = Math.atan2(lamp[0], lamp[2]);
    const aside = wrapped(at - to.angle + Math.PI, TURN) - Math.PI;
    const spin = sweep(at, angleOf(out), 1) >= Math.PI ? 1 : -1;
    const round2 = sweep(at, angleOf(out), spin);
    flight.to(round(to.angle + aside * 0.5, 6.7, 5.5), 4.2);
    bank(flight, {
      from: at + spin * 0.45,
      by: round2 - 0.95,
      way: spin,
      reach: ORBIT + 0.3,
      speed: 6.4,
      high: (k) => mix(4.9, 7.8, smooth(0.1, 1, k)),
    });
    goOut(flight, out, 7, 12);
    return { flight, drop };
  };
  return route(POST.drop - route(0).drop);
}

function errand(roads: readonly Direction[], from: Corner, to: Corner, way: number): Round | null {
  const lamp = lampBy(roads, from, -way);
  if (!lamp) return null;
  const route = (start: number): Round => {
    const beside = round(from.angle + way * 0.13, ORBIT, ROAD_Y);
    const flight = new Flight(lamp, start, inwards(lamp));
    flight.to(round(from.angle - way * 0.12, 6.6, 3.2), 3.4);
    flight.to(beside, 3, from.angle + Math.PI * 0.86 * way + Math.PI);
    flight.until(flight.now + 3.4);
    const there = sweep(from.angle, to.angle, way);
    bank(flight, {
      from: from.angle + way * 0.13,
      by: there - 0.24,
      way,
      reach: ORBIT,
      speed: 5.2,
      high: (k) => mix(1.2, 3.35, smooth(0, 0.6, k)),
    });
    const drop = flight.now;
    bank(flight, {
      from: to.angle - way * 0.11,
      by: TURN - there - 0.35,
      way,
      reach: ORBIT + 0.2,
      speed: 5.8,
      high: (k) => mix(3.4, 5, smooth(0, 0.8, k)),
    });
    flight.to(lamp, 3.4, inwards(lamp));
    return { flight, drop };
  };
  return route(POST.second - route(0).drop);
}

const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

function glance(t: number, quirk: number, far: number) {
  const beat = t / 2.3 + quirk;
  const k = Math.floor(beat);
  const now = (hash(k + quirk) * 2 - 1) * far;
  const next = (hash(k + 1 + quirk) * 2 - 1) * far;
  return mix(now, next, smooth(0.86, 0.98, beat - k));
}

const cocked = (t: number, quirk: number) => {
  const beat = t / 3.7 + quirk * 1.7;
  const k = Math.floor(beat);
  const side = hash(k * 3.3 + quirk);
  return (side > 0.6 ? 0.5 : side < 0.2 ? -0.5 : 0) * spell(beat - k, 0.2, 0.28, 0.8, 0.88);
};

const towards = (fromX: number, fromZ: number, yaw: number, x: number, z: number) => {
  const turn = Math.atan2(x - fromX, z - fromZ) - yaw;
  return Math.max(-2.5, Math.min(2.5, wrapped(turn + Math.PI, TURN) - Math.PI));
};

const air = newAirborne();
const manner = newManner();
const way = newHeading();

class Courier {
  readonly grip: Axis;
  private readonly owl: Owl;

  constructor(
    puppets: Puppets,
    plumage: Plumage,
    readonly round: Round,
    private readonly quirk: number,
    private readonly returns: boolean
  ) {
    this.owl = new Owl(puppets, plumage, quirk, 1.12);
    this.grip = this.owl.grip;
  }

  pose(minute: number, t: number, watched: Corner, laden: boolean) {
    const { flight, drop } = this.round;
    const u = wrapped(minute - flight.start, MINUTE) + flight.start;
    if (u > flight.now && !this.returns) {
      this.owl.hide();
      return;
    }
    flight.at(Math.min(u, flight.now), air);
    const row = u > POST.shouts - 0.4 && u < POST.bursts + 0.6 && !this.returns;
    const offended = row ? spell(u, POST.shouts - 0.3, POST.shouts + 0.3, POST.bursts + 0.1, POST.bursts + 0.5) : 0;
    const idle = glance(t, this.quirk, 2.2);
    manner.look = air.perch * mix(idle, 2.9, offended) + (1 - air.perch) * 0;
    manner.nod = air.perch * 0.08 + (laden ? 0.1 : 0);
    manner.tilt = air.perch * (1 - offended) * cocked(t, this.quirk);
    manner.beat = 3;
    manner.clutch = laden ? 1 : 0;
    manner.shrug = air.perch * 0.5 * spell(wrapped(t + this.quirk * 7, 11), 0, 0.25, 0.7, 1.1);
    if (this.returns && u < drop && air.y < 0.4 && air.perch > 0.9) {
      const at = towards(air.x, air.z, air.yaw, watched.x, watched.z);
      manner.look = at;
      manner.nod = 0.75 * spell(u, drop - 6.2, drop - 5.7, drop - 4.6, drop - 4.1);
    }
    const ends = this.returns
      ? 1
      : smooth(flight.start, flight.start + 0.6, u) * smooth(flight.now, flight.now - 0.6, u);
    this.owl.pose(air, t, manner, ends);
  }
}

interface Loafer {
  owl: Owl;
  x: number;
  z: number;
  yaw: number;
  quirk: number;
}

const FOLK: readonly Plumage[] = ['snowy', 'barn', 'grey', 'tawny', 'snowy'];
const SIZES = [0.92, 0.72, 0.8, 0.6, 0.55] as const;
const SCRAPS = 14;

interface PostOptions {
  roads: readonly Direction[];
  sorting: Quadrant;
  waiting: Quadrant | null;
  loafers: number;
  rng: Rng;
}

export class OwlPost {
  private readonly heap: Corner;
  private readonly bag: Piece;
  private readonly bagYaw: number;
  private readonly loafers: Loafer[];
  private readonly door: Corner | null = null;
  private readonly addressee: Addressee | null = null;
  private readonly bringer: Courier | null = null;
  private readonly errand: Courier | null = null;
  private readonly scolding: Piece[] = [];
  private readonly sealed: Piece | null = null;
  private readonly letter: Piece | null = null;
  private readonly scraps: Piece[] = [];
  /** Where the owls let go: a player may arrive while a letter is in the air. */
  private readonly let = [newAxis(), newAxis()] as const;
  private readonly spot = newAxis();

  constructor(
    private readonly puppets: Puppets,
    { roads, sorting, waiting, loafers, rng }: PostOptions
  ) {
    this.heap = cornerAt(sorting, 6);
    const { angle } = this.heap;
    this.bag = puppets.piece(MAILBAG, 0xffffff);
    this.bagYaw = angle + Math.PI + 0.5;
    const circuit = rng() < 0.5 ? 1 : -1;
    const seed = rng() * 90;
    this.loafers = Array.from({ length: loafers }, (_, i) => {
      const turn = angle + Math.PI + circuit * (0.95 + i * 0.92);
      const out = 0.78 + 0.16 * (i % 2);
      const [x, z] = [this.heap.x + Math.sin(turn) * out, this.heap.z + Math.cos(turn) * out];
      const quirk = hash(seed + i) * 9;
      return {
        owl: new Owl(puppets, FOLK[i % FOLK.length], quirk, SIZES[i % SIZES.length], true),
        x,
        z,
        yaw: Math.atan2(-x, -z) + (hash(seed - i - 1) - 0.5) * 1.1,
        quirk,
      };
    });
    if (!waiting || roads.length === 0) return;
    this.door = cornerAt(waiting, 6.5);
    const { door, heap } = this;
    const turned = rng() < 0.5 ? 1 : -1;
    this.addressee = new Addressee(puppets, door.x, door.z, door.angle + Math.PI + turned * 0.95, ROAD_Y);
    this.bringer = new Courier(puppets, 'eagle', arrival(roads, rng, door), rng() * 9, false);
    const second = errand(roads, this.heap, door, circuit);
    if (second) this.errand = new Courier(puppets, 'snowy', second, rng() * 9, true);
    this.scolding = [UPPER_JAW, LOWER_JAW].map((jaw) => puppets.piece(jaw, 0xffffff));
    this.sealed = puppets.piece(LETTER, 0xf0303a);
    this.letter = puppets.piece(LETTER, 0xffffff);
    this.scraps = Array.from({ length: SCRAPS }, (_, i) => puppets.piece('box', i % 4 === 3 ? 0xf7ecd0 : 0xe0202a));
    for (const [i, courier] of [this.bringer, this.errand].entries()) {
      if (!courier) continue;
      const { drop } = courier.round;
      courier.pose(drop - 0.01, drop, heap, true);
      copy(this.let[i], courier.grip);
      this.let[i][1] -= 0.03;
    }
  }

  tick(minute: number, t: number) {
    const { puppets, heap, door, addressee } = this;
    puppets.frame(heap.x, ROAD_Y, heap.z, this.bagYaw);
    puppets.put(this.bag, 0, 0, 0);
    this.loaf(minute, t);
    if (!door || !addressee) return;
    addressee.pose(minute, t);
    const awake = wrapped(minute + 6, MINUTE) - 6;
    this.bringer?.pose(minute, t, heap, awake < POST.drop);
    this.scold(minute, t, addressee);
    this.errand?.pose(minute, t, heap, minute > POST.second - 5 && minute < POST.second);
    this.deliver(minute, t, addressee);
  }

  private loaf(minute: number, t: number) {
    const { door } = this;
    const stare = door ? spell(minute, POST.shouts - 0.1, POST.shouts + 0.3, POST.bursts + 1, POST.bursts + 1.4) : 0;
    const gust = this.errand ? this.errand.round.drop - 7.2 : 0;
    for (let i = 0; i < this.loafers.length; i++) {
      const { owl, x, z, yaw, quirk } = this.loafers[i];
      const life = wrapped(t + quirk * 5, 9 + quirk);
      const scare = this.errand ? spell(minute, gust + i * 0.06, gust + 0.3, gust + 0.5, gust + 0.95) : 0;
      const hop = Math.max(spell(life, 0, 0.2, 0.22, 0.45), spell(life, 5, 5.2, 5.22, 5.45), scare * 1.6);
      const aside = 0.16 * spell(life, 0.1, 0.4, 5, 5.35);
      air.x = x + Math.sin(yaw + 1.3) * aside;
      air.z = z + Math.cos(yaw + 1.3) * aside;
      air.y = ROAD_Y + 0.17 * hop;
      air.yaw = yaw + 0.35 * Math.sin(t * 0.17 + quirk);
      air.speed = 0;
      air.rise = 0;
      air.bank = 0;
      air.perch = 1;
      air.flare = 0;
      const idle = glance(t, quirk, 2.3);
      manner.look = door ? mix(idle, towards(x, z, air.yaw, door.x, door.z), stare) : idle;
      manner.nod = 0.1 + 0.8 * (1 - stare) * spell(life, 6.4, 6.7, 7.4, 7.7);
      manner.tilt = cocked(t, quirk) * (1 - stare);
      manner.beat = 4.2;
      manner.clutch = 0;
      manner.shrug = Math.max(hop > 0.05 ? Math.min(1, hop * 1.4) : 0, 0.8 * spell(life, 7.9, 8.1, 8.5, 8.8));
      owl.pose(air, t, manner);
    }
  }

  private flutter(out: Axis, from: Axis, to: Axis, k: number, seed: number) {
    const loose = Math.sin(Math.PI * k);
    const swing = Math.sin(k * 11 + seed);
    out[0] = mix(from[0], to[0], smooth(0, 1, k)) + 0.26 * loose * swing;
    out[1] = mix(from[1], to[1], k) + 0.05 * loose * Math.cos(k * 22);
    out[2] = mix(from[2], to[2], smooth(0, 1, k)) + 0.2 * loose * Math.cos(k * 9 + seed);
    return swing * loose;
  }

  private scold(minute: number, t: number, who: Addressee) {
    const { puppets, scolding, spot, bringer, sealed } = this;
    if (!bringer || !sealed) return;
    const u = wrapped(minute + 6, MINUTE) - 6;
    const opened = u >= POST.shouts - 0.25 && u < POST.bursts;
    if (!opened) for (const half of scolding) puppets.hide(half);
    if (opened || u < bringer.round.flight.start + 0.3 || u >= POST.bursts) puppets.hide(sealed);
    if (u > bringer.round.flight.start + 0.3 && u < POST.bursts) {
      const leap = smooth(POST.shouts - 0.5, POST.shouts, u);
      const shout = voice(u);
      let tumble = 0;
      let size = ENVELOPE;
      let turn = 0;
      let pitch = 0;
      if (u < POST.drop) {
        copy(spot, bringer.grip);
        spot[1] -= 0.03;
        turn = who.yaw + 1.2;
        pitch = 0.12 * Math.sin(t * 6);
      } else if (u < POST.caught) {
        tumble = this.flutter(spot, this.let[0], who.palms, (u - POST.drop) / (POST.caught - POST.drop), 0.4);
        turn = who.yaw + 1.2 + tumble * 2;
        pitch = tumble * 0.7;
      } else {
        const nerves = smooth(POST.caught + 0.4, POST.shouts - 0.5, u);
        const buzz = 0.016 * nerves + 0.02 * shout;
        for (let i = 0; i < 3; i++) spot[i] = mix(who.palms[i], who.nose[i], leap);
        spot[0] += buzz * Math.sin(t * 61);
        spot[1] += buzz * Math.sin(t * 47 + 1) + 0.22 * Math.sin(Math.PI * leap);
        spot[2] += buzz * Math.sin(t * 53 + 2);
        turn = who.yaw + Math.PI * leap;
        const aside = Math.atan2(-spot[0], -spot[2]) - turn;
        turn += 0.36 * leap * Math.atan2(Math.sin(aside), Math.cos(aside));
        pitch = mix(0, 0.12 - 0.3 * shout, leap);
        size = mix(ENVELOPE, ENVELOPE * (1.65 + 0.35 * shout), leap);
      }
      puppets.frame(spot[0], spot[1], spot[2], turn, size);
      if (opened) {
        const gape = leap * (0.12 + 0.62 * shout);
        puppets.fix(scolding[0], HINGE, aim(way, pitch - gape, 0));
        puppets.fix(scolding[1], HINGE, aim(way, pitch + gape * 0.75, 0));
      } else puppets.fix(sealed, MIDDLE, aim(way, pitch, 0, tumble * 0.5));
    }
    this.shred(u, t, who);
  }

  private shred(u: number, t: number, { nose }: Addressee) {
    const { puppets, scraps } = this;
    const k = u - POST.bursts;
    if (k < 0 || k > 3) {
      for (const scrap of scraps) puppets.hide(scrap);
      return;
    }
    puppets.frame(nose[0], 0, nose[2], 0);
    for (let i = 0; i < scraps.length; i++) {
      const angle = i * 2.4;
      const out = (0.35 + 0.5 * hash(i)) * (1 - Math.exp(-3.2 * k));
      const y = Math.max(
        ROAD_Y + 0.01,
        nose[1] + (0.5 + 0.5 * hash(i + 9)) * Math.sin(Math.min(1.9, k * 3.4)) * 0.5 - 0.62 * k * k * 0.75
      );
      const loose = y > ROAD_Y + 0.02 ? 1 : 0;
      const size = 0.075 * smooth(3, 2.4, k);
      SCRAP[0] = size;
      SCRAP[2] = size * 0.8;
      puppets.put(
        scraps[i],
        Math.sin(angle) * out,
        y,
        Math.cos(angle) * out,
        SCRAP,
        loose * (t * 5 + i),
        i,
        loose * t * 3
      );
    }
  }

  private deliver(minute: number, t: number, who: Addressee) {
    const { puppets, letter, errand, spot } = this;
    if (!letter) return;
    const picked = POST.second - 4.4;
    if (!errand || minute < picked || minute > POST.away) {
      puppets.hide(letter);
      return;
    }
    let [turn, pitch, roll, size] = [who.yaw + 0.8, 0, 0, ENVELOPE];
    if (minute < POST.second) {
      copy(spot, errand.grip);
      spot[1] = Math.max(ROAD_Y + 0.05, spot[1] - 0.02);
      size *= smooth(picked, picked + 0.3, minute);
      pitch = 0.12 * Math.sin(t * 6);
    } else if (minute < POST.lands) {
      const swing = this.flutter(
        spot,
        this.let[1],
        who.crown,
        (minute - POST.second) / (POST.lands - POST.second),
        1.1
      );
      turn += swing * 2;
      roll = swing * 0.8;
    } else {
      const taken = smooth(POST.found, POST.found + 0.9, minute);
      const tucked = smooth(POST.away - 1, POST.away, minute);
      for (let i = 0; i < 3; i++) spot[i] = mix(who.crown[i], who.palms[i], taken);
      const wobble = (1 - taken) * smooth(POST.lands + 0.5, POST.lands, minute);
      roll = 0.22 * (1 - taken) + 0.3 * wobble * Math.sin(minute * 26);
      turn = mix(turn, who.yaw, taken);
      pitch = -0.75 * taken * (1 - tucked);
      size *= 1 - 0.92 * tucked;
    }
    puppets.frame(spot[0], spot[1], spot[2], turn, size);
    puppets.fix(letter, MIDDLE, aim(way, pitch, 0, roll));
  }
}

const HINGE: Vec = [0, 0, -0.33];
const MIDDLE: Vec = [0, 0, 0];
const SCRAP: [number, number, number] = [0.07, 0.004, 0.05];

function copy(out: Axis, from: Axis) {
  out[0] = from[0];
  out[1] = from[1];
  out[2] = from[2];
}

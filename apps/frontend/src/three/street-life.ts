import * as THREE from 'three';
import type { District } from './districts';
import type { BREEDS } from './figure-beasts';
import { bearing, carried, type Vec } from './figure-maths';
import { isTimeFor } from './foliage-season';
import { atOnce, type Steps } from './in-turns';
import { Manners } from './manners';
import type { QualityTier } from './post-processing';
import { makeRng, pickFloat, pickFrom, pickInt } from './rng';
import { Animal } from './street-animals';
import { Beginner, HUG } from './street-beginner';
import { BroomRider } from './street-broom';
import { createDresser, type Dresser, type ThemedScene, WARDROBES, type Wardrobe } from './street-cast';
import { Cyclist } from './street-cyclist';
import { finery } from './street-finery';
import { Flamingos } from './street-flamingos';
import { Flock } from './street-flock';
import { GAGGLE, Gaggle } from './street-gaggle';
import { GEESE, GooseParade } from './street-geese';
import { GiftBalloon } from './street-hamper';
import { Mannequin, type Outfit } from './street-mannequin';
import { MINUTE, OwlPost } from './street-owl-post';
import { type Carriage, Person } from './street-person';
import { Pipers } from './street-pipers';
import { armSideQuadrant, type Quadrant, quadrantSign } from './street-plan';
import { Procession } from './street-procession';
import { type Piece, Puppets } from './street-puppets';
import { type Circuit, RollerCrew, rink } from './street-roller-crew';
import { PAW_SKATE, skate, skates } from './street-skates';
import { OVERALLS, Sweeper } from './street-sweeper';
import { Traffic } from './street-traffic';
import { USHERS, Ushers } from './street-ushers';
import { Patrol, Poser, WindyWig } from './street-vanity';
import {
  type Act,
  armSpot,
  footing,
  loiter,
  type Moment,
  newMoment,
  type Outing,
  openCorners,
  ride,
  SIGNAL,
  type StreetPlan,
  type StrollOptions,
  stroll,
} from './street-walks';

const THEMED: readonly string[] = ['harry-potter', 'barbie', 'hunger-games', 'toronto'] satisfies ThemedScene[];
export const isThemedScene = (scene: string): scene is ThemedScene => THEMED.includes(scene);

export interface StreetLifeOptions {
  nodeId: number;
  scene: District | ThemedScene;
  plan: StreetPlan;
  quality: QualityTier;
  parked: number;
}

interface StreetLife {
  group: THREE.Group;
  tick: (t: number) => void;
  dispose: () => void;
}

type Actor = (t: number) => void;
type Rng = () => number;

interface Place {
  beside?: number;
  ahead?: number;
}

const TABLEAU = 8;
const HAND: Vec = [0.2, 0.93, 0.27];
const PINK = 0xf08bb4;
/** Must stay clear of the lamps and furniture that `kerbside` in district-street.ts places. */
const BARE_KERB = 10.5;
/** Where `kerbside` in district-street.ts stands the Belisha beacons. */
const BEACON = { across: 5.45, along: 7.3 } as const;

class Casting {
  readonly actors: Actor[] = [];
  readonly bicycles: Outing[] = [];
  private readonly company: Outing[] = [];
  private readonly taken: Quadrant[] = [];
  private readonly manners = new Map<Outing, Manners>();
  private readonly moment = newMoment();
  private readonly dresser: Dresser;

  constructor(
    readonly puppets: Puppets,
    readonly plan: StreetPlan,
    readonly rng: Rng,
    readonly wardrobe: Wardrobe,
    private readonly style: (outfit: Outfit) => Outfit = (outfit) => outfit
  ) {
    this.dresser = createDresser(rng, wardrobe);
  }

  private follow(
    outing: Outing,
    play: (m: Moment, t: number, ground: number) => void,
    { beside = 0, ahead = 0 }: Place = {}
  ) {
    const manners = this.mannersOf(outing);
    manners.include(beside, ahead);
    this.actors.push((t) => {
      const m = outing.at(t, this.moment);
      manners.mind(m, t);
      play(m, t, footing(this.plan, m.x, m.z));
    });
  }

  private mannersOf(outing: Outing, by?: 'bicycle' | 'skates'): Manners {
    const manners = this.manners.get(outing) ?? new Manners(this.puppets.throng, by);
    this.manners.set(outing, manners);
    return manners;
  }

  person(outing: Outing, change: Partial<Outfit> = {}, carriage: Carriage = 'plain', beside = 0) {
    this.play(outing, this.style(this.dresser.dress(change)), carriage, beside);
  }

  private play(outing: Outing, outfit: Outfit, carriage: Carriage = 'plain', beside = 0) {
    const person = new Person(this.puppets, outfit, carriage, this.rng() * 6);
    this.follow(outing, (m, t, ground) => person.pose(m, t, ground, beside), { beside });
  }

  walk(options: Partial<StrollOptions> = {}): Outing | null {
    let best: Outing | null = null;
    let fewest = Infinity;
    for (let i = 0; i < 8 && fewest > 0; i++) {
      const crossings = this.rng() < 0.55 ? 1 : pickInt(this.rng, 0, 3);
      const outing = stroll(this.plan, this.rng, { speed: pickFloat(this.rng, 1.05, 1.5), crossings, ...options });
      if (!outing) continue;
      const bumps = this.company.reduce((sum, other) => sum + outing.bumps(other), 0);
      if (bumps >= fewest) continue;
      fewest = bumps;
      best = outing;
    }
    if (best) this.company.push(best);
    return best;
  }

  private standing(x: number, z: number, yaw: number, act: Act) {
    const outing = loiter(x, z, yaw, act);
    this.company.push(outing);
    return outing;
  }

  walker() {
    const outing = this.walk();
    if (outing) this.person(outing);
  }

  couple() {
    const outing = this.walk({ speed: 1.05 });
    if (!outing) return;
    const { umbrellas, accents, coats } = this.wardrobe;
    const shared = this.rng() < umbrellas ? pickFrom(this.rng, [...accents, ...coats]) : undefined;
    const bare = { bag: undefined, phone: false };
    this.person(outing, { ...bare, umbrella: undefined, hat: undefined }, 'linkLeft', -0.23);
    this.person(outing, { ...bare, umbrella: shared, scale: 0.94 }, 'linkRight', 0.23);
  }

  family() {
    const outing = this.walk({ speed: 1.05 });
    if (!outing) return;
    const colour = pickFrom(this.rng, [0xc8404c, 0xd9a02e, 0x3a86c0]);
    const pushing = this.rng() < 0.4 ? { bag: undefined } : null;
    this.person(outing, { ...pushing, umbrella: undefined, phone: false }, pushing ? 'push' : 'plain', 0.24);
    this.play(outing, this.style(this.dresser.child({ balloon: colour })), 'plain', pushing ? -0.42 : -0.27);
  }

  dogWalker(breed: keyof typeof BREEDS) {
    const outing = this.walk({ speed: 1.2 });
    if (!outing) return;
    this.person(outing, { bag: undefined, phone: false }, 'lead');
    const collar = pickFrom(this.rng, this.wardrobe.accents);
    const dog = new Animal(this.puppets, breed, this.rng() * 6, { collar, led: true });
    const place = { beside: 0.2, ahead: 1.05 };
    this.follow(outing, (m, t, ground) => dog.pose(m, t, ground, { ...place, hand: HAND }), place);
  }

  lateForTheBus() {
    const dir = this.plan.roads.find((road) => this.plan.stops[road] === 'bus');
    if (!dir || this.plan.stations.has(armSideQuadrant(dir, 1))) return;
    const pause = { along: 10.6, seconds: 9, yaw: -Math.PI / 2, act: 'puffed', after: 1.25 } as const;
    const outing =
      this.walk({ speed: 3.2, crossings: 0, towards: { dir, side: 1 }, pause }) ??
      this.walk({ speed: 3.2, crossings: 1, towards: { dir, side: 1 }, pause });
    if (outing)
      this.person(outing, { bag: { kind: 'case', colour: 0x6b4428 }, umbrella: undefined, phone: false }, 'hail');
  }

  queue() {
    for (const dir of this.plan.roads) {
      if (this.plan.stops[dir] !== 'bus') continue;
      for (const [i, along] of [11.6, 12.4].entries()) {
        const [x, z] = armSpot(dir, 5.75 + i * 0.12, along);
        const [rx, rz] = armSpot(dir, 0, along - 3);
        this.person(this.standing(x, z, Math.atan2(rx - x, rz - z), 'queue'), { phone: i === 1, umbrella: undefined });
      }
      return;
    }
  }

  gossips() {
    const corners = this.plan.sideStreets ? openCorners(this.plan) : [];
    if (corners.length === 0) return;
    const quiet = corners.filter((corner) => !this.taken.includes(corner));
    const { sx, sz } = quadrantSign(pickFrom(this.rng, quiet.length > 0 ? quiet : corners));
    for (const side of [-1, 1]) {
      const [x, z] = [sx * (7.85 + side * 0.36), sz * (7.85 - side * 0.36)];
      const yaw = Math.atan2(-side * sx, side * sz) - side * sx * sz * 0.35;
      this.person(this.standing(x, z, yaw, 'chat'), { umbrella: undefined, phone: false, balloon: undefined });
    }
  }

  cyclist(load?: 'books' | 'dinner') {
    const outing = ride(this.plan, this.rng, load === 'books' ? 3.9 : pickFloat(this.rng, 4.6, 5.6));
    if (!outing) return;
    const books =
      load === 'books'
        ? [
            0xb23a4a, 0x2f7f86, 0xe2b63e, 0x3f5fa8, 0xefe4d2, 0x6a3f7a, 0x4f7a4a, 0xd9643a, 0x274b7a, 0xf2c14e,
            0x8a3f4a, 0x5fb0a5,
          ]
        : [];
    const parcel = load === 'dinner' ? 0x1f8f86 : undefined;
    const outfit = this.dresser.dress({
      umbrella: undefined,
      cut: 'jacket',
      cowl: undefined,
      ...(parcel !== undefined && { rucksack: undefined }),
    });
    const cyclist = new Cyclist(this.puppets, outfit, pickFrom(this.rng, this.wardrobe.accents), { books, parcel });
    this.bicycles.push(outing);
    this.mannersOf(outing, 'bicycle');
    this.follow(outing, (m, t, ground) => cyclist.pose(m, t, ground), { ahead: 0.5 });
  }

  sweeper(own: Rng) {
    if (own() < 0.5) return;
    const kerbs = this.plan.roads.flatMap((dir) =>
      ([1, -1] as const)
        .filter((side) => !this.plan.stations.has(armSideQuadrant(dir, side)) && !(side === 1 && this.plan.stops[dir]))
        .map((side) => ({ dir, side }))
    );
    while (kerbs.length > 0) {
      const [{ dir, side }] = kerbs.splice(pickInt(own, 0, kerbs.length), 1);
      const [x, z] = armSpot(dir, side * 5.34, BARE_KERB);
      const [rx, rz] = armSpot(dir, side * 4.12, BARE_KERB - 0.9);
      const yaw = Math.atan2(rx - x, rz - z);
      const place = loiter(x, z, yaw, 'wait');
      if (this.company.some((other) => other.bumps(place) > 0)) continue;
      const dresser = createDresser(own, this.wardrobe);
      const sweeper = new Sweeper(this.puppets, dresser.dress(OVERALLS, false), own() * 20, side);
      const ground = footing(this.plan, x, z);
      this.actors.push((t) => sweeper.pose(x, z, yaw, t, ground));
      return;
    }
  }

  hatChase() {
    const outing = this.walk({ speed: 2.5, crossings: 0 });
    if (!outing) return;
    this.person(
      outing,
      {
        coat: 0x23262f,
        legs: 0x2a2d38,
        cut: 'coat',
        hairstyle: 'crop',
        hat: undefined,
        cowl: undefined,
        umbrella: undefined,
        bag: undefined,
        phone: false,
        scarf: 0xc8372f,
      },
      'reach'
    );
    const hat = this.puppets.piece('bowler', 0x1c1d24);
    const spot = newMoment();
    this.actors.push((t) => {
      const lead = 0.62 + 0.3 * Math.sin(t * 0.9);
      const m = outing.at(t, spot, lead);
      this.mannersOf(outing).shift(m);
      if (outing.at(t, this.moment).size === 0 || m.size === 0) {
        this.puppets.hide(hat);
        return;
      }
      const hop = Math.abs(Math.sin(t * 3.4));
      this.puppets.frame(m.x + 0.12 * Math.sin(t * 2.3), footing(this.plan, m.x, m.z), m.z, m.yaw);
      const way = bearing(t * 6.5, t * 0.7, 0.4 * Math.sin(t * 2.1));
      this.puppets.fix(hat, carried(way, [0, 0.12 + 0.55 * hop, 0], 0, -0.18, 0), way);
    });
  }

  corgis() {
    const outing = this.walk({ speed: 0.95, crossings: 1 });
    if (!outing) return;
    const lady: Partial<Outfit> = {
      scale: 0.95,
      cut: 'coat',
      weave: 'plain',
      coat: PINK,
      trim: PINK,
      legs: 0xead2c2,
      gloves: 0xf6f1e8,
      hat: { kind: 'brim', colour: PINK },
      hair: 0xf1ede6,
      hairstyle: 'bob',
      cowl: undefined,
      scarf: undefined,
      bag: undefined,
      rucksack: undefined,
      umbrella: undefined,
      phone: false,
    };
    this.play(outing, this.dresser.dress(lady, true), 'lead');
    for (const [i, [beside, ahead]] of (
      [
        [-0.34, 1.15],
        [0.1, 1.5],
        [0.5, 1.1],
      ] as const
    ).entries()) {
      const corgi = new Animal(this.puppets, 'corgi', i * 2.1, { collar: 0x2458a0, crowned: i === 1, led: true });
      const place = { beside, ahead };
      this.follow(outing, (m, t, ground) => corgi.pose(m, t, ground, { ...place, hand: HAND }), place);
    }
  }

  skater() {
    const outing = this.walk({ speed: 2.3, crossings: 0 });
    if (!outing) return;
    const { puppets } = this;
    this.mannersOf(outing, 'skates');
    const dog = new Animal(puppets, 'bulldog', 1, { collar: 0xff4f5e });
    const deck = puppets.piece('box', 0xff8a3d);
    const wheels: Piece[] = [0, 1, 2, 3].map(() => puppets.piece('ball', 0xfff4d8));
    const parts = [deck, ...wheels];
    this.follow(outing, (m, t, ground) => {
      dog.pose(m, t, ground, { lift: 0.145, still: true });
      if (m.size === 0) {
        for (const part of parts) puppets.hide(part);
        return;
      }
      puppets.frame(m.x, ground, m.z, m.yaw);
      puppets.put(deck, 0, 0.13, 0, [0.24, 0.028, 0.82], 0, 0, 0.05 * Math.sin(t * 2.6));
      wheels.forEach((wheel, i) => {
        puppets.put(wheel, i % 2 ? 0.09 : -0.09, 0.06, i < 2 ? 0.27 : -0.27, 0.05);
      });
    });
  }

  prowler(breed: 'fox' | 'cat' | 'raccoon') {
    const outing = this.walk({ speed: breed === 'fox' ? 1.7 : 1.1, crossings: 1, greet: { seconds: 9, act: 'sit' } });
    if (!outing) return;
    const animal = new Animal(this.puppets, breed, 2);
    this.follow(outing, (m, t, ground) => animal.pose(m, t, ground));
  }

  owlPost(loafers: number, rng: Rng) {
    const { plan, puppets } = this;
    const corners = openCorners(plan);
    if (corners.length === 0) return;
    const sorting = pickFrom(rng, corners);
    const waiting = acrossFrom(sorting, corners);
    this.taken.push(sorting, ...(waiting ? [waiting] : []));
    const post = new OwlPost(puppets, {
      roads: plan.roads,
      sorting,
      waiting,
      loafers,
      rng,
    });
    this.actors.push((t) => post.tick(t % MINUTE, t));
  }

  broomRider(fine: boolean, rng: Rng) {
    if (this.plan.roads.length === 0) return;
    const rider = new BroomRider(this.puppets, this.plan.roads, rng, fine);
    this.actors.push((t) => rider.pose(t % MINUTE, t));
  }

  rollerCrew(fine: boolean, rng: Rng): Circuit | null {
    const circuit = rink(this.plan, rng);
    if (!circuit) return null;
    const crew = new RollerCrew(this.puppets, circuit, fine);
    const ground = (x: number, z: number) => footing(this.plan, x, z);
    this.actors.push((t) => crew.tick(t, ground));
    this.bicycles.push(circuit.outing);
    return circuit;
  }

  poodleOnSkates() {
    const outing = this.walk({ speed: 2.1, crossings: 1 });
    if (!outing) return;
    const { puppets, rng } = this;
    this.mannersOf(outing, 'skates').include(0.1, -1.15);
    const outfit = this.dresser.dress({
      cut: 'skater',
      coat: 0xffffff,
      trim: 0xff5fa8,
      legs: 0xffb8d9,
      shoes: 0xffffff,
      hat: { kind: 'brim', colour: 0xff5fa8 },
      cowl: undefined,
      scarf: undefined,
      umbrella: undefined,
      bag: undefined,
      rucksack: undefined,
      phone: false,
    });
    const lady = new Mannequin(puppets, outfit);
    const boots = skates(puppets);
    const poodle = new Animal(puppets, 'poodle', rng() * 6, { collar: 0x35c9c0, led: true });
    const paws = [0, 1, 2, 3].map(() => puppets.piece(PAW_SKATE, 0xffffff));
    this.follow(outing, (m, t, ground) => {
      poodle.pose(m, t, ground, { ahead: -1.15, beside: -0.1, lift: 0.07, still: true, hand: [-0.28, 0.98, -0.16] });
      if (m.size === 0) {
        lady.hide();
        for (const piece of [...boots, ...paws]) puppets.hide(piece);
        return;
      }
      for (let i = 0; i < 4; i++) puppets.put(paws[i], i % 2 ? 0.055 : -0.055, 0, i < 2 ? 0.17 : -0.2);
      lady.stand(m.x, ground, m.z, m.yaw, m.size);
      skate(lady, boots, { beat: m.gone / 2.9, going: Math.min(1, m.pace / 1.6), bank: 0, cheer: 0 });
    });
  }

  flamingos(count: number, show: Circuit | null, rng: Rng): Quadrant | null {
    const corners = show ? show.quiet : openCorners(this.plan);
    if (corners.length === 0) return null;
    const pond = pickFrom(rng, corners);
    this.taken.push(pond);
    const birds = new Flamingos(this.puppets, count, quadrantSign(pond), show?.outing ?? null);
    this.actors.push((t) => birds.tick(t));
    return pond;
  }

  beginner(beside: Quadrant | null, rng: Rng) {
    const { plan, puppets } = this;
    const poles = plan.roads.filter((dir) => {
      const corner = armSideQuadrant(dir, -1);
      return corner !== beside && !plan.stations.has(corner);
    });
    if (poles.length === 0) return;
    const dir = pickFrom(rng, poles);
    this.taken.push(armSideQuadrant(dir, -1));
    const [px, pz] = armSpot(dir, -BEACON.across, BEACON.along);
    const [hx, hz] = armSpot(dir, -BEACON.across - 0.8 * HUG, BEACON.along - 0.6 * HUG);
    const place = this.standing(hx, hz, Math.atan2(px - hx, pz - hz), 'wait');
    const { x, z, yaw } = place.at(0, newMoment());
    const novice = new Beginner(puppets, x, z, yaw, footing(plan, x, z));
    this.actors.push((t) => novice.tick(t));
  }

  private procession(rng: Rng, speed: number, tail: number): Procession | null {
    let best: Procession | null = null;
    let fewest = Infinity;
    let company: Outing[] = [];
    for (let i = 0; i < 10 && fewest > 0; i++) {
      const outing = stroll(this.plan, rng, { speed, crossings: 1 }) ?? stroll(this.plan, rng, { speed, crossings: 0 });
      if (!outing) continue;
      const line = new Procession(outing, speed, tail);
      const ghosts = [0, tail / 2, tail].map((behind) => line.ghost(behind));
      const bumps = ghosts.reduce(
        (sum, ghost) => sum + this.company.reduce((all, other) => all + ghost.bumps(other), 0),
        0
      );
      if (bumps >= fewest) continue;
      [fewest, best, company] = [bumps, line, ghosts];
    }
    this.company.push(...company);
    return best;
  }

  /** The corners are shuffled before anything depends on the tier, so both tiers fill the same ones. */
  showDay(fine: boolean, rng: Rng) {
    const { plan, puppets } = this;
    const corners = openCorners(plan);
    for (let i = corners.length - 1; i > 0; i--) {
      const j = pickInt(rng, 0, i + 1);
      [corners[i], corners[j]] = [corners[j], corners[i]];
    }
    const [gift, stage, chorus, gale] = corners;
    const angle = (corner: Quadrant) => Math.atan2(quadrantSign(corner).sx, quadrantSign(corner).sz);
    const seeds = [rng(), rng()];
    if (gift && plan.roads.length > 0) {
      const balloon = new GiftBalloon(puppets, plan.roads, quadrantSign(gift), makeRng(seeds[0] * 2 ** 32));
      this.actors.push((t) => balloon.tick(t));
    }
    if (stage) {
      const poser = new Poser(puppets, angle(stage), fine);
      this.actors.push((t) => poser.tick(t));
    }
    if (chorus) {
      const pipers = new Pipers(puppets, fine ? 6 : 3, quadrantSign(chorus));
      this.actors.push((t) => pipers.tick(t));
    }
    if (fine && gale) {
      const wig = new WindyWig(puppets, angle(gale));
      this.actors.push((t) => wig.tick(t));
    }
    if (fine) {
      const patrol = new Patrol(puppets, Math.floor(seeds[1] * 4));
      this.actors.push((t) => patrol.tick(t));
    }
    const ground = (x: number, z: number) => footing(plan, x, z);
    const [geese, ushers] = fine ? [5, 5] : [3, 3];
    const gaggle = this.procession(rng, GEESE.speed, 4 * GEESE.apart + GEESE.crew);
    if (gaggle) {
      const parade = new GooseParade(puppets, gaggle, geese, ground, fine);
      this.actors.push((t) => parade.tick(t));
    }
    const column = this.procession(rng, USHERS.speed, 4 * USHERS.apart);
    if (column) {
      const guard = new Ushers(puppets, column, ushers, ground);
      this.actors.push((t) => guard.tick(t));
    }
  }

  gaggle(count: number, rng: Rng) {
    const { plan, puppets } = this;
    const line = this.procession(rng, GAGGLE.speed, GAGGLE.lead + (count - 1) * GAGGLE.apart);
    if (!line) return;
    const geese = new Gaggle(puppets, line, count, (x, z) => footing(plan, x, z));
    this.actors.push((t) => geese.tick(t));
  }

  drift({ colours }: NonNullable<Wardrobe['drifting']>, count: number) {
    const leaves = Array.from({ length: count }, () => {
      const angle = this.rng() * Math.PI * 2;
      const reach = pickFloat(this.rng, 4.5, 24);
      return {
        piece: this.puppets.piece('leaf', pickFrom(this.rng, colours), 'thin'),
        x: Math.cos(angle) * reach,
        z: Math.sin(angle) * reach,
        fall: pickFloat(this.rng, 0.45, 0.85),
        from: pickFloat(this.rng, 5, 9),
        quirk: this.rng() * 20,
      };
    });
    this.actors.push((t) => {
      for (const { piece, x, z, fall, from, quirk } of leaves) {
        const life = ((t + quirk) * fall) % (from + 1.5);
        const y = Math.max(0.07, from - life);
        const loose = y > 0.07 ? 1 : 0;
        const size = 0.085 * Math.min(1, life * 2, Math.max(0, (from + 1.5 - life) * 1.2));
        this.puppets.frame(x + 0.6 * Math.sin(y * 1.1 + quirk), y, z + 0.5 * Math.cos(y * 0.9 + quirk), quirk);
        this.puppets.put(
          piece,
          0,
          0,
          0,
          size,
          loose * Math.sin(t * 2 + quirk) + 1.5,
          loose * t * 1.3,
          loose * Math.cos(t * 1.7 + quirk)
        );
      }
    });
  }
}

function acrossFrom(quadrant: Quadrant, corners: readonly Quadrant[]): Quadrant | null {
  const { sx, sz } = quadrantSign(quadrant);
  const others = corners.filter((other) => other !== quadrant);
  return others.find((other) => quadrantSign(other).sx === -sx && quadrantSign(other).sz === -sz) ?? others[0] ?? null;
}

const DOGS: Record<StreetLifeOptions['scene'], readonly (keyof typeof BREEDS)[]> = {
  city: ['terrier'],
  soho: ['terrier', 'bulldog'],
  kensington: ['labrador'],
  east: ['terrier', 'bulldog', 'labrador'],
  southbank: ['labrador', 'terrier'],
  north: ['labrador', 'terrier'],
  bloomsbury: ['terrier', 'corgi'],
  'harry-potter': ['terrier'],
  barbie: ['poodle'],
  'hunger-games': ['poodle', 'corgi'],
  toronto: ['labrador', 'terrier', 'bulldog'],
};

const SIGNATURES: Record<StreetLifeOptions['scene'], (cast: Casting) => void> = {
  city: (cast) => cast.hatChase(),
  soho: (cast) => cast.couple(),
  kensington: (cast) => cast.corgis(),
  east: (cast) => cast.family(),
  southbank: (cast) => cast.skater(),
  north: (cast) => cast.prowler('fox'),
  bloomsbury: (cast) => cast.cyclist('books'),
  'harry-potter': (cast) => cast.prowler('cat'),
  barbie: (cast) => cast.poodleOnSkates(),
  'hunger-games': (cast) => cast.couple(),
  toronto: (cast) => cast.prowler('raccoon'),
};

/** How many passers-by stay at home to make room for a world's own performers, on high and on low. */
const PERFORMERS: Partial<Record<StreetLifeOptions['scene'], readonly [number, number]>> = {
  'harry-potter': [3, 0],
  barbie: [6, 3],
  'hunger-games': [7, 2],
  toronto: [3, 1],
};

export const buildStreetLife = (options: StreetLifeOptions): StreetLife => atOnce(raiseStreetLife(options));

export function* raiseStreetLife({ nodeId, scene, plan, quality, parked }: StreetLifeOptions): Steps<StreetLife> {
  const group = new THREE.Group();
  group.name = 'street-life';
  const rng = makeRng(nodeId * 6151 + 47);
  const puppets = new Puppets();
  const wardrobe = WARDROBES[scene];
  const style = scene === 'hunger-games' ? finery(nodeId * 3571 + 29, quality === 'high') : undefined;
  const cast = new Casting(puppets, plan, rng, wardrobe, style);
  const busy = quality === 'high';
  const themed = isThemedScene(scene);

  const walkers = busy ? 12 - 2 * Math.max(0, parked - 7) : 4;
  const [fewer, fewerOnLow] = PERFORMERS[scene] ?? [0, 0];

  if (themed) {
    const own = makeRng(nodeId * 4111 + 13);
    if (scene === 'harry-potter') {
      cast.owlPost(busy ? 5 : 3, own);
      cast.broomRider(busy, own);
    } else if (scene === 'barbie') {
      const show = cast.rollerCrew(busy, own);
      cast.beginner(cast.flamingos(busy ? 3 : 2, show, own), own);
    } else if (scene === 'hunger-games') cast.showDay(busy, own);
    else cast.gaggle(busy ? 4 : 2, own);
    yield;
  }
  if (busy) {
    cast.queue();
    cast.gossips();
  }
  SIGNATURES[scene](cast);
  cast.lateForTheBus();
  cast.couple();
  cast.dogWalker(pickFrom(rng, DOGS[scene]));
  if (!themed || scene === 'toronto') cast.cyclist();
  if (busy) {
    cast.family();
    if (!themed || scene === 'toronto') cast.cyclist('dinner');
  }
  for (let i = 0; i < walkers - (busy ? fewer : fewerOnLow); i++) cast.walker();
  if (wardrobe.drifting && isTimeFor('autumn')) cast.drift(wardrobe.drifting, busy ? 46 : 16);
  if (busy && !themed) cast.sweeper(makeRng(nodeId * 2731 + 9));
  yield;

  const { actors, bicycles } = cast;
  const corners = openCorners(plan);
  if (corners.length > 0 && !themed) {
    const flock = new Flock(puppets, rng, busy ? 9 : 5, quadrantSign(pickFrom(rng, corners)), bicycles);
    actors.push((t) => flock.tick(t));
  }
  const traffic = plan.sideStreets ? new Traffic(rng, plan.roads, bicycles, { fine: quality === 'high', scene }) : null;
  if (traffic) group.add(traffic.group);
  yield;
  yield* puppets.raiseInTurns(group, busy ? 'near' : 'far', { mixed: true });

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let posed = false;
  const tick = (time: number) => {
    if (still && posed) return;
    posed = true;
    const t = still ? TABLEAU + SIGNAL : time;
    for (const act of actors) act(t);
    traffic?.tick(t);
    puppets.commit();
  };
  tick(0);
  posed = still;

  return {
    group,
    tick,
    dispose: () => {
      puppets.dispose();
      traffic?.dispose();
    },
  };
}

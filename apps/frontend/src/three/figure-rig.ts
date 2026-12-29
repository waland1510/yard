import {
  CHEST,
  FINGERS,
  FOOT,
  FORE,
  LENGTHS,
  PELVIS,
  RESTS,
  RIGHT,
  SHIN,
  SHOULDER_X,
  THIGH,
  UPPER,
} from './figure-bones';
import { type Bearing, bearing, bend, carried, hanging, stretched, turned, type Vec, within } from './figure-maths';
import { smooth } from './figure-sculpt';
import type { Body, Figures } from './street-figures';

export interface Physique {
  girth: number;
  shoulders: number;
  hips: number;
  legs: number;
  head: number;
}

const HIP: Vec = [0.09, -0.01, 0];
const SHOULDER: Vec = [SHOULDER_X, 0.29, -0.005];
const SHRUG = 0.035;
const STRETCH = 0.03;
const NECK: Vec = [0, 0.48, -0.004];

/** Call `trunk` first: arms, legs and neck hang from where it puts hips and chest. */
export class Rig {
  private hips: Vec = [0, 0.92, 0];
  private pelvis: Bearing = bearing(0, 0);
  private waist: Vec = [0, 1.08, 0];
  private chest: Bearing = bearing(0, 0);
  private readonly raised = [0, 0];
  /** `way` points to the left hand's back (the right hand's palm), its wrist and its thumb. */
  readonly hands: { at: Vec; way: Bearing }[] = [0, 1].map(() => ({ at: [0, 0, 0], way: bearing(0, 0) }));

  constructor(
    private readonly figures: Figures,
    private readonly body: Body,
    readonly physique: Physique
  ) {}

  get hipHeight() {
    return LENGTHS.ankle + (LENGTHS.thigh + LENGTHS.shin) * this.physique.legs + 0.01;
  }

  trunk(at: Vec, pelvis: Bearing, chest: Bearing) {
    const { hips, girth, shoulders } = this.physique;
    this.hips = at;
    this.pelvis = pelvis;
    this.chest = chest;
    this.raised.fill(0);
    this.waist = carried(pelvis, at, 0, RESTS[CHEST][1] - RESTS[PELVIS][1], 0);
    this.figures.bone(this.body, PELVIS, at, stretched(pelvis, hips * girth, 1, girth));
    this.figures.bone(this.body, CHEST, this.waist, stretched(chest, shoulders * girth, 1, girth));
  }

  onChest(x: number, y: number, z: number): Vec {
    return carried(this.chest, this.waist, x, y - RESTS[CHEST][1], z);
  }

  get back(): { at: Vec; way: Bearing } {
    const { shoulders, girth } = this.physique;
    return { at: this.onChest(0, 0, 0), way: stretched(this.chest, shoulders * girth, 1, girth) };
  }

  get neck(): Vec {
    return carried(this.chest, this.waist, ...NECK);
  }

  shoulder(i: number): Vec {
    const { shoulders, girth } = this.physique;
    const lift = this.raised[i] * SHRUG;
    const out = (i ? -1 : 1) * (SHOULDER[0] * shoulders * girth - lift * 0.4);
    return carried(this.chest, this.waist, out, SHOULDER[1] + lift, SHOULDER[2]);
  }

  leg(i: number, ankle: Vec, toe: number, out: number, pole?: Vec) {
    const { hips, legs, girth } = this.physique;
    const side = i ? -1 : 1;
    const bone = i ? RIGHT : 0;
    const [upper, lower] = [LENGTHS.thigh * legs, LENGTHS.shin * legs];
    const hip = carried(this.pelvis, this.hips, side * HIP[0] * hips, HIP[1], HIP[2]);
    const foot = within(hip, ankle, upper + lower - 2e-3);
    const knee = bend(hip, foot, upper, lower, pole ?? [side * 0.12, 0, 1]);
    const hint = this.pelvis[0];
    this.figures.bone(this.body, THIGH + bone, hip, stretched(hanging(hip, knee, hint), girth, legs, girth));
    this.figures.bone(this.body, SHIN + bone, knee, stretched(hanging(knee, foot, hint), girth, legs, girth));
    this.figures.bone(this.body, FOOT + bone, foot, bearing(toe, side * out));
  }

  /** Returns the middle of the palm, not the wrist; positive `twist` turns the thumb outwards. */
  arm(i: number, wrist: Vec, curl = 0.35, pole: Vec = [i ? -0.5 : 0.5, -0.55, -0.75], twist = 0): Vec {
    const { girth } = this.physique;
    const side = i ? -1 : 1;
    const bone = i ? RIGHT : 0;
    this.raised[i] = 0;
    const low = this.shoulder(i);
    const [, up] = this.chest;
    const climb = (wrist[0] - low[0]) * up[0] + (wrist[1] - low[1]) * up[1] + (wrist[2] - low[2]) * up[2];
    this.raised[i] = smooth(0.05, 0.5, climb);
    const from = this.shoulder(i);
    const whole = LENGTHS.upper + LENGTHS.fore - 2e-3;
    const to = within(from, wrist, whole + STRETCH);
    const far = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const upper = LENGTHS.upper + Math.max(0, far - whole);
    const elbow = bend(from, to, upper, LENGTHS.fore, pole);
    const thick = 0.35 + 0.65 * girth;
    const fore = turned(hanging(elbow, to, this.chest[0]), twist * side);
    this.figures.bone(
      this.body,
      UPPER + bone,
      from,
      stretched(hanging(from, elbow, this.chest[0]), thick, upper / LENGTHS.upper, thick)
    );
    this.figures.bone(this.body, FORE + bone, elbow, stretched(fore, thick, 1, thick));
    const [left, along, front] = fore;
    const [sin, cos] = [Math.sin(curl) * side, Math.cos(curl)];
    this.figures.bone(this.body, FINGERS + i, carried(fore, elbow, -side * 0.004, 0.79 - RESTS[FORE][1], 0.005), [
      [left[0] * cos - along[0] * sin, left[1] * cos - along[1] * sin, left[2] * cos - along[2] * sin],
      [left[0] * sin + along[0] * cos, left[1] * sin + along[1] * cos, left[2] * sin + along[2] * cos],
      front,
    ]);
    const at = carried(fore, elbow, -side * 0.02, 0.79 - RESTS[FORE][1], 0.01);
    this.hands[i] = { at, way: fore };
    return at;
  }
}

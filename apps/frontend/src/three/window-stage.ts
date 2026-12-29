import type * as THREE from 'three';
import type { Grain } from './figure-sculpt';
import { makeRng } from './rng';
import { type StillLook, type StillPose, stillFigure } from './still-figure';
import { RoomKit, type Spot } from './window-kit';
import type { Wall, WindowPlan } from './window-plan';

const WALLS = ['back', 'right', 'left'] as const satisfies readonly Wall[];
const HALF_TURN = Math.PI / 2;
const FINE_FOLK = 3.4;

export interface Person {
  look: StillLook;
  pose: StillPose;
  grain: Grain;
  place: THREE.Matrix4;
  /** Must be a whole number: `Look.life` holds the sway in its fraction. */
  phase: number;
  sway: number;
  rooted: number;
}

export class Stage {
  readonly kit = new RoomKit();
  readonly rng: () => number;
  readonly folk: Person[] = [];
  pivot?: Spot;

  constructor(readonly plan: WindowPlan) {
    this.rng = makeRng(plan.seed * 7 + 3);
  }

  between(low: number, high: number) {
    return low + this.rng() * (high - low);
  }

  pick<T>(from: readonly T[]): T {
    return from[Math.floor(this.rng() * from.length)];
  }

  onWall(wall: Wall, along: number, build: () => void) {
    const { across, depth, front } = this.plan;
    if (wall === 'back') this.kit.within([along, 0, -depth], 0, build);
    else if (wall === 'right') this.kit.within([across, 0, along - depth], -HALF_TURN, build);
    else this.kit.within([0, 0, -along - front], HALF_TURN, build);
  }

  eachWall(build: (long: number, wall: Wall) => void) {
    const { across, depth, front } = this.plan;
    for (const wall of WALLS) this.onWall(wall, 0, () => build(wall === 'back' ? across : depth - front, wall));
  }

  person(
    look: StillLook,
    pose: StillPose,
    at: Spot,
    yaw: number,
    {
      grain = 'near',
      sway = 0.012,
      rooted = 0.5,
      way = 1,
      phase = this.folk.length + 1 + (this.plan.seed % 3),
    }: Partial<Omit<Person, 'look' | 'pose' | 'place'>> & { way?: 1 | -1 } = {}
  ) {
    const place = this.kit.spot(at, yaw, way);
    const near = -place.elements[14] < FINE_FOLK;
    this.folk.push({ look, pose, grain: near ? grain : 'far', phase, sway, rooted, place });
  }
}

export function* peopleSteps(people: readonly Person[]): Generator<undefined, THREE.BufferGeometry> {
  const kit = new RoomKit();
  for (const { look, pose, grain, place, phase, sway, rooted } of people) {
    const { body, head } = stillFigure(look, pose, grain);
    const life = phase + Math.min(0.9, sway * 20);
    kit.placed(place, () => {
      kit.mesh(body, { ground: 'cloth', gloss: 0.06, life }, rooted);
      head.forEach((part, i) => {
        kit.mesh(
          part,
          i === 0 ? { ground: 'skin', gloss: 0.22, life } : { ground: 'cloth', gloss: 0.16, life },
          rooted
        );
        part.dispose();
      });
    });
    body.dispose();
    yield;
  }
  return kit.geometry();
}

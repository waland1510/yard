import * as THREE from 'three';
import type { Footing } from './footing';
import type { Company } from './throng';

export interface Place {
  x: number;
  z: number;
  yaw: number;
}

export interface Way {
  length: number;
  backwards?: boolean;
  at: (s: number) => Place;
}

const STEP = 0.4;
const HALF_WIDTH = 1.3;
const HEADROOM = 2.4;
const START = { least: 3, most: 20, enough: 12 };
const CHANGES = { from: -7, to: 3 };
const AXLE = 0.55;
const TURNS_IN = { from: -6, to: -0.8 };
const OTHERWISE = [0, 0.35, 3.6, 4.3];
const LOOKS = 0.3;

type Crowd = Pick<Company, 'blocks'>;

export interface Passing {
  passes: number;
  sits: { x: number; z: number };
}

const STRAIGHT_ON: Passing = { passes: 0, sits: { x: 0, z: 0 } };
const NOBODY: Crowd = { blocks: () => false };

function roundThem({ passes, sits }: Passing, crowd: Crowd, length: number, at: (s: number, out: number) => Place) {
  if (passes === 0) return 0;
  const met = (out: number) => {
    let count = 0;
    for (let s = 0; s <= length; s += LOOKS) {
      const { x, z, yaw } = at(s, out);
      const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
      if (crowd.blocks(x + cos * sits.x + sin * sits.z, z - sin * sits.x + cos * sits.z)) count++;
    }
    return count;
  };
  const tries = OTHERWISE.map((more) => passes + more).map((out) => ({ out, count: met(out) }));
  return tries.reduce((best, each) => (each.count < best.count ? each : best)).out;
}

export function wayTo(
  place: Place,
  tail: number,
  footing: Pick<Footing, 'floorAt' | 'crowding'>,
  passing = STRAIGHT_ON,
  crowd = NOBODY
): Way {
  const ahead = new THREE.Vector2(Math.sin(place.yaw), Math.cos(place.yaw));
  const aside = new THREE.Vector2(ahead.y, -ahead.x);
  const crossing = -(place.x * ahead.x + place.z * ahead.y);
  const middle = -(place.x * aside.x + place.z * aside.y);
  const spot = (along: number, across: number) =>
    [place.x + ahead.x * along + aside.x * across, place.z + ahead.y * along + aside.y * across] as const;

  function free(lane: number): number {
    for (let back = 0; back < START.most + tail; back += STEP) {
      for (let side = -HALF_WIDTH; side <= HALF_WIDTH + 0.01; side += HALF_WIDTH / 3) {
        const [x, z] = spot(crossing - back, lane + side);
        const taken = footing.floorAt(x, z, 0) === null || footing.crowding(x, z, 0, HEADROOM) > 0;
        if (taken || crowd.blocks(x, z)) return back - STEP - tail;
      }
    }
    return START.most;
  }

  const own = free(0);
  const lanes =
    own >= START.enough
      ? [{ lane: 0, room: own }]
      : [0, middle, middle * 2].map((lane) => ({ lane, room: free(lane) }));
  const { lane, room } = lanes.reduce((best, each) => (each.room > best.room + 0.01 ? each : best));
  const length = Math.max(START.least, Math.min(START.most, room)) - crossing;
  const { smoothstep } = THREE.MathUtils;
  const at = (s: number, out: number) => {
    const across = (along: number) =>
      lane * (1 - smoothstep(along, crossing + CHANGES.from, crossing + CHANGES.to)) +
      out * (1 - smoothstep(along, TURNS_IN.from, TURNS_IN.to));
    return swerved(place, s - length, across, tail * AXLE);
  };
  const out = roundThem(passing, crowd, length, at);
  return { length, at: (s) => at(s, out) };
}

function swerved({ x, z, yaw }: Place, along: number, across: (along: number) => number, axle = 0.5): Place {
  const [front, rear] = [across(along + axle), across(along - axle)];
  const [sin, cos, side] = [Math.sin(yaw), Math.cos(yaw), (front + rear) / 2];
  return {
    x: x + sin * along + cos * side,
    z: z + cos * along - sin * side,
    yaw: yaw + Math.atan2(front - rear, 2 * axle),
  };
}

export const wayOff = (place: Place, passing = STRAIGHT_ON, far = 0, crowd = NOBODY) => {
  const at = (s: number, out: number) =>
    swerved(place, s, (along) => out * THREE.MathUtils.smoothstep(along, 0.6, 5.6));
  const out = roundThem(passing, crowd, far, at);
  return (s: number) => at(s, out);
};

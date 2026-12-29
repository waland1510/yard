import * as THREE from 'three';
import type { Spot, TubeLight } from '../tube-light';
import { beat, FLYERS, flight } from './room-library-cocoon';
import { KEEPER_NECK } from './room-library-people';
import { COCOON, LADDER, TROLLEY } from './room-library-plan';
import { NECKS, NEEDLES } from './room-library-quiet';
import { FALLING, FOLDED } from './room-library-reading';
import { HEAD, inItsFrame } from './room-library-tortoise';

export const LOOSE = {
  cocoon: 0,
  moths: 1,
  wings: 4,
  ladder: 10,
  keeper: 11,
  neck: 12,
  tortoise: 13,
  trolleys: 14,
  halves: 16,
  readers: 18,
  needles: 21,
} as const;
export const LOOSE_PARTS = 22;

const { clamp, smoothstep, smootherstep } = THREE.MathUtils;
const HERE: Spot = [0, 0, 0];

interface Felt {
  speed: number;
  push: number;
  going: number;
  dt: number;
}

function motion() {
  let last: { seconds: number; metres: number } | null = null;
  const felt: Felt = { speed: 0, push: 0, going: 0, dt: 0 };
  return (seconds: number, metres: number) => {
    const dt = last ? Math.min(0.05, seconds - last.seconds) : 0;
    const gone = last ? metres - last.metres : 0;
    last = { seconds, metres };
    felt.dt = dt;
    if (dt <= 0) return felt;
    const isParkedAnew = Math.abs(gone) > 4;
    const pace = isParkedAnew ? felt.speed : gone / dt;
    const change = (pace - felt.speed) * Math.min(1, dt * 5);
    felt.speed += change;
    felt.push += (change / dt - felt.push) * Math.min(1, dt * 8);
    felt.going = Math.min(1, Math.abs(felt.speed) / 6);
    return felt;
  };
}

function roller(most: number, { ease, drag, seed }: { ease: number; drag: number; seed: number }) {
  const state = { at: 0, rate: 0 };
  return (seconds: number, { dt, push, going }: Felt) => {
    const sway = going * Math.sin(seconds * 0.83 + seed) * Math.sin(seconds * 0.31 + seed * 2);
    const pull = clamp(-push, -4, 4) * ease + sway * ease * 1.6;
    state.rate += (pull - state.rate * drag - state.at * 0.9) * dt;
    state.at += state.rate * dt;
    if (Math.abs(state.at) > most) {
      state.at = Math.sign(state.at) * most;
      state.rate *= -0.22;
    }
    return state;
  };
}

const back = new THREE.Matrix4();
const [tilt, spin] = [new THREE.Euler(), new THREE.Quaternion()];
function about(pose: THREE.Matrix4, [x, y, z]: Spot, [pitch, yaw, roll]: Spot, [dx, dy, dz] = HERE) {
  spin.setFromEuler(tilt.set(pitch, yaw, roll, 'YXZ'));
  return pose
    .makeRotationFromQuaternion(spin)
    .setPosition(x + dx, y + dy, z + dz)
    .multiply(back.makeTranslation(-x, -y, -z));
}

const LENGTH = COCOON.hook - 3.4;
const SWING = { rate: 1.75, damp: 0.34, most: 0.026 };

function cocoonAndMoths(poses: readonly THREE.Matrix4[], lights: readonly TubeLight[]) {
  const swing = { at: 0, rate: 0 };
  const [shift, spot] = [new THREE.Matrix4(), new THREE.Vector3()];
  const spans = lights.map(({ rowSpan }) => rowSpan.value[0].clone());
  const heights = lights.map(({ rowAt }) => rowAt.value[0].y);
  const hues = lights.map(({ rowHue }) => rowHue.value.slice(0, 3).map((hue) => hue.clone()));
  const rests = FLYERS.map((flyer) => flight(flyer, 0).invert());
  return (seconds: number, { dt, push, going }: Felt) => {
    const { rate, damp, most } = SWING;
    swing.rate += (-rate * rate * swing.at - 2 * damp * rate * swing.rate + (push / LENGTH) * 0.14) * dt;
    swing.at = clamp(swing.at + swing.rate * dt, -most, most);
    const idle = 0.003 + 0.006 * going;
    const hung = [swing.at + Math.sin(seconds * 1.31) * idle, 0, Math.cos(seconds * 1.13) * idle] as const;
    const pose = about(poses[LOOSE.cocoon], [0, COCOON.hook, 0], hung);

    lights.forEach(({ rowAt, rowSpan, rowHue }, deck) => {
      spot.set(0, heights[deck], 0).applyMatrix4(pose);
      rowAt.value[0].x = spot.x;
      rowSpan.value[0].x = spans[deck].x + spot.z;
      rowSpan.value[0].y = spans[deck].y + spot.z;
      hues[deck].forEach((hue, row) => {
        const waver = Math.sin(seconds * 1.7 + row * 2.1 + deck) * 0.6 + Math.sin(seconds * 2.9 + row + deck * 3) * 0.4;
        rowHue.value[row].copy(hue).multiplyScalar(1 + 0.035 * waver);
      });
    });
    FLYERS.forEach((flyer, i) => {
      const at = flight(flyer, seconds).premultiply(pose);
      poses[LOOSE.moths + i].copy(at).multiply(rests[i]);
      const up = beat(seconds, flyer) - beat(0, flyer);
      for (const [k, way] of [1, -1].entries())
        poses[LOOSE.wings + i * 2 + k]
          .copy(at)
          .multiply(shift.makeRotationZ(way * up))
          .multiply(rests[i]);
    });
  };
}

const BOOK = { open: 6, folds: 2.6, shut: 5, falls: 0.42 };

function rolling(poses: readonly THREE.Matrix4[]) {
  const ladder = roller(LADDER.roll, { ease: 0.05, drag: 1.6, seed: 1 });
  const trolleys = [4, 9].map((seed) => roller(TROLLEY.roll, { ease: 0.11, drag: 1.1, seed }));
  const book = { since: 0, isOpen: true };
  const half = new THREE.Matrix4();
  return (seconds: number, felt: Felt) => {
    poses[LOOSE.ladder].makeTranslation(0, 0, ladder(seconds, felt).at);
    const [first] = trolleys.map((roll, i) => {
      const { at, rate } = roll(seconds, felt);
      poses[LOOSE.trolleys + i].makeTranslation(0, 0, at);
      return { at, rate };
    });
    book.since += felt.dt;
    const isShaken = !book.isOpen && book.since > BOOK.folds + BOOK.shut && Math.abs(first.rate) > 0.028;
    if (isShaken || (book.isOpen && book.since > BOOK.open)) {
      book.isOpen = !book.isOpen;
      book.since = 0;
    }
    const falls = Math.min(1, book.since / BOOK.falls);
    const open = book.isOpen
      ? falls ** 2 * (1 - 0.12 * Math.sin(Math.min(1, book.since / 0.8) * Math.PI) * (falls === 1 ? 1 : 0))
      : 1 - smootherstep(book.since, 0, BOOK.folds);
    for (const [i, way] of [1, -1].entries()) {
      const shut = 1 - open;
      about(half, FALLING, [-way * shut * FOLDED.turn, 0, 0], [0, 0, way * shut * FOLDED.apart]);
      poses[LOOSE.halves + i].copy(poses[LOOSE.trolleys]).multiply(half);
    }
  };
}

const SLOWLY = { out: 3.2, looks: 7, in: 1.3, rests: 6 };
const REACH = { in: -0.07, out: 0.05, sinks: -0.03, rises: 0.028 };

function tortoiseAndKeeper(poses: readonly THREE.Matrix4[], { eye }: TubeLight) {
  const [spot, local] = [new THREE.Vector3(), new THREE.Matrix4()];
  const stand = inItsFrame(new THREE.Matrix4());
  const unstand = stand.clone().invert();
  const gaze = { yaw: 0, pitch: 0 };
  const keeper = { yaw: 0, pitch: 0 };
  const [neckX, neckY, neckZ] = KEEPER_NECK;
  const cycle = SLOWLY.out + SLOWLY.looks + SLOWLY.in + SLOWLY.rests;
  return (seconds: number, { dt }: Felt) => {
    const at = (seconds + SLOWLY.out) % cycle;
    const goes = SLOWLY.out + SLOWLY.looks;
    const out = smootherstep(at, 0, SLOWLY.out) - smoothstep(at, goes, goes + SLOWLY.in);
    const ease = Math.min(1, dt * 1.8);
    spot.copy(eye.value).applyMatrix4(unstand);
    const isNear = spot.length() < 3 && out > 0.5;
    const yaw = Math.atan2(spot.x - HEAD[0], spot.z - HEAD[2]);
    const rise = Math.atan2(spot.y - HEAD[1], Math.hypot(spot.x, spot.z - HEAD[2]));
    gaze.yaw += ((isNear ? clamp(yaw, -0.85, 0.85) : 0.12 * Math.sin(seconds * 0.4) * out) - gaze.yaw) * ease;
    gaze.pitch += ((isNear ? -clamp(rise, -0.1, 0.9) : 0) - gaze.pitch) * ease;
    const reach: Spot = [
      0,
      REACH.sinks + (REACH.rises - REACH.sinks) * out + 0.0012 * Math.sin(seconds * 1.4),
      REACH.in + (REACH.out - REACH.in) * out,
    ];
    poses[LOOSE.neck]
      .copy(stand)
      .multiply(local.makeTranslation(...reach))
      .multiply(unstand);
    about(local, HEAD, [gaze.pitch, gaze.yaw, 0], reach);
    poses[LOOSE.tortoise].copy(stand).multiply(local).multiply(unstand);

    spot.copy(eye.value);
    const far = Math.hypot(spot.x - neckX, spot.z - neckZ);
    const isGreeted = far < 2.7 && spot.z < neckZ - 0.3 && Math.abs(spot.y - neckY) < 0.8;
    const slow = Math.min(1, dt * 2.6);
    const aim = isGreeted
      ? clamp(Math.atan2(neckX - spot.x, neckZ - spot.z), -0.62, 0.62)
      : 0.14 * Math.sin(seconds * 0.3);
    const lift = isGreeted
      ? clamp(0.12 + Math.atan2(spot.y - neckY - 0.1, far), 0, 0.34)
      : -0.04 * Math.sin(seconds * 0.5);
    keeper.yaw += (aim - keeper.yaw) * slow;
    keeper.pitch += (lift - keeper.pitch) * slow;
    about(poses[LOOSE.keeper], KEEPER_NECK, [keeper.pitch, keeper.yaw, 0]);
  };
}

function readers(poses: readonly THREE.Matrix4[]) {
  const [knitter, puzzler, nodder] = NECKS;
  return (seconds: number) => {
    const row = smoothstep(Math.sin(seconds * 0.45), -0.75, -0.55);
    about(poses[LOOSE.needles], NEEDLES, [
      0.1 * row * Math.sin(seconds * 8.2),
      0.07 * row * Math.sin(seconds * 8.2 + 1.2),
      0.05 * Math.sin(seconds * 0.9),
    ]);
    about(poses[LOOSE.readers], knitter, [0, 0.12 * (1 - row), -0.05 + 0.03 * Math.sin(seconds * 0.8)]);
    const puzzled = Math.tanh(3.2 * Math.sin(seconds * 0.38));
    about(poses[LOOSE.readers + 1], puzzler, [0.26 * puzzled, 0, 0.03 * Math.sin(seconds * 0.7)]);
    const nap = (seconds * 0.11) % 1;
    const nod = 0.17 * smoothstep(nap, 0.05, 0.9) * (1 - smoothstep(nap, 0.955, 1));
    about(poses[LOOSE.readers + 2], nodder, [
      0,
      0.02 * Math.sin(seconds * 0.35),
      nod + 0.012 * Math.sin(seconds * 1.5),
    ]);
  };
}

export function libraryStir(poses: readonly THREE.Matrix4[], lights: readonly TubeLight[]) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const feel = motion();
  const movers = still
    ? []
    : [cocoonAndMoths(poses, lights), rolling(poses), tortoiseAndKeeper(poses, lights[0]), readers(poses)];
  return (seconds: number, metres: number) => {
    const felt = feel(seconds, metres);
    if (felt.dt > 0) for (const move of movers) move(seconds, felt);
  };
}

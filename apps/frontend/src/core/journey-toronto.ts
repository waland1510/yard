import { blinker, doorChime, gong, honk, squeal } from './ambience/toronto-parts';
import { bell, glide, gull, type Kit, type Piece, shipHorn, thunk, water } from './journey-kit';
import type { TransportKind } from './map-data';

function latch(kit: Kit, at: number, peak: number) {
  thunk(kit, at, peak);
  for (const [pitch, share] of [
    [1480, 1],
    [2210, 0.6],
  ])
    kit.tone('triangle', pitch, at + 0.012, { peak: peak * 0.3 * share, attack: 0.002, decay: 0.11 });
}

function freewheel({ hiss }: Kit, at: number, seconds: number, from: number, to: number, peak: number) {
  for (let when = 0; when < seconds; when += from + (to - from) * (when / seconds))
    hiss(at + when, { peak, decay: 0.01, cutoff: 4300 });
}

const cityBike: Piece = (kit, at) => {
  const { tone, hiss, hushed } = kit;
  const wind = kit.bed(620);
  const tyres = kit.bed(260);
  if (!hushed)
    for (const beep of [0.04, 0.16]) tone('square', 1318, at + beep, { peak: 0.05, decay: 0.07, cutoff: 3000 });
  latch(kit, at + 0.4, 0.7);
  hiss(at + 0.46, { peak: 0.24, attack: 0.05, decay: 0.2, cutoff: 1400 });
  glide(tyres, at + 0.6, 0.62, 1);
  glide(wind, at + 0.7, 0.5, 1.3);
  for (const [i, push] of [0.62, 0.92, 1.18, 1.42].entries()) {
    hiss(at + push, { peak: 0.26, attack: 0.09, decay: 0.16, cutoff: 1050 + i * 130 });
    tone('triangle', 174 + i * 14, at + push, { peak: 0.13, attack: 0.06, decay: 0.13, cutoff: 700 });
  }
  freewheel(kit, at + 1.5, 1.5, 0.05, 0.034, 0.24);
  if (!hushed) for (const ring of [1.02, 1.14, 1.74, 1.85, 1.96]) bell(kit, at + ring, 2350, 0.17, 0.4);
  for (const track of [1.55, 1.68]) {
    tone('sine', 118, at + track, { peak: 0.6, decay: 0.1, slideTo: 58 });
    tone('triangle', 640, at + track + 0.02, { peak: 0.07, decay: 0.12 });
  }
  return (there) => {
    glide(wind, there, 0.0001, 0.9);
    glide(tyres, there + 0.2, 0.0001, 0.9);
    freewheel(kit, there, 1.05, 0.04, 0.14, 0.22);
    tone('sawtooth', 1850, there + 0.55, { peak: 0.035, attack: 0.2, decay: 0.28, cutoff: 3600, slideTo: 1640 });
    thunk(kit, there + 1.2, 0.4);
    latch(kit, there + 1.62, 0.6);
    if (!hushed) tone('square', 988, there + 1.85, { peak: 0.05, decay: 0.16, cutoff: 2600 });
  };
};

const streetcar: Piece = (kit, at) => {
  const { tone, hiss, hushed } = kit;
  const motor = kit.engine('sawtooth', 52, 340, 0);
  const whine = kit.engine('triangle', 128, 1300, 0);
  const fans = kit.engine('triangle', 118, 420, 7);
  const rails = kit.bed(210);
  const away = (when: number, pace: number) => {
    glide(motor.level, when, 0.42, 0.25);
    glide(motor.pitch, when, 52 + 44 * pace, 0.8);
    glide(whine.level, when, 0.16, 0.3);
    glide(whine.pitch, when, 128 + 260 * pace, 0.8);
    glide(rails, when, 0.72 * pace, 0.5);
  };
  const joints = (when: number, peak: number) => {
    for (const wheel of [0, 0.09]) {
      tone('sine', 88, when + wheel, { peak, decay: 0.08, slideTo: 50 });
      hiss(when + wheel, { peak: peak * 0.4, decay: 0.03, cutoff: 950 });
    }
  };
  glide(fans.level, at, 0.15, 0.3);
  hiss(at + 0.05, { peak: 0.24, attack: 0.06, decay: 0.3, cutoff: 3200 });
  thunk(kit, at + 0.4, 0.42);
  if (!hushed) for (const clang of [0.56, 0.74]) gong(kit, at + clang, 0.2);
  away(at + 0.66, 0.8);
  joints(at + 1.02, 0.42);
  squeal(kit, at + 1, 0.55, 0.05);
  for (const level of [motor.level, whine.level, rails]) glide(level, at + 1.36, 0.0001, 0.24);
  for (const [{ pitch }, rest] of [
    [motor, 40],
    [whine, 96],
  ] as const)
    glide(pitch, at + 1.36, rest, 0.3);
  thunk(kit, at + 1.62, 0.36);
  blinker(kit, at + 1.7, 3, 0.16, 0.2);
  hiss(at + 1.86, { peak: 0.17, attack: 0.12, decay: 0.24, cutoff: 1150 });
  if (!hushed) gong(kit, at + 2.24, 0.2);
  away(at + 2.3, 1);
  joints(at + 2.66, 0.36);
  return (there) => {
    if (!hushed) bell(kit, there + 0.12, 1174, 0.13, 0.5);
    joints(there + 0.2, 0.3);
    squeal(kit, there + 0.3, 0.7, 0.045, 2140);
    glide(motor.pitch, there, 44, 1);
    glide(whine.pitch, there, 100, 1);
    glide(rails, there + 0.3, 0.0001, 0.7);
    glide(motor.level, there + 0.7, 0.0001, 0.5);
    glide(whine.level, there + 0.6, 0.0001, 0.4);
    thunk(kit, there + 1.16, 0.32);
    hiss(there + 1.3, { peak: 0.26, attack: 0.05, decay: 0.42, cutoff: 3600 });
    glide(fans.level, there + 1.5, 0.0001, 0.6);
  };
};

/** The loudspeaker opens and clears its throat before the voice that follows. */
function attention({ tone, hiss }: Kit, at: number, peak: number) {
  hiss(at, { peak: peak * 0.7, attack: 0.03, decay: 0.05, cutoff: 2200 });
  for (const [i, pitch] of [392, 587].entries()) {
    tone('sine', pitch, at + 0.06 + i * 0.2, { peak, attack: 0.006, decay: 0.5 });
    tone('triangle', pitch * 2, at + 0.06 + i * 0.2, { peak: peak * 0.25, attack: 0.006, decay: 0.25, cutoff: 3000 });
  }
}

const subway: Piece = (kit, at) => {
  const { tone, hiss, hushed, onFoot } = kit;
  const draught = kit.bed(540);
  const rumble = kit.bed(125);
  const motor = kit.engine('sawtooth', 66, 560, 0);
  const lamps = kit.engine('triangle', 120, 520, 0);
  const joint = (when: number) => {
    for (const wheel of [0, 0.085]) {
      tone('sine', 94, when + wheel, { peak: 0.42, decay: 0.08, slideTo: 50 });
      hiss(when + wheel, { peak: 0.16, decay: 0.03, cutoff: 1050 });
    }
  };
  if (!onFoot) {
    for (let stair = 0; stair < 6; stair++) {
      hiss(at + 0.04 + stair * 0.13, { peak: 0.2, decay: 0.035, cutoff: stair % 2 ? 1300 : 1600 });
      tone('sine', stair % 2 ? 170 : 188, at + 0.04 + stair * 0.13, { peak: 0.18, decay: 0.05, slideTo: 104 });
    }
  }
  if (!hushed) attention(kit, at + 0.06, 0.16);
  glide(draught, at + 0.05, 0.42, 0.5);

  function throughTheTunnel(doors: number) {
    const stopped = doors + 0.86;
    for (const when of [0.26, 0.56, 0.82]) joint(doors + when);
    hiss(stopped - 0.24, { peak: 0.2, attack: 0.12, decay: 0.2, cutoff: 3000 });
    glide(rumble, stopped - 0.2, 0.0001, 0.2);
    glide(motor.level, stopped - 0.2, 0.0001, 0.2);
    glide(motor.pitch, stopped - 0.2, 60, 0.25);
    thunk(kit, stopped, 0.3);
    hiss(stopped + 0.2, { peak: 0.12, attack: 0.08, decay: 0.2, cutoff: 900 });
    const again = stopped + 0.6;
    glide(rumble, again, 0.95, 0.6);
    glide(motor.level, again, 0.15, 0.3);
    glide(motor.pitch, again, 230, 1.3);
    joint(again + 0.3);
  }

  return {
    depart: (doors) => {
      glide(draught, doors - 0.05, 0.03, 0.2);
      if (!hushed) doorChime(kit, doors - 0.5, 0.17, { every: 0.16 });
      hiss(doors - 0.2, { peak: 0.18, attack: 0.13, decay: 0.09, cutoff: 1800 });
      thunk(kit, doors, 0.5);
      glide(lamps.level, doors, 0.05, 0.2);
      glide(rumble, doors + 0.05, 0.95, 0.5);
      glide(motor.level, doors + 0.05, 0.15, 0.3);
      glide(motor.pitch, doors + 0.05, 210, 0.9);
      if (!onFoot) return throughTheTunnel(doors);
      let gap = 0.42;
      kit.again(doors + 0.3, doors, (when) => {
        joint(when);
        const now = gap;
        gap = Math.max(0.25, gap * 0.84);
        return now;
      });
    },
    arrive: (there) => {
      glide(rumble, there, 0.0001, 0.5);
      glide(motor.pitch, there, 84, 0.5);
      glide(motor.level, there + 0.1, 0.0001, 0.4);
      glide(lamps.level, there + 0.5, 0.0001, 0.4);
      squeal(kit, there, 0.4, 0.034, 1960);
      hiss(there + 0.42, { peak: 0.22, attack: 0.05, decay: 0.32, cutoff: 2300 });
      thunk(kit, there + 0.72, 0.28);
      if (onFoot) return;
      for (const step of [0.92, 1.12, 1.32, 1.52]) hiss(there + step, { peak: 0.15, decay: 0.04, cutoff: 1400 });
    },
  };
};

const islandFerry: Piece = (kit, at) => {
  const { tone, hiss, hushed } = kit;
  const engine = kit.engine('sawtooth', 46, 230, 6.2);
  const deck = kit.engine('triangle', 92, 300, 12.4);
  glide(engine.level, at, 0.25, 0.5);
  glide(deck.level, at, 0.12, 0.5);
  water(kit, at, 0.34);
  thunk(kit, at + 0.16, 0.36);
  if (!hushed) shipHorn(kit, at + 0.42, 0.24);
  glide(engine.pitch, at + 0.8, 58, 0.9);
  glide(deck.pitch, at + 0.8, 116, 0.9);
  gull(kit, at + 1.3, 0.11, 1720);
  gull(kit, at + 2.05, 0.08, 2010);
  honk(kit, at + 2.62, 0.5, 300);
  return (there) => {
    honk(kit, there + 0.32, 0.46, 318);
    honk(kit, there + 0.6, 0.36, 290);
    glide(engine.pitch, there, 32, 1);
    glide(deck.pitch, there, 64, 1);
    glide(engine.level, there + 0.9, 0.0001, 0.7);
    glide(deck.level, there + 0.9, 0.0001, 0.6);
    if (!hushed) bell(kit, there + 0.95, 700, 0.12, 1);
    thunk(kit, there + 1.32, 0.46);
    for (let link = 0; link < 7; link++) hiss(there + 1.5 + link * 0.06, { peak: 0.17, decay: 0.03, cutoff: 2500 });
    tone('sawtooth', 142, there + 1.45, { peak: 0.05, attack: 0.14, decay: 0.3, cutoff: 760, slideTo: 112 });
  };
};

export const TORONTO_RIDES: Record<TransportKind, readonly [Piece, number]> = {
  taxi: [cityBike, 1.1],
  bus: [streetcar, 0.7],
  underground: [subway, 1.35],
  river: [islandFerry, 1.25],
};

import { announce, chitter, doorChime, gong, honk, lidFalls, type Sound, squeal } from './toronto-parts';

export type TorontoStreetSound = 'announcement' | 'bin-lid' | 'geese' | 'gong';

export const TORONTO_STREET: Record<TorontoStreetSound, Sound> = {
  gong: (corner, at, side) => {
    corner.cross(at, side, 4.4);
    corner.hiss(at, { peak: 0.3, attack: 2, decay: 2.3, cutoff: 230 });
    corner.tone('sawtooth', 88, at, { peak: 0.1, attack: 1.9, decay: 2.2, cutoff: 420, slideTo: 66 });
    for (const [i, clang] of [0.7, 0.98, 2.2].entries()) gong(corner, at + clang, i === 2 ? 0.13 : 0.18);
    for (const joint of [1.3, 1.42, 2.6, 2.72]) corner.hiss(at + joint, { peak: 0.22, decay: 0.035, cutoff: 900 });
    squeal(corner, at + 3, 1, 0.034);
  },
  geese: (corner, at, side) => {
    corner.cross(at, side, 4);
    const flock = [0, 0.34, 0.52, 1.1, 1.36, 1.72, 2.3, 2.46, 3.1];
    flock.forEach((when, i) => {
      const near = Math.sin(((i + 1) / (flock.length + 1)) * Math.PI);
      honk(corner, at + when, 0.2 * near, i % 3 ? 345 + (i % 4) * 14 : 288);
    });
  },
  announcement: (corner, at, side) => {
    corner.cross(at, side, 0.1);
    doorChime(corner, at, 0.12, { tired: 0.6 });
    announce(corner, at + 1.25, 168, [0, 0, 2, 0, null, 3, 2, 0, -1, null, null, 0, -2, -4], { peak: 0.17 });
  },
  'bin-lid': (corner, at, side) => {
    corner.cross(at, side, 0.1);
    corner.tone('sawtooth', 240, at, { peak: 0.05, attack: 0.26, decay: 0.2, cutoff: 1100, slideTo: 360 });
    for (const [i, rummage] of [0.5, 0.68, 0.94, 1.3, 1.42].entries())
      corner.hiss(at + rummage, { peak: 0.24, attack: 0.02, decay: 0.08, cutoff: 900 + (i % 3) * 700 });
    chitter(corner, at + 1.75, 10, 0.12);
    lidFalls(corner, at + 2.6, 0.42);
  },
};

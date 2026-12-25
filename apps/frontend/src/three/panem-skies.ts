import type { Atmosphere } from './sky-palette';

/** The Capitol's streets on show day: a low sun, and gilt that has something to catch. */
export const GOLDEN_HOUR: Atmosphere = {
  clouds: [0.52, 0.55],
  disc: true,
  londonGrade: 0,
  vivid: 0.22,
  zenith: 0x2f7f93,
  horizon: 0xffd79a,
  ground: 0xd9bf98,
  sunColor: 0xffc26e,
  sunIntensity: 2.7,
  sunPosition: [38, 27, 20],
  hemiSky: 0xa9d3d8,
  hemiGround: 0xc99a68,
  hemiIntensity: 0.88,
  fogRange: [52, 220],
  sky: [
    [0.24, '#3f8c9c'],
    [0.36, '#86b7b2'],
    [0.44, '#e2cf9f'],
    [0.485, '#ffc777'],
    [0.51, '#ffae5c'],
  ],
};

/** The arena after the anthem: a cold light that shows the cameras everything. */
export const ARENA_NIGHT: Atmosphere = {
  clouds: [0.35, 0.35],
  disc: true,
  londonGrade: 0,
  vivid: 0.18,
  zenith: 0x06131d,
  horizon: 0x1f5a62,
  ground: 0x14282e,
  sunColor: 0xa9dcff,
  sunIntensity: 1.15,
  sunPosition: [26, 38, -24],
  hemiSky: 0x5d9db0,
  hemiGround: 0x4a4038,
  hemiIntensity: 0.72,
  fogRange: [38, 180],
  sky: [
    [0.2, '#081a27'],
    [0.36, '#0f3342'],
    [0.46, '#1c5560'],
    [0.51, '#4a8a86'],
  ],
};

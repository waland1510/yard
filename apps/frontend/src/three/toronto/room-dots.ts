import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const ROWS = 7;
const PITCH = 0.0155;
const LETTERS: Readonly<Record<string, string>> = {
  ' ': '..... ..... ..... ..... ..... ..... .....',
  ':': '..... ..#.. ..... ..... ..... ..#.. .....',
  '.': '..... ..... ..... ..... ..... ..... ..#..',
  A: '.###. #...# #...# ##### #...# #...# #...#',
  B: '####. #...# #...# ####. #...# #...# ####.',
  E: '##### #.... #.... ####. #.... #.... #####',
  F: '##### #.... #.... ####. #.... #.... #....',
  H: '#...# #...# #...# ##### #...# #...# #...#',
  I: '.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.',
  L: '#.... #.... #.... #.... #.... #.... #####',
  N: '#...# ##..# ##..# #.#.# #..## #..## #...#',
  O: '.###. #...# #...# #...# #...# #...# .###.',
  R: '####. #...# #...# ####. #.#.. #..#. #...#',
  S: '.#### #.... #.... .###. ....# ....# ####.',
  T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
  U: '#...# #...# #...# #...# #...# #...# .###.',
  V: '#...# #...# #...# #...# #...# .#.#. ..#..',
  X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
  Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..',
};

export function dots(words: string): THREE.BufferGeometry {
  const wide = words.length * 6 - 1;
  const lamps = [...words].flatMap((letter, place) => {
    const rows = LETTERS[letter]?.split(' ');
    if (!rows) throw new Error(`No lamps for "${letter}"`);
    return rows.flatMap((row, down) =>
      [...row].flatMap((lamp, across) => {
        if (lamp !== '#') return [];
        const [x, y] = [place * 6 + across - (wide - 1) / 2, (ROWS - 1) / 2 - down];
        return new THREE.PlaneGeometry(PITCH * 0.78, PITCH * 0.78).translate(x * PITCH, y * PITCH, 0);
      })
    );
  });
  const made = mergeGeometries(lamps);
  for (const lamp of lamps) lamp.dispose();
  return made;
}

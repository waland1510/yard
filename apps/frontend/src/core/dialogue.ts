/** The same channel and moment give the same number on every device. */
export function chance(...seed: readonly (string | number)[]): number {
  let hash = 0x811c9dc5;
  for (const char of seed.join(':')) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
}

/** Shuffle by slot, so a translation, a replay or a second device gets the same order. */
export function shuffledLine<T>(lines: readonly T[], turn: number, seed: string): T {
  const size = lines.length;
  if (size === 0) throw new Error('Missing dialogue for this cue');
  const cycle = Math.floor(turn / size);
  const order = Array.from({ length: size }, (_, i) => i);
  // With just two lines, alternating is the only way to avoid a repeat.
  const shuffle = size > 2 ? cycle : 0;
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(chance(seed, shuffle, i) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (cycle > 0 && size > 2) {
    // The first swap fixes the last card. Keep that card away from the next opening.
    const previousLast = Math.floor(chance(seed, cycle - 1, size - 1) * size);
    if (order[0] === previousLast) [order[0], order[1]] = [order[1], order[0]];
  }
  return lines[order[turn % size]];
}

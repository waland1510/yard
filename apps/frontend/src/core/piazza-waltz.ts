// One throw per beat. The last celesta notes ring across the loop point.
export const PIAZZA_BEAT = 0.4;
const bars = [
  [50, 66, 69, 74, 78, 76, 74],
  [45, 64, 69, 73, 76, 73, 69],
  [47, 62, 66, 71, 74, 78, 81],
  [42, 61, 69, 78, 73, 69, 66],
  [43, 62, 67, 67, 71, 74, 79],
  [50, 66, 69, 78, 74, 69, 66],
  [40, 59, 67, 64, 67, 71, 76],
  [45, 61, 67, 73, 69, 76, 81],
];
export const WALTZ_LENGTH = bars.length * 6 * PIAZZA_BEAT;
let recording: AudioBuffer | undefined;

export function piazzaWaltz(audio: AudioContext) {
  if (recording) return recording;
  const rate = Math.min(audio.sampleRate, 22050);
  const loop = audio.createBuffer(1, Math.round(rate * WALTZ_LENGTH), rate);
  const samples = loop.getChannelData(0);
  function strike(note: number, beat: number, volume: number, bell = false) {
    const start = Math.round(beat * PIAZZA_BEAT * rate);
    const step = (2 * Math.PI * 440 * 2 ** ((note - 69) / 12)) / rate;
    for (let i = 0; i < rate * 1.6; i++) {
      const t = i / rate;
      const p = step * i;
      const attack = Math.min(1, t * 120, (1.6 - t) * 20);
      const tone = bell
        ? Math.sin(p) + 0.29 * Math.sin(p * 2.006) + 0.13 * Math.sin(p * 3.92) * Math.exp(-9 * t)
        : Math.sin(p) + 0.41 * Math.sin(2 * p) + 0.23 * Math.sin(3 * p);
      samples[(start + i) % samples.length] += volume * attack * Math.exp(-(bell ? 3.6 : 6.5) * t) * tone;
    }
  }
  for (const [index, [root, third, fifth, a, b, c, d]] of bars.entries()) {
    const beat = index * 6;
    for (const start of [beat, beat + 3]) {
      strike(root, start, 0.077);
      for (const step of [1, 2]) {
        strike(third, start + step, 0.026);
        strike(fifth, start + step + 0.045, 0.023);
      }
    }
    strike(a, beat, 0.046, true);
    strike(b, beat + 1.5, 0.035, true);
    strike(c, beat + 2, 0.036, true);
    strike(d, beat + 3, 0.048, true);
    strike(b, beat + 5, 0.029, true);
  }
  recording = loop;
  return loop;
}

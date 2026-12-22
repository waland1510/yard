// Eight bars of fingerpicked guitar. The bell rings on the approach, with the
// rider crossing the centre of the frame on the next beat.
const BEAT = 0.75;
export const MARKET_LOOP = 24 * BEAT;
export const CROSSING = 4 * BEAT;
let cached: AudioBuffer | undefined;

export function portobelloWaltz(audio: AudioContext) {
  const rate = audio.sampleRate;
  if (cached?.sampleRate === rate) return cached;
  const track = audio.createBuffer(1, rate * MARKET_LOOP, rate);
  const data = track.getChannelData(0);
  function pluck(beat: number, key: number, level: number) {
    const start = Math.round(beat * BEAT * rate);
    const frequency = 440 * 2 ** ((key - 69) / 12);
    for (let i = 0; i < rate * 1.84; i++) {
      const t = i / rate;
      const phase = 2 * Math.PI * frequency * t;
      const body = Math.sin(phase) + 0.32 * Math.sin(phase * 2.003) + 0.16 * Math.sin(phase * 3);
      const string = 0.28 * Math.sin(phase * 4.01) * Math.exp(-14 * t);
      const note = level * Math.min(1, 190 * t) * Math.exp(-3.1 * t) * (body + string);
      data[(start + i) % data.length] += note;
      data[(start + i + Math.round(0.169 * rate)) % data.length] += 0.13 * note;
    }
  }
  const bars = [
    [43, 55, 59, 62, 71, 74],
    [42, 54, 57, 62, 69, 66],
    [40, 52, 55, 59, 67, 71],
    [38, 54, 57, 62, 69, 74],
    [36, 52, 55, 60, 76, 72],
    [35, 50, 55, 59, 71, 67],
    [33, 52, 55, 60, 69, 72],
    [38, 54, 57, 60, 66, 69],
  ];
  bars.forEach(([bass, low, middle, top, a, b], i) => {
    const beat = i * 3;
    pluck(beat, bass, 0.057);
    pluck(beat + 0.5, low, 0.026);
    for (const offset of [1, 2]) {
      pluck(beat + offset, middle, 0.028);
      pluck(beat + offset + 0.032, top, 0.023);
    }
    pluck(beat + 0.047, a, 0.039);
    pluck(beat + 1.5, b, 0.031);
    if (i % 2 === 0) pluck(beat + 2.5, a, 0.024);
  });
  for (const at of [CROSSING - BEAT, CROSSING - BEAT + 0.191]) {
    const start = Math.round(at * rate);
    for (let i = 0; i < rate * 1.32; i++) {
      const t = i / rate;
      const phase = t * 2 * Math.PI * 1468;
      const bell = Math.sin(phase) + 0.56 * Math.sin(phase * 1.018) + 0.28 * Math.sin(phase * 2.71);
      data[start + i] += 0.049 * Math.min(1, t * 880) * Math.exp(-5 * t) * bell;
    }
  }
  cached = track;
  return track;
}

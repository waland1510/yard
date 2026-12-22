// The players animate against this same eight-bar arrangement.
export const BEAT = 0.5;
export const SET_LENGTH = 32 * BEAT;
const roots = [40, 43, 45, 48, 40, 43, 50, 45];
let recording: AudioBuffer | null = null;

export function camdenSet(audio: AudioContext) {
  if (recording) return recording;
  const rate = Math.min(audio.sampleRate, 22050);
  const buffer = audio.createBuffer(1, rate * SET_LENGTH, rate);
  const samples = buffer.getChannelData(0);
  let seed = 14;
  const tau = 2 * Math.PI;
  // Let notes ring over the loop point. The slight stagger of the triplets
  // is the pick hitting each string in a power chord.
  function pluck(note: number, at: number, bass: boolean, sustain: number) {
    const start = Math.round(at * rate);
    const step = (tau * 440 * 2 ** ((note - 69) / 12)) / rate;
    for (let i = 0; i < rate * sustain; i++) {
      const t = i / rate;
      const p = i * step;
      const gain = Math.min(1, t * 300, (sustain - t) * 55) * Math.exp(-t * (bass ? 4 : 9));
      const tone = bass
        ? Math.sin(p) + 0.26 * Math.sin(2 * p)
        : Math.tanh(1.24 * Math.sin(p) + 0.59 * Math.sin(2 * p) + 0.29 * Math.sin(3 * p) + 0.17 * Math.sin(5 * p));
      samples[(start + i) % samples.length] += gain * tone * (bass ? 0.075 : 0.03);
    }
  }
  for (const [bar, root] of roots.entries()) {
    for (let beat = 0; beat < 4; beat++) {
      const at = (bar * 4 + beat) * BEAT;
      const change = beat === 3 && bar % 2 === 1;
      pluck(root + (beat === 2 ? 7 : 0), at, true, 0.44);
      for (const [index, interval] of [12, 19, 24].entries()) {
        pluck(root + interval, at + BEAT * 0.5 + index * 0.009, false, 0.19);
        if (change) pluck(root + interval + 2, at + 0.375 + index * 0.007, false, 0.124);
      }
      for (const offbeat of [0, 1]) {
        const start = Math.round((at + offbeat * BEAT * 0.5) * rate);
        let prev = 0;
        for (let i = 0; i < rate * 0.23; i++) {
          const t = i / rate;
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          const noise = seed / 2147483648 - 1;
          const hat = (noise - prev) * 0.015 * Math.exp(-t * 55);
          prev = noise;
          const drum =
            beat % 2 === 0
              ? 0.121 * Math.sin(tau * (52 * t + 1.7 * (1 - Math.exp(-51 * t)))) * Math.exp(-t * 18)
              : (0.062 * noise + 0.046 * Math.sin(tau * 186 * t)) * Math.exp(-t * 21);
          samples[start + i] += hat + (offbeat ? 0 : drum);
        }
      }
    }
  }
  recording = buffer;
  return recording;
}

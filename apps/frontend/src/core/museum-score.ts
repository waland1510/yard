// Glassy celesta notes echo down the nave over low, slowly bending fifths.
// Wrap each decay into the opening chord so the return is seamless.
export const SCORE_LENGTH = 20;
let cached: AudioBuffer | undefined;

export function hallScore(audio: AudioContext) {
  const rate = audio.sampleRate;
  if (cached?.sampleRate === rate) return cached;
  const loop = audio.createBuffer(1, rate * SCORE_LENGTH, rate);
  const data = loop.getChannelData(0);
  function note(at: number, key: number, bowed: boolean) {
    const start = Math.round(at * rate);
    const frequency = 440 * 2 ** ((key - 69) / 12);
    const length = bowed ? 6.5 : 3.4;
    for (let i = 0; i < length * rate; i++) {
      const t = i / rate;
      const phase = 2 * Math.PI * frequency * t;
      const envelope = bowed ? Math.sin((Math.PI * t) / length) ** 2 : Math.min(1, t * 230) * Math.exp(-1.69 * t);
      const tone = bowed
        ? 0.024 * (Math.sin(phase + 1.8 * Math.sin(t * 1.24)) + 0.36 * Math.sin(phase * 2.004))
        : 0.042 * (Math.sin(phase) + 0.41 * Math.sin(phase * 2.016) + 0.12 * Math.sin(phase * 3.92));
      const sample = envelope * tone;
      data[(start + i) % data.length] += sample;
      if (!bowed) {
        data[(start + i + Math.round(0.316 * rate)) % data.length] += 0.27 * sample;
        data[(start + i + Math.round(0.673 * rate)) % data.length] += 0.12 * sample;
      }
    }
  }
  const phrases = [
    [38, 69, 76, 81, 79],
    [34, 65, 72, 77, 76],
    [41, 69, 72, 79, 84],
    [36, 67, 74, 76, 69],
  ];
  phrases.forEach(([bass, ...bells], bar) => {
    const start = bar * 5;
    note(start, bass, true);
    note(start + 0.22, bass + 7, true);
    bells.forEach((key, i) => note(start + [0.27, 1.54, 2.15, 3.97][i], key, false));
  });
  cached = loop;
  return loop;
}

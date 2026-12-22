// Two bars per turn. The last notes ring through into the next pass.
export const SKATE_BAR = 3 * (60 / 80);
export const SKATE_LOOP = SKATE_BAR * 8;
let cached: AudioBuffer | undefined;

export function skatingWaltz(context: AudioContext) {
  const rate = context.sampleRate;
  if (cached?.sampleRate === rate) return cached;
  const buffer = context.createBuffer(1, SKATE_LOOP * rate, rate);
  const data = buffer.getChannelData(0);
  function note(beat: number, key: number, voice: 'box' | 'bow' | 'bass') {
    const start = Math.round((beat * SKATE_BAR * rate) / 3);
    const frequency = 440 * 2 ** ((key - 69) / 12);
    const duration = voice === 'bow' ? 2.98 : voice === 'box' ? 1.81 : 1.13;
    const delay = Math.round(0.219 * rate);
    for (let i = 0; i < duration * rate; i++) {
      const t = i / rate;
      const phase = t * frequency * 2 * Math.PI;
      let value: number;
      if (voice === 'bow') {
        const vibrato = 0.074 * Math.sin(32 * t);
        const strings =
          Math.sin(phase + vibrato) + 0.54 * Math.sin(phase * 1.005 - vibrato) + 0.24 * Math.sin(phase * 2);
        value = 0.017 * strings * Math.sin((Math.PI * t) / duration) ** 2;
      } else if (voice === 'box') {
        const chime =
          Math.sin(phase) + 0.24 * Math.sin(phase * 2.013) + 0.18 * Math.sin(phase * 4.19) * Math.exp(-8 * t);
        value = 0.053 * chime * Math.exp(-3.11 * t);
      } else {
        value = 0.063 * (Math.sin(phase) + 0.44 * Math.sin(2 * phase)) * Math.exp(-4 * t);
      }
      const sample = value * Math.min(1, t * 290, (duration - t) * 30);
      data[(start + i) % data.length] += sample;
      data[(start + i + delay) % data.length] += sample * 0.17;
    }
  }
  const bars = [
    [39, 55, 62, 79, 82, 86, 84],
    [34, 53, 62, 82, 77, 74],
    [36, 55, 63, 75, 79, 84, 82],
    [32, 51, 60, 80, 79, 75],
    [41, 53, 60, 77, 80, 84, 87],
    [43, 55, 62, 86, 82, 79],
    [34, 56, 62, 77, 80, 82, 86],
    [39, 55, 63, 87, 82, 79],
  ];
  bars.forEach(([root, third, fifth, ...melody], bar) => {
    const beat = bar * 3;
    note(beat, root, 'bass');
    note(beat, third, 'bow');
    note(beat, fifth, 'bow');
    for (const i of [1, 2]) note(beat + i, i === 1 ? third : fifth, 'bass');
    melody.forEach((key, i) => note(beat + (i === 3 ? 2.5 : i), key, 'box'));
  });
  cached = buffer;
  return buffer;
}

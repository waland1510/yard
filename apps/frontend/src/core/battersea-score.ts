// Eight bars at 96 BPM. The lights on the four stacks share this clock.
export const POWER_BEAT = 60 / 96;
export const POWER_LOOP = POWER_BEAT * 32;
let cached: AudioBuffer | undefined;

export function batterseaScore(context: AudioContext) {
  const rate = context.sampleRate;
  if (cached?.sampleRate === rate) return cached;
  const track = context.createBuffer(1, rate * POWER_LOOP, rate);
  const samples = track.getChannelData(0);
  // Fold the delay and the last chord's release back into the opening bar.
  function voice(beat: number, key: number, kind: 'pad' | 'pulse' | 'chime' | 'kick') {
    const start = Math.round(beat * rate * POWER_BEAT);
    const duration = kind === 'pad' ? 3.3 : kind === 'kick' ? 0.39 : kind === 'pulse' ? 0.67 : 1.26;
    const hz = 440 * 2 ** ((key - 69) / 12);
    const echo = Math.round(rate * POWER_BEAT * 0.75);
    for (let i = 0; i < duration * rate; i++) {
      const t = i / rate;
      const phase = Math.PI * 2 * hz * t;
      let sample: number;
      if (kind === 'pad') {
        const swell = Math.sin((Math.PI * t) / duration) ** 2;
        sample = 0.013 * swell * (Math.sin(phase) + 0.62 * Math.sin(phase * 1.006) + 0.25 * Math.sin(phase * 2));
      } else if (kind === 'kick') {
        sample = 0.071 * Math.exp(-13 * t) * Math.sin(phase + 9 * (1 - Math.exp(-39 * t)));
      } else if (kind === 'pulse') {
        sample = 0.059 * Math.exp(-7 * t) * (Math.sin(phase) + 0.37 * Math.sin(phase * 2));
      } else {
        sample = 0.027 * Math.exp(-4 * t) * Math.sin(phase + 1.62 * Math.sin(phase * 3.01) * Math.exp(-13 * t));
      }
      const value = sample * Math.min(1, t * 260, (duration - t) * 40);
      samples[(start + i) % samples.length] += value;
      if (kind === 'chime') samples[(start + i + echo) % samples.length] += value * 0.39;
    }
  }
  const chords = [
    [38, 53, 57, 60, 64],
    [34, 53, 57, 62, 65],
    [41, 53, 57, 60, 67],
    [36, 52, 55, 60, 62],
  ];
  for (let bar = 0; bar < 8; bar++) {
    const beat = bar * 4;
    const [root, ...notes] = chords[bar % 4];
    for (const note of notes) voice(beat, note, 'pad');
    for (let i = 0; i < 4; i++) {
      voice(beat + i, 31, 'kick');
      voice(beat + i + 0.5, root + (i === 3 ? 12 : 0), 'pulse');
      voice(beat + i, notes[bar < 4 ? i : 3 - i] + 12, 'chime');
      if (bar >= 4) voice(beat + i + 0.5, notes[(i + 2) % 4] + 12, 'chime');
    }
  }
  cached = track;
  return track;
}

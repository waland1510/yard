// A twelve-bar march. The parade ground and the audio loop use the same downbeat.
export const STEP_SECONDS = 0.5;
export const PARADE_LENGTH = 48 * STEP_SECONDS;
let recording: AudioBuffer | undefined;

export function guardMarch(audio: AudioContext) {
  if (recording) return recording;
  const rate = Math.min(audio.sampleRate, 22050);
  const loop = audio.createBuffer(1, Math.round(PARADE_LENGTH * rate), rate);
  const samples = loop.getChannelData(0);
  const tau = 2 * Math.PI;
  let seed = 102;

  function drum(beat: number, volume: number, snare: boolean) {
    const start = Math.round(beat * rate * STEP_SECONDS);
    let last = 0;
    for (let i = 0; i < rate * 0.27; i++) {
      const t = i / rate;
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      const skin = Math.sin(tau * (t * (snare ? 177 : 67) + 0.45 * (1 - Math.exp(-t * 92))));
      const hit = snare ? 0.39 * skin + 0.62 * (noise - last) : skin + 0.18 * noise;
      last = noise;
      samples[(start + i) % samples.length] += volume * Math.min(1, t * 950) * Math.exp(-t * 23) * hit;
    }
  }
  for (let beat = 0; beat < 48; beat++) {
    const swell = 0.28 + 0.72 * Math.sin((Math.PI * beat) / 48) ** 2;
    drum(beat, 0.067 * swell, beat % 2 === 1);
    if (beat % 4 === 3) {
      drum(beat + 0.5, 0.022 * swell, true);
      drum(beat + 0.75, 0.029 * swell, true);
    }
  }

  function horn(at: number, note: number, beats: number, gain: number) {
    const start = Math.round(at * STEP_SECONDS * rate);
    const duration = beats * STEP_SECONDS;
    const frequency = 440 * 2 ** ((note - 69) / 12);
    for (let i = 0; i < rate * duration; i++) {
      const t = i / rate;
      const p = tau * frequency * t + 0.043 * Math.sin(tau * 4.6 * t);
      const envelope = Math.min(1, t * 14, (duration - t) * 7);
      const tone = Math.sin(p) + 0.49 * Math.sin(2 * p) + 0.26 * Math.sin(3 * p) + 0.107 * Math.sin(4 * p);
      samples[start + i] += gain * envelope * tone * (0.76 + 0.24 * Math.exp(-t * 4));
    }
  }
  // Paired brass voices an octave apart, with a slight delay on the lower voice.
  for (const [at, note, length] of [
    [4, 55, 1],
    [5, 60, 1],
    [6, 64, 1.5],
    [8, 67, 3.5],
    [12, 64, 1.5],
    [14, 62, 1],
    [15, 60, 1],
    [16, 59, 3],
    [20, 55, 2],
    [22, 57, 1],
    [23, 59, 1],
    [24, 60, 3.5],
    [28, 62, 1],
    [29, 64, 1],
    [30, 67, 1.5],
    [32, 65, 2],
    [34, 62, 2],
    [36, 60, 4],
  ]) {
    horn(at, note, length, 0.029);
    horn(at + 0.054, note - 12, length, 0.018);
  }
  recording = loop;
  return loop;
}

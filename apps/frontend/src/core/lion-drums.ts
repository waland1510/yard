// Two eight-second phrases. The drum accents mark the landing and the bow.
export const DANCE_LENGTH = 16;
let loop: AudioBuffer | undefined;

export function lionDrums(audio: AudioContext) {
  if (loop && loop.sampleRate === audio.sampleRate) return loop;
  const rate = audio.sampleRate;
  const buffer = audio.createBuffer(1, rate * DANCE_LENGTH, rate);
  const samples = buffer.getChannelData(0);
  function strike(at: number, accent: number, gong = false) {
    const offset = Math.round(at * rate);
    const length = gong ? 1.76 : 0.49;
    const pitch = accent < 0.7 ? 149 : 91;
    let last = 0;
    for (let i = 0; i < length * rate; i++) {
      const t = i / rate;
      const phase = 2 * Math.PI * t;
      const noise = Math.random() * 2 - 1;
      const skin = Math.sin(phase * pitch + 3.7 * (1 - Math.exp(-54 * t))) + 0.36 * Math.sin(phase * pitch * 1.57);
      const drum = 0.105 * skin * Math.exp(-11 * t) + 0.047 * noise * Math.exp(-84 * t);
      const metal = gong
        ? 0.025 *
            Math.exp(-3.5 * t) *
            (Math.sin(phase * 284) + 0.6 * Math.sin(phase * 479) + 0.36 * Math.sin(phase * 725)) +
          0.019 * (noise - last) * Math.exp(-6 * t)
        : 0;
      last = noise;
      samples[(offset + i) % samples.length] += accent * (drum + metal) * Math.min(1, t * 820);
    }
  }
  for (const start of [0, 8]) {
    for (const t of [0, 2, 4, 6]) strike(start + t, 1, true);
    for (const t of [0.5, 0.75, 1.5, 2.5, 3, 3.5, 4.75, 5, 5.5, 6.5, 7.5]) strike(start + t, 0.58);
    for (let i = 0; i < 4; i++) strike(start + 3.625 + i * 0.09375, 0.22 + 0.114 * i);
    if (start === 8) for (let i = 0; i < 6; i++) strike(start + 7.25 + i * 0.125, 0.29 + 0.085 * i);
  }
  loop = buffer;
  return buffer;
}

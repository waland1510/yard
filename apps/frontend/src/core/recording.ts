export type Piece = (audio: AudioContext) => Generator<void, AudioBuffer>;

const AT_A_TIME = 5;
const recordings = new Map<Piece, AudioBuffer | Promise<AudioBuffer>>();

async function record(audio: AudioContext, piece: Piece) {
  const notes = piece(audio);
  for (;;) {
    await new Promise((resolve) => setTimeout(resolve));
    const until = performance.now() + AT_A_TIME;
    do {
      const note = notes.next();
      if (note.done) {
        recordings.set(piece, note.value);
        return note.value;
      }
    } while (performance.now() < until);
  }
}

export function whenRecorded(audio: AudioContext, piece: Piece, play: (recording: AudioBuffer) => void) {
  const recording = recordings.get(piece) ?? record(audio, piece);
  if (!(recording instanceof Promise)) {
    play(recording);
    return;
  }
  recordings.set(piece, recording);
  void recording.then(play);
}

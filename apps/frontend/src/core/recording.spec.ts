import { type Piece, whenRecorded } from './recording';

const AUDIO = {} as AudioContext;
const RECORDING = { duration: 3 } as AudioBuffer;

const pieceOf = (notes: number, note: () => void = () => undefined): Piece =>
  vi.fn(function* () {
    for (let i = 0; i < notes; i++) {
      note();
      yield;
    }
    return RECORDING;
  });

it('whenRecorded_newPiece_isWrittenAfterwardsAndThenPlayed', async () => {
  const play = vi.fn();
  whenRecorded(AUDIO, pieceOf(3), play);
  expect(play).not.toHaveBeenCalled();
  await vi.waitFor(() => expect(play).toHaveBeenCalledExactlyOnceWith(RECORDING));
});

it('whenRecorded_longPiece_letsOtherWorkInBetweenItsNotes', async () => {
  let time = 0;
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => time);
  let turns = 0;
  const seen = new Set<number>();
  const others = setInterval(() => turns++, 0);
  const play = vi.fn();
  whenRecorded(
    AUDIO,
    pieceOf(12, () => {
      time += 4;
      seen.add(turns);
    }),
    play
  );
  await vi.waitFor(() => expect(play).toHaveBeenCalled());
  clearInterval(others);
  clock.mockRestore();
  expect(seen.size).toBeGreaterThan(3);
});

it('whenRecorded_askedForAgain_neverWritesItTwice', async () => {
  const piece = pieceOf(2);
  const [first, second, third] = [vi.fn(), vi.fn(), vi.fn()];
  whenRecorded(AUDIO, piece, first);
  whenRecorded(AUDIO, piece, second);
  await vi.waitFor(() => expect(second).toHaveBeenCalledWith(RECORDING));
  expect(first).toHaveBeenCalledWith(RECORDING);

  whenRecorded(AUDIO, piece, third);

  expect(third).toHaveBeenCalledWith(RECORDING);
  expect(piece).toHaveBeenCalledOnce();
});

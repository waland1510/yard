// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { installDialog } from '../test/dialog';
import { installMatchMedia } from '../test/match-media';
import { picture, SCENES } from './scenes';
import { Tour } from './tour';
import { useWaitingRoom, WaitingRoom } from './waiting-room';

const heading = () => screen.getByRole('heading').textContent;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
// Without AnimationEvent, which jsdom lacks, React listens for the prefixed name.
const sceneEnds = () =>
  fireEvent(document.querySelector('.tour-progress i') as Element, new Event('webkitAnimationEnd', { bubbles: true }));

beforeEach(() => {
  installMatchMedia(false);
  installDialog();
  window.localStorage.clear();
});

describe('scenes', () => {
  it.each(SCENES.flatMap(({ pictures }) => pictures))('scenes_everyPicture_existsInBothShapes (%s)', (name) => {
    for (const shape of ['wide', 'tall'] as const) {
      expect(existsSync(`${import.meta.dirname}/../../public${picture(name, shape)}`)).toBe(true);
    }
  });
});

describe('Tour', () => {
  it('tour_leftAlone_playsEverySceneThenOffersWhatToDoNext', () => {
    render(<Tour onLeave={vi.fn()} leaveLabel="Close" finale={<button type="button">Start playing</button>} />);
    for (const { title } of SCENES) {
      expect(heading()).toBe(title);
      sceneEnds();
    }
    expect(button('Start playing')).toBeTruthy();
  });

  it('tour_whileTheServerSleeps_startsAgainInsteadOfEnding', () => {
    render(<Tour game="waking" onLeave={vi.fn()} leaveLabel="Back" startAt={SCENES.length - 1} />);
    sceneEnds();
    expect(heading()).toBe(SCENES[0].title);
    expect(screen.getByRole('status').textContent).toMatch(/Waking up/);
  });

  it('tour_onceTheGameIsReady_startsItAfterTheScene', () => {
    const onPlay = vi.fn();
    render(<Tour game="ready" onPlay={onPlay} onLeave={vi.fn()} leaveLabel="Back" />);
    expect(onPlay).not.toHaveBeenCalled();
    sceneEnds();
    expect(onPlay).toHaveBeenCalledTimes(1);
  });

  it('tour_whenThePlayerIsBrowsing_waitsForThemToPressPlay', () => {
    const onPlay = vi.fn();
    render(<Tour game="ready" onPlay={onPlay} onLeave={vi.fn()} leaveLabel="Back" />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });
    sceneEnds();
    expect(onPlay).not.toHaveBeenCalled();
    fireEvent.click(button('Play now'));
    expect(onPlay).toHaveBeenCalledTimes(1);
  });

  it('tour_onEscape_leaves', () => {
    const onLeave = vi.fn();
    render(<Tour onLeave={onLeave} leaveLabel="Close" />);
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    expect(onLeave).toHaveBeenCalledTimes(1);
  });
});

let admit: (go: () => void) => void;
function Launch() {
  const [waiting, setWaiting] = useState(true);
  const room = useWaitingRoom(waiting);
  admit = room.admit;
  return <WaitingRoom room={room} onLeave={() => setWaiting(false)} />;
}

describe('WaitingRoom', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('waitingRoom_whenTheServerIsAwake_goesStraightIntoTheGame', () => {
    const go = vi.fn();
    render(<Launch />);
    act(() => vi.advanceTimersByTime(1000));
    act(() => admit(go));
    expect(go).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('waitingRoom_whenTheServerSleeps_showsTheTourUntilTheGameIsReady', async () => {
    const go = vi.fn();
    render(<Launch />);
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(screen.getByRole('dialog')).toBeTruthy();
    act(() => admit(go));
    expect(go).not.toHaveBeenCalled();
    fireEvent.click(button('Play now'));
    expect(go).toHaveBeenCalledTimes(1);
    fireEvent.click(button('Back to the menu'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

// @vitest-environment jsdom

import { act, render, screen } from '@testing-library/react';
import type { RoleType } from '@yard/shared-utils';
import { createJourneyScore, type JourneyScore } from '../core/journey-score';
import { manhuntDemoState } from '../core/manhunt-demo';
import { BAKER_STREET, type TransportKind } from '../core/map-data';
import { speakOnRadio } from '../core/radio-voice';
import { DEFAULT_MIX } from '../core/sound-levels';
import { useCallStore } from '../stores/call-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useJourneyStore } from '../stores/journey-store';
import { useRunnerStore } from '../stores/runner-store';
import { JourneyView } from './journey-view';

vi.mock('../core/journey-score', () => ({ createJourneyScore: vi.fn() }));
vi.mock('../core/radio-voice', () => ({ speakOnRadio: vi.fn(), warmUpRadioVoice: vi.fn() }));

const scores: JourneyScore[] = [];
const hush = vi.fn();
const board = (role: RoleType, ride: TransportKind = 'underground', secret = false) =>
  act(() => useJourneyStore.getState().board({ ride, role, destination: BAKER_STREET, secret }));
const speechTime = () => act(() => vi.advanceTimersByTime(1000));

describe('JourneyView', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    scores.length = 0;
    hush.mockClear();
    vi.mocked(createJourneyScore).mockReset();
    vi.mocked(createJourneyScore).mockImplementation(() => {
      const score = { depart: vi.fn(), arrive: vi.fn(), stop: vi.fn() };
      scores.push(score);
      return score;
    });
    vi.mocked(speakOnRadio).mockReset();
    vi.mocked(speakOnRadio).mockReturnValue(hush);
    useGameStateStore.getState().applyServerState(manhuntDemoState());
  });
  afterEach(() => {
    act(() => {
      useJourneyStore.getState().finish();
      useRunnerStore.getState().reset();
      useRunnerStore.setState({ muted: false, mix: DEFAULT_MIX, pairingRole: null });
      useCallStore.setState({ joined: false, joining: false, othersInCall: 0 });
      useGameStateStore.getState().reset();
    });
    vi.useRealTimers();
  });

  it('journeyView_onFoot_leavesTheViewFreeAndTheCaptionThere', () => {
    const { container } = render(<JourneyView />);
    board('detective1');
    expect(container.querySelector('.journey-cabin')).not.toBeNull();
    act(() => useJourneyStore.getState().finish());
    act(() =>
      useJourneyStore
        .getState()
        .board({ ride: 'underground', role: 'detective1', destination: BAKER_STREET, secret: false, onFoot: true })
    );
    expect(container.querySelector('.journey-cabin')).toBeNull();
    expect(screen.getByRole('status').textContent).toContain('Baker Street');
  });

  it('journeyView_trainLeavesWithSomebodyOnFoot_isHeardOnceItDoes', () => {
    render(<JourneyView />);
    act(() =>
      useJourneyStore
        .getState()
        .board({ ride: 'underground', role: 'detective1', destination: BAKER_STREET, secret: false, onFoot: true })
    );
    expect(scores[0].depart).not.toHaveBeenCalled();
    act(() => useJourneyStore.getState().setPhase('riding'));
    expect(scores[0].depart).toHaveBeenCalledTimes(1);
    expect(scores[0].arrive).not.toHaveBeenCalled();
  });

  it('journeyView_heardAgainOnceTheTrainHasStopped_staysSilent', () => {
    render(<JourneyView />);
    board('detective1');
    for (const phase of ['riding', 'arriving'] as const) act(() => useJourneyStore.getState().setPhase(phase));
    act(() => useRunnerStore.setState({ muted: true }));
    act(() => useRunnerStore.setState({ muted: false }));
    expect(scores).toHaveLength(1);
    expect(scores[0].stop).toHaveBeenCalledTimes(1);
  });

  it('journeyView_ownRide_namesTheDestinationInWordsAndSpeech', () => {
    render(<JourneyView />);
    board('detective1');
    const caption = screen.getByRole('status').textContent;
    expect(caption).toContain('Baker Street');
    speechTime();
    expect(caption).toContain(vi.mocked(speakOnRadio).mock.lastCall?.[0]);
    expect(createJourneyScore).toHaveBeenCalledWith({
      ride: 'underground',
      theme: 'classic',
      hushed: false,
      onFoot: false,
    });
  });

  it.each(['detective1', 'culprit'] as const)('journeyView_someoneElseMoves_%sSeesAndHearsNothing', (viewer) => {
    useRunnerStore.getState().setIdentity(viewer, 'Me');
    const { container } = render(<JourneyView />);
    act(() => {
      const store = useGameStateStore.getState();
      store.appendMove({ role: viewer === 'culprit' ? 'detective1' : 'culprit', type: 'underground', position: 46 });
      store.setPosition(viewer === 'culprit' ? 'detective1' : 'culprit', 46);
    });
    speechTime();
    expect(container.innerHTML).toBe('');
    expect(createJourneyScore).not.toHaveBeenCalled();
    expect(speakOnRadio).not.toHaveBeenCalled();
  });

  it('journeyView_mrXOnACall_isSilentButStillCaptioned', () => {
    useCallStore.setState({ joined: true });
    render(<JourneyView />);
    board('culprit');
    speechTime();
    expect(createJourneyScore).not.toHaveBeenCalled();
    expect(speakOnRadio).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toContain('Baker Street');
  });

  it('journeyView_mrXPicksUpMidRide_fallsSilentAtOnce', () => {
    render(<JourneyView />);
    board('culprit');
    speechTime();
    expect(speakOnRadio).toHaveBeenCalledTimes(1);
    act(() => useCallStore.setState({ joining: true }));
    expect(scores[0].stop).toHaveBeenCalledTimes(1);
    expect(hush).toHaveBeenCalledTimes(1);
  });

  it('journeyView_mrXWithHisPhonePaired_isSilentWhileTheOtherDeviceMayBeOnTheCall', () => {
    useRunnerStore.setState({ pairingRole: 'controller' });
    useCallStore.setState({ othersInCall: 1 });
    render(<JourneyView />);
    board('culprit');
    expect(createJourneyScore).not.toHaveBeenCalled();
  });

  it('journeyView_detectiveOnACall_keepsTheRideButTalksOverNobody', () => {
    useCallStore.setState({ joined: true });
    render(<JourneyView />);
    board('detective1');
    speechTime();
    expect(createJourneyScore).toHaveBeenCalledTimes(1);
    expect(speakOnRadio).not.toHaveBeenCalled();
  });

  it('journeyView_hiddenTicket_isHushedAndUnspoken', () => {
    render(<JourneyView />);
    board('culprit', 'taxi', true);
    speechTime();
    expect(createJourneyScore).toHaveBeenCalledWith({ ride: 'taxi', theme: 'classic', hushed: true, onFoot: false });
    expect(speakOnRadio).not.toHaveBeenCalled();
  });

  it.each([
    ['classic', 'dispatcher'],
    ['toronto', 'loudspeaker'],
  ] as const)('journeyView_everyRideIn_%s_isReadByIts_%s', (theme, speaker) => {
    useGameStateStore.setState({ theme });
    render(<JourneyView />);
    for (const ride of ['taxi', 'bus', 'underground', 'river'] as const) {
      board('detective1', ride);
      const caption = screen.getByRole('status').textContent;
      speechTime();
      const [text, voice] = vi.mocked(speakOnRadio).mock.lastCall ?? [];
      expect(caption).toContain(text);
      expect(voice).toBe(speaker);
    }
    expect(speakOnRadio).toHaveBeenCalledTimes(4);
  });

  it('journeyView_torontoHiddenTicket_isUnspoken', () => {
    useGameStateStore.setState({ theme: 'toronto' });
    render(<JourneyView />);
    board('culprit', 'underground', true);
    speechTime();
    expect(speakOnRadio).not.toHaveBeenCalled();
  });

  it('journeyView_muted_makesNoSoundAtAll', () => {
    useRunnerStore.setState({ muted: true });
    render(<JourneyView />);
    board('detective1');
    speechTime();
    expect(createJourneyScore).not.toHaveBeenCalled();
    expect(speakOnRadio).not.toHaveBeenCalled();
  });

  it('journeyView_voicesTurnedOff_keepsTheEngineAndTheCaption', () => {
    useRunnerStore.getState().setChannel('voices', { on: false });
    render(<JourneyView />);
    board('detective1');
    speechTime();
    expect(createJourneyScore).toHaveBeenCalledTimes(1);
    expect(speakOnRadio).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).not.toBe('');
  });

  it('journeyView_effectsTurnedOff_keepsOnlyTheVoice', () => {
    useRunnerStore.getState().setChannel('effects', { on: false });
    render(<JourneyView />);
    board('detective1');
    speechTime();
    expect(createJourneyScore).not.toHaveBeenCalled();
    expect(speakOnRadio).toHaveBeenCalledTimes(1);
  });

  it('journeyView_newStreetAppears_brakesThenStopsWithTheRide', () => {
    const { container } = render(<JourneyView />);
    board('detective1', 'bus');
    act(() => useJourneyStore.getState().setPhase('riding'));
    expect(scores[0].arrive).not.toHaveBeenCalled();
    act(() => useJourneyStore.getState().setPhase('arriving'));
    act(() => useJourneyStore.getState().setPhase('alighting'));
    expect(scores[0].arrive).toHaveBeenCalledTimes(1);
    act(() => useJourneyStore.getState().finish());
    expect(scores[0].stop).toHaveBeenCalledTimes(1);
    expect(container.innerHTML).toBe('');
  });

  it.each([false, true])('journeyView_skippedRide_cancelsSpeechEvenIfStarted%s', (started) => {
    render(<JourneyView />);
    board('detective1');
    if (started) speechTime();
    act(() => useJourneyStore.getState().journey?.controller.abort());
    speechTime();
    expect(speakOnRadio).toHaveBeenCalledTimes(started ? 1 : 0);
    if (started) expect(hush).toHaveBeenCalledOnce();
  });

  it('journeyView_lastWordAfterArrival_isStillCutOffByACall', () => {
    render(<JourneyView />);
    board('culprit');
    speechTime();
    act(() => useJourneyStore.getState().finish());
    expect(hush).not.toHaveBeenCalled();
    act(() => useCallStore.setState({ joining: true }));
    expect(hush).toHaveBeenCalledTimes(1);
  });

  it('journeyView_leavingThePageMidRide_silencesEverything', () => {
    const { unmount } = render(<JourneyView />);
    board('detective1');
    speechTime();
    unmount();
    expect(scores[0].stop).toHaveBeenCalledTimes(1);
    expect(hush).toHaveBeenCalledTimes(1);
  });
});

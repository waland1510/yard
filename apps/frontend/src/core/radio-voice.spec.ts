import { speakOnRadio } from './radio-voice';

const voice = (name: string, lang: string, localService = true) => ({ name, lang, localService });
const DANIEL = voice('Daniel', 'en-GB');
const SAMANTHA = voice('Samantha', 'en_US');
const BUBBLES = voice('Bubbles', 'en-US');
const CLARA = voice('Clara', 'en-CA');

const speak = vi.fn();
const cancel = vi.fn();

function onADeviceWith(...voices: ReturnType<typeof voice>[]) {
  vi.stubGlobal('speechSynthesis', { getVoices: () => voices, speak, cancel });
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      constructor(readonly text: string) {}
    }
  );
}

describe('speakOnRadio', () => {
  beforeEach(() => {
    speak.mockClear();
    cancel.mockClear();
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['a Canadian voice', [DANIEL, CLARA], CLARA],
    ['an American one', [DANIEL, BUBBLES, SAMANTHA], SAMANTHA],
    ['the dispatcher before a novelty voice', [BUBBLES, DANIEL], DANIEL],
    ['nobody who would send the line away', [voice('Clara', 'en-CA', false), DANIEL], DANIEL],
  ])('speakOnRadio_loudspeaker_picks %s', (_, voices, chosen) => {
    onADeviceWith(...voices);
    speakOnRadio('Next station, Bay Street.', 'loudspeaker');
    expect(speak.mock.lastCall?.[0]).toMatchObject({ text: 'Next station, Bay Street.', voice: chosen });
  });

  it('speakOnRadio_dispatcher_keepsTheLondonVoice', () => {
    onADeviceWith(CLARA, SAMANTHA, DANIEL);
    speakOnRadio('All units.');
    expect(speak.mock.lastCall?.[0]).toMatchObject({ voice: DANIEL, rate: 1.14 });
  });

  it('speakOnRadio_noVoiceForTheLanguage_staysSilent', () => {
    onADeviceWith(voice('Anna', 'de-DE'));
    speakOnRadio('All units.', 'loudspeaker')();
    expect(speak).not.toHaveBeenCalled();
    expect(cancel).not.toHaveBeenCalled();
  });

  it('speakOnRadio_cutOff_stopsTheVoice', () => {
    onADeviceWith(DANIEL);
    speakOnRadio('All units.')();
    expect(cancel).toHaveBeenCalledOnce();
  });
});

import { wording } from '../i18n/wording';
import { soundLevel } from './sound-levels';

/** Only voices installed on the device: remote ones would send the player's game to a third party. */
function dispatcherVoice(): SpeechSynthesisVoice | undefined {
  const { lang, prefer, avoid } = wording().radio.speech;
  const local = window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.localService && voice.lang.replace('_', '-') === lang);
  return local.find(({ name }) => prefer.test(name) && !avoid.test(name)) ?? local[0];
}

/** Browsers load their voice list on first request, so ask well before the first line is needed. */
export function warmUpRadioVoice(): void {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices();
}

/** Reads a dispatch aloud where the device has a voice for the player's language. Returns a function that cuts it off. */
export function speakOnRadio(text: string): () => void {
  const level = soundLevel('voices');
  if (typeof speechSynthesis === 'undefined' || level === 0) return () => undefined;
  const voice = dispatcherVoice();
  if (!voice) return () => undefined;
  const line = new SpeechSynthesisUtterance(text);
  line.voice = voice;
  line.lang = voice.lang;
  line.rate = 1.14;
  line.pitch = 0.82;
  line.volume = 0.9 * level;
  speechSynthesis.speak(line);
  return () => speechSynthesis.cancel();
}

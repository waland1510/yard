import { language, wording } from '../i18n/wording';
import { soundLevel } from './sound-levels';

export type Speaker = 'dispatcher' | 'loudspeaker' | 'commentator';

const DELIVERY: Record<Speaker, { rate: number; pitch: number }> = {
  commentator: { rate: 1.08, pitch: 0.97 },
  dispatcher: { rate: 1.14, pitch: 0.82 },
  loudspeaker: { rate: 1.04, pitch: 1 },
};

/** Only voices installed on the device: remote ones would send the player's game to a third party. */
const installed = (lang: string | RegExp) =>
  window.speechSynthesis.getVoices().filter((voice) => voice.localService && voice.lang.replace('_', '-').match(lang));

function voiceOf(speaker: Speaker): SpeechSynthesisVoice | undefined {
  const { speech, loudspeaker } = wording().radio;
  const named = ({ lang, prefer, avoid }: typeof speech) =>
    installed(lang).find(({ name }) => prefer.test(name) && !avoid.test(name));
  const preferred = (speaker === 'loudspeaker' && named(loudspeaker)) || named(speech) || installed(speech.lang)[0];
  if (preferred || speaker !== 'commentator') return preferred;
  // Viewers can listen in another regional accent without sending text off the device.
  return installed(new RegExp(`^${language()}(-|$)`, 'i'))[0];
}

export function hasCommentator(): boolean {
  return typeof speechSynthesis !== 'undefined' && !!voiceOf('commentator');
}

/** Browsers load their voice list on first request, so ask well before the first line is needed. */
export function warmUpRadioVoice(): void {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices();
}

/** Reads a line aloud where the device has a voice for the player's language. Returns a function that cuts it off. */
export function speakOnRadio(text: string, speaker: Speaker = 'dispatcher'): () => void {
  const level = soundLevel('voices');
  if (typeof speechSynthesis === 'undefined' || level === 0) return () => undefined;
  const voice = voiceOf(speaker);
  if (!voice) return () => undefined;
  const line = new SpeechSynthesisUtterance(text);
  line.voice = voice;
  line.lang = voice.lang;
  line.rate = DELIVERY[speaker].rate;
  line.pitch = DELIVERY[speaker].pitch;
  line.volume = 0.9 * level;
  speechSynthesis.speak(line);
  return () => speechSynthesis.cancel();
}

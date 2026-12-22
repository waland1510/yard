import { soundLevel } from './sound-levels';

/** Only voices installed on the device: remote ones would send the player's game to a third party. */
function dispatcherVoice(): SpeechSynthesisVoice | undefined {
  const local = window.speechSynthesis.getVoices().filter((v) => v.localService);
  return (
    local.find((v) => v.lang === 'en-GB' && /daniel|george|ryan|male/i.test(v.name) && !/female/i.test(v.name)) ??
    local.find((v) => v.lang.replace('_', '-') === 'en-GB')
  );
}

/** Browsers load their voice list on first request, so ask well before the first line is needed. */
export function warmUpRadioVoice(): void {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices();
}

/** Reads a dispatch aloud where a British voice is installed. Returns a function that cuts it off. */
export function speakOnRadio(text: string): () => void {
  const level = soundLevel('voices');
  if (typeof speechSynthesis === 'undefined' || level === 0) return () => undefined;
  const voice = dispatcherVoice();
  if (!voice) return () => undefined;
  const line = new SpeechSynthesisUtterance(text);
  line.voice = voice;
  line.lang = 'en-GB';
  line.rate = 1.14;
  line.pitch = 0.82;
  line.volume = 0.9 * level;
  speechSynthesis.speak(line);
  return () => speechSynthesis.cancel();
}

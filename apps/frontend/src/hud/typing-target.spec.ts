// @vitest-environment jsdom
import { guardHalfTypedWords, isTypingTarget, letterOf } from './typing-target';

it.each([
  ['m', 'KeyM', 'm'],
  ['M', 'KeyM', 'm'],
  ['m', 'Semicolon', 'm'],
  [',', 'KeyM', ''],
  ['ь', 'KeyM', 'm'],
  ['Щ', 'KeyO', 'o'],
  ['ö', 'Semicolon', ''],
  ['µ', 'KeyM', ''],
  ['Enter', 'Enter', ''],
])('letterOf_%s_on%s_is%s', (key, code, letter) => {
  expect(letterOf({ key, code })).toBe(letter);
});

describe('guardHalfTypedWords', () => {
  let field: HTMLInputElement;
  let stop: () => void;
  const played: string[] = [];
  const onKey = (event: KeyboardEvent) => played.push(event.key);
  const press = (target: EventTarget, key: string, at: number, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    Object.defineProperty(event, 'timeStamp', { value: at });
    return target.dispatchEvent(event);
  };

  beforeEach(() => {
    stop = guardHalfTypedWords();
    window.addEventListener('keydown', onKey);
    field = document.body.appendChild(document.createElement('input'));
    played.length = 0;
  });
  afterEach(() => {
    stop();
    window.removeEventListener('keydown', onKey);
    field.remove();
  });

  it('guardHalfTypedWords_whenTheFieldGoesAwayMidWord_keepsTheRestFromTheGame', () => {
    expect(press(field, 'M', 0)).toBe(true);
    field.remove();
    expect(press(document.body, 'm', 400)).toBe(false);
    expect(press(document.body, ' ', 1300)).toBe(false);
    expect(press(document.body, 'Enter', 2200)).toBe(false);
    expect(played).toEqual(['M']);
    expect(press(document.body, 'm', 2300)).toBe(true);
  });

  it('guardHalfTypedWords_forAKeyThatIsHeldDown_letsItThroughAfterAMoment', () => {
    press(field, 'M', 0);
    expect(press(document.body, 'w', 900)).toBe(false);
    expect(press(document.body, 'w', 1400, { repeat: true })).toBe(false);
    expect(press(document.body, 'w', 1950, { repeat: true })).toBe(true);
  });

  it.each(['Enter', 'Escape', 'Tab'])('guardHalfTypedWords_afterAWordEndedWith%s_letsTheNextKeyThrough', (key) => {
    press(field, 'M', 0);
    press(field, key, 100);
    expect(press(document.body, 'm', 200)).toBe(true);
  });

  it('guardHalfTypedWords_afterAPauseOrAClickOrForACommand_letsTheKeyThrough', () => {
    press(field, 'M', 0);
    expect(press(document.body, 'r', 100, { metaKey: true })).toBe(true);
    expect(press(document.body, 'm', 1100)).toBe(true);
    press(field, 'M', 2000);
    window.dispatchEvent(new Event('pointerdown'));
    expect(press(document.body, 'm', 2100)).toBe(true);
  });

  it('isTypingTarget_forTheButtonsOfAForm_countsThemIn', () => {
    const form = document.body.appendChild(document.createElement('form'));
    expect(isTypingTarget(form.appendChild(document.createElement('button')))).toBe(true);
    expect(isTypingTarget(document.body.appendChild(document.createElement('button')))).toBe(false);
  });
});

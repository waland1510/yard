import type { RoleType } from '@yard/shared-utils';
import { fill } from '../i18n/grammar';
import { wording } from '../i18n/wording';
import { characterPerson, gendersOf } from './cast';
import type { ChaseStory } from './chase-story';
import type { Exchange, Show } from './radio-lines';
import { seedOf } from './scorecard';
import type { Theme } from './theme-registry';

const QUESTIONS = 2;
/** Far enough apart that two questions are never the same one. */
const STRIDE = 3;

export type LiveEnding =
  { kind: 'sofa'; guest: RoleType; interview: readonly Exchange[] } | { kind: 'stand-by'; title: string; note: string };

/**
 * How the broadcast ends: with whoever caught him on the sofa, or with an apology if nobody did. The guest goes
 * by the character's name, as on the radio, because the lines need to know a "he" from a "she".
 */
export function liveEnding({ legs, captor, finalNode }: ChaseStory, theme: Theme, show: Show): LiveEnding {
  const seed = seedOf(legs.map(({ to }) => to));
  const { sofa, standBy } = show;
  if (!captor) return { kind: 'stand-by', title: standBy.title, note: standBy.notes[seed % standBy.notes.length] };
  const facts = { theme: theme.id, mate: characterPerson(theme, captor), stop: { node: finalNode, theme: theme.id } };
  const words = wording().radio.words(facts);
  const genders = gendersOf(theme.id, { x: 'culprit', mate: captor });
  const interview = Array.from({ length: QUESTIONS }, (_, i) => {
    const [question, answer] = sofa[(seed + i * STRIDE) % sofa.length];
    return [fill(question, words, genders), fill(answer, words, genders)] as const;
  });
  return { kind: 'sofa', guest: captor, interview };
}

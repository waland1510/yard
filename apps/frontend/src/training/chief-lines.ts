import { wording } from '../i18n/wording';
import type { RideLesson, Verdict } from './first-case';

const t = wording().training;

export const CHIEF = t.chief;
export const COLLEAGUES = t.colleagues;
export const WELCOME = t.welcome;
export const BRIEFING = t.briefing;
export const PRAISE = t.praise;
export const TIP_OFFS = t.tipOffs;

/** Wrong moves before the Chief gives the answer away. */
export const PATIENCE = 2;

export function nudgeFor(
  lesson: RideLesson,
  node: number,
  verdict: Extract<Verdict, { ok: false }>,
  misses: number
): string {
  const local = t.wrongStop[lesson].at?.[node];
  const hint = misses >= PATIENCE ? ` ${t.hints[lesson]}` : '';
  switch (verdict.because) {
    case 'here':
      return t.alreadyThere + hint;
    case 'taken':
      return t.taken + hint;
    case 'too-far':
      return t.tooFar[misses % t.tooFar.length] + hint;
    case 'wrong-ride':
      return (local ?? t.wrongRide[lesson][verdict.ride] ?? t.wrongStop[lesson].any) + hint;
    case 'wrong-stop':
      return (local ?? t.wrongStop[lesson].any) + hint;
  }
}

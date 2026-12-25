import { wording } from '../i18n/wording';
import type { ChaseStory } from './chase-story';

export const TOP_SCORE = 12;

export interface Judgement {
  judge: string;
  remark: string;
}

export interface Scorecard {
  score: number;
  judgements: readonly Judgement[];
}

/** From 1 to 12, like a private session in front of the Gamemakers. Half is for lasting, the rest for style. */
export function scoreOf({ legs, captor, closeCall, rules }: ChaseStory): number {
  const lasted = Math.round((Math.min(legs.length, rules.rounds) / rules.rounds) * 6);
  const style = [
    captor === null,
    captor === null,
    closeCall !== null && legs[closeCall].gap === 1,
    legs.some(({ double }) => double),
    legs.some(({ secret }) => secret),
    new Set(legs.map(({ transport }) => transport)).size >= 3,
  ];
  return Math.min(TOP_SCORE, Math.max(1, lasted + style.filter(Boolean).length));
}

/** The same chase always gets the same verdict, whoever's screen it is on. */
export const seedOf = (route: readonly number[]) => route.reduce((sum, node) => (Math.imul(sum, 31) + node) >>> 0, 17);

export function judge(story: ChaseStory): Scorecard {
  const seed = seedOf(story.legs.map(({ to }) => to));
  const { judges } = wording().keepsake;
  const judgements = [judges.seneca, judges.effie, judges.claudius].map(({ name, remarks }, i) => ({
    judge: name,
    remark: remarks[(seed >>> (i * 5)) % remarks.length],
  }));
  return { score: scoreOf(story), judgements };
}

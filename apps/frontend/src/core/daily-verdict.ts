import { wording } from '../i18n/wording';

const { caught: CAUGHT, escaped: ESCAPED } = wording().daily.verdicts;

/** Takes no clue about the case itself, so that a shared verdict cannot give one away. */
export function verdictLine(caseNumber: number, caught: boolean, raids: number): string {
  const lines = caught ? CAUGHT[Math.min(raids, CAUGHT.length) - 1] : ESCAPED;
  return lines[caseNumber % lines.length];
}

import { wording } from '../i18n/wording';
import { type DailyCase, PRACTICE_FROM, RAIDS, stopsBetween, type Ticket } from './daily-case';
import { verdictLine } from './daily-verdict';

const TICKET_ICON: Record<Ticket, string> = { taxi: '🚕', bus: '🚌', underground: '🚇', secret: '⬛' };

function heatIcon(stops: number): string {
  if (stops === 0) return '🎯';
  if (stops === 1) return '🟩';
  if (stops === 2) return '🟨';
  return stops === 3 ? '🟧' : '🟥';
}

export function shareText(dailyCase: DailyCase, raids: readonly number[], streak: number, url: string): string {
  const caught = raids.includes(dailyCase.hideout);
  const { share } = wording().daily;
  const title = share.title(dailyCase.number >= PRACTICE_FROM ? null : dailyCase.number);
  const lines = [
    `${title}: ${caught ? share.caught(raids.length, Math.max(RAIDS, raids.length)) : share.escaped}`,
    dailyCase.tickets.map((ticket) => TICKET_ICON[ticket]).join(''),
    raids.map((raid) => heatIcon(stopsBetween(raid, dailyCase.hideout))).join(''),
  ];
  if (caught && streak > 1) lines.push(share.streak(streak));
  lines.push(url);
  return lines.join('\n');
}

export interface EvidenceCopy {
  caseName: string;
  caught: boolean;
  outcome: string;
  verdict: string;
  streak: string | null;
  dare: string;
  address: string;
}

export function evidenceCopy(
  dailyCase: DailyCase,
  raids: readonly number[],
  streak: number,
  url: string
): EvidenceCopy {
  const { evidence } = wording().daily;
  const caught = raids.includes(dailyCase.hideout);
  return {
    caseName: evidence.caseName(dailyCase.number >= PRACTICE_FROM ? null : dailyCase.number),
    caught,
    outcome: caught ? evidence.caught(raids.length) : evidence.escaped,
    verdict: verdictLine(dailyCase.number, caught, raids.length),
    streak: caught && streak > 0 ? evidence.streak(streak) : null,
    dare: evidence.dare,
    address: url.replace(/^https?:\/\//, ''),
  };
}

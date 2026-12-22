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
  const title = dailyCase.number >= PRACTICE_FROM ? 'Mr. X practice case' : `Daily Mr. X No. ${dailyCase.number}`;
  const lines = [
    `${title}: ${caught ? `caught him in ${raids.length}/${Math.max(RAIDS, raids.length)}` : 'he got away'}`,
    dailyCase.tickets.map((ticket) => TICKET_ICON[ticket]).join(''),
    raids.map((raid) => heatIcon(stopsBetween(raid, dailyCase.hideout))).join(''),
  ];
  if (caught && streak > 1) lines.push(`${streak} days running`);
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
  const caught = raids.includes(dailyCase.hideout);
  return {
    caseName: dailyCase.number >= PRACTICE_FROM ? 'Practice case' : `Case No. ${dailyCase.number}`,
    caught,
    outcome: caught ? `Got him in ${raids.length === 1 ? '1 raid' : `${raids.length} raids`}` : 'He got away',
    verdict: verdictLine(dailyCase.number, caught, raids.length),
    streak: caught && streak > 0 ? (streak === 1 ? 'Day one of a new streak' : `${streak} days running`) : null,
    dare: 'Can you catch him?',
    address: url.replace(/^https?:\/\//, ''),
  };
}

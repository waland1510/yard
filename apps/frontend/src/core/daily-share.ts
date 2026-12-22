import { type DailyCase, PRACTICE_FROM, RAIDS, stopsBetween, type Ticket } from './daily-case';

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
    `${title}: ${caught ? `caught him in ${raids.length}/${RAIDS}` : 'he got away'}`,
    dailyCase.tickets.map((ticket) => TICKET_ICON[ticket]).join(''),
    raids.map((raid) => heatIcon(stopsBetween(raid, dailyCase.hideout))).join(''),
  ];
  if (caught && streak > 1) lines.push(`${streak} days running`);
  lines.push(url);
  return lines.join('\n');
}

import type { OrderSide } from './weekly-orders';

const OPENINGS = [
  'Three jobs for you this week. Read them, do them, then eat this letter. I had it printed on rice paper.',
  'My office leaks, so your orders come by post. Three of them. The brown ring is tea.',
  'Mr. X is up to something. So are you, if anyone asks. Here’s what.',
  'The Commissioner wants results. I want a sandwich. You see to the results.',
  'Dobbs volunteered you for this. He pointed at you and ran.',
  'Everyone at the Yard has the same three orders. Only one of you will read this far.',
  'I’ve sealed this with wax, so only a trained detective could get in. Well done.',
  'New week, new orders. The last lot are behind the radiator, if you’re interested.',
] as const;

const POSTSCRIPTS = [
  'P.S. Yes, one of these has you playing Mr. X. To catch a rat, you must think like a rat. Mind the drains.',
  'P.S. Do not feed the pigeon on my windowsill. He’s undercover.',
  'P.S. If you’re caught, I’ve never met you. If you win, I taught you everything.',
  'P.S. Pike says it can’t be done. Pike says that about stairs.',
  'P.S. Finish all three and I’ll put my seal on it. It’s a good seal. It cost a fortune.',
] as const;

const SIGN_OFFS = [
  'All three? In one week? I’ve told everyone it was my idea.',
  'Three for three. I stood up when I heard. Then I sat down again.',
  'The whole letter, done. Here’s my seal. Don’t get it warm.',
  'All present and correct. I may have shed a tear. It was dusty.',
] as const;

const ADDRESSED: Record<OrderSide, string> = {
  fugitive: 'As Mr. X',
  detective: 'As a detective',
  either: 'On either side',
};

const turn = <T>(lines: readonly T[], week: number) => lines[(week - 1) % lines.length];

export const openingFor = (week: number): string => turn(OPENINGS, week);
export const postscriptFor = (week: number): string => turn(POSTSCRIPTS, week);
export const signOffFor = (week: number): string => turn(SIGN_OFFS, week);
export const addressedTo = (side: OrderSide): string => ADDRESSED[side];

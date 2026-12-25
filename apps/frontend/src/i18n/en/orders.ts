import type { OrderSide } from '../../core/weekly-orders';
import type { Emblem } from '../../core/weekly-seals';

/** `praise` is Mudge, on hearing it has been done. */
const jobs = {
  'smile-please': {
    name: 'Smile, Please',
    task: 'Be seen at Westminster, and still get away.',
    praise: 'Seen right outside Parliament. Nobody there noticed, naturally.',
  },
  'nothing-to-declare': {
    name: 'Nothing to Declare',
    task: 'Get away without using a single secret ticket.',
    praise: 'Not one secret ticket? I didn’t know you had it in you. That worries me.',
  },
  'now-you-see-me': {
    name: 'Now You See Me',
    task: 'Start a double move on a round when you’re seen, and get away.',
    praise: 'I had you in my sights. I blinked. I shan’t blink again.',
  },
  'yours-sincerely': {
    name: 'Yours Sincerely',
    task: 'Leave all three calling cards, and have two of them found.',
    praise: 'Two cards on my desk by lunch. Lovely handwriting. No manners.',
  },
  'one-at-a-time': {
    name: 'One at a Time',
    task: 'Get away without using a double move.',
    praise: 'One step at a time, like a gentleman. A gentleman I’m going to arrest.',
  },
  'scene-of-the-crime': {
    name: 'The Scene of the Crime',
    task: 'Go back to a stop where you were seen, and still get away.',
    praise: 'They always come back. I’ve said so for years. I was at lunch.',
  },
  'sea-legs': {
    name: 'Sea Legs',
    task: 'Take the ferry twice in one game.',
    praise: 'Twice across the Thames. I get queasy in the bath.',
  },
  'who-goes-there': {
    name: 'Who Goes There?',
    task: 'In a full game, use secret tickets three moves running, and get away.',
    praise: 'Three secret tickets in a row. My map is now one large question mark.',
  },
  'the-full-set': {
    name: 'The Full Set',
    task: 'Ride a taxi, a bus, the Tube and a ferry in one game, and get away.',
    praise: 'Taxi, bus, Tube and boat. You missed the penny-farthing.',
  },
  'one-for-the-album': {
    name: 'One for the Album',
    task: 'Be seen at two different famous places, and still get away.',
    praise: 'Charming holiday snaps. Do send the ones from prison.',
  },
  'afternoon-tea': {
    name: 'Afternoon Tea',
    task: 'Stop at Buckingham Palace and at Baker Street in one game, and get away.',
    praise: 'Tea at the Palace, then a biscuit at 221B. Nobody thought to invite me.',
  },
  'no-buses-tonight': {
    name: 'No Buses Tonight',
    task: 'Win with an arrest at a bus stop.',
    praise: 'Nicked at a bus stop. He’d been waiting twenty minutes. So had the bus.',
  },
  'the-stakeout': {
    name: 'The Stakeout',
    task: 'Be at an Underground station every time he’s seen, and win.',
    praise: 'At a station every single time. That’s not luck. That’s a flask and a good coat.',
  },
  'report-to-the-yard': {
    name: 'Report to the Yard',
    task: 'Call in at Westminster during the chase, and win.',
    praise: 'Good of you to drop in. You left with my biscuits. We’ll discuss it.',
  },
  'in-his-footsteps': {
    name: 'In His Footsteps',
    task: 'Stand on two stops he’s already used, and win.',
    praise: 'You followed him step by step. My knees ache just hearing it.',
  },
  'no-third-photograph': {
    name: 'No Third Photograph',
    task: 'Win before he’s been seen three times.',
    praise: 'Caught before his third photograph. The newspapers are livid.',
  },
  'fresh-ground': {
    name: 'Fresh Ground',
    task: 'Win without ever stopping at the same stop twice.',
    praise: 'Never the same stop twice. The last fellow went round Holborn for a week.',
  },
  'exact-change': {
    name: 'Exact Change',
    task: 'Win, with a bus as your very last ride.',
    praise: 'You turned up to an arrest on the number 24. It’s never been so punctual.',
  },
  'going-underground': {
    name: 'Going Underground',
    task: 'Ride the Tube three times, and win.',
    praise: 'Three trips on the Tube. You smell of brake dust and victory.',
  },
  'nowhere-to-run': {
    name: 'Nowhere to Run',
    task: 'Win with a second detective just one stop away.',
    praise: 'One to grab him and one to hold his coat. That’s teamwork, that is.',
  },
  'skates-on': {
    name: 'Skates On',
    task: 'Stop at Somerset House for the ice rink, and win.',
    praise: 'A triple spin, I’m told. I went once. They had to fetch a crane.',
  },
  'fresh-air': {
    name: 'Fresh Air',
    task: 'Win without riding the Tube.',
    praise: 'Not one Tube ride. You’ll have seen the sky. What’s it like?',
  },
  'they-come-in-threes': {
    name: 'They Come in Threes',
    task: 'Catch three buses in a row, and win.',
    praise: 'Three buses, one after another. I’ve been waiting for one since March.',
  },
  'out-of-this-world': {
    name: 'Out of This World',
    task: 'Win a game in the Harry Potter or the Barbie world.',
    praise: 'Outside my jurisdiction, that. I’ll have to fill in the pink form.',
  },
  'camera-shy': {
    name: 'Camera Shy',
    task: 'Win without stopping at a single famous place.',
    praise: 'All that London and not one postcard. My sister will be so disappointed.',
  },
  'a-bit-of-everything': {
    name: 'A Bit of Everything',
    task: 'Take a taxi, a bus and the Tube in three moves running, and win.',
    praise: 'Taxi, bus, Tube, bang, bang, bang. Your expenses form is a work of art.',
  },
  'table-for-one': {
    name: 'Table for One',
    task: 'Stop in Chinatown for dumplings, and win.',
    praise: 'You brought me one dumpling. I’ve entered it as evidence. I’ve eaten the evidence.',
  },
  'missed-the-bus': {
    name: 'Missed the Bus',
    task: 'Win without catching a single bus.',
    praise: 'Not one bus. The drivers have written in. They miss you.',
  },
  'the-scenic-route': {
    name: 'The Scenic Route',
    task: 'Stop at four different famous places, and win.',
    praise: 'Four sights and a win. I sent you to work, not on holiday.',
  },
  elementary: {
    name: 'Elementary',
    task: 'Stop at Baker Street, and win.',
    praise: 'You asked at 221B for help? We do not speak of 221B.',
  },
};

/** One a week, in turn. Mudge writes them himself. */
const openings = [
  'Three jobs for you this week. Read them, do them, then eat this letter. I had it printed on rice paper.',
  'My office leaks, so your orders come by post. Three of them. The brown ring is tea.',
  'Mr. X is up to something. So are you, if anyone asks. Here’s what.',
  'The Commissioner wants results. I want a sandwich. You see to the results.',
  'Trifle volunteered you for this. He pointed at you and ran.',
  'Everyone at the Yard has the same three orders. Only one of you will read this far.',
  'I’ve sealed this with wax, so only a trained detective could get in. Well done.',
  'New week, new orders. The last lot are behind the radiator, if you’re interested.',
];

const postscripts = [
  'P.S. Yes, one of these has you playing Mr. X. To catch a rat, you must think like a rat. Mind the drains.',
  'P.S. Do not feed the pigeon on my windowsill. He’s undercover.',
  'P.S. If you’re caught, I’ve never met you. If you win, I taught you everything.',
  'P.S. Docket says it’s against regulations. Docket says that about stairs.',
  'P.S. Finish all three and I’ll put my seal on it. It’s a good seal. It cost a fortune.',
];

const signOffs = [
  'All three? In one week? I’ve told everyone it was my idea.',
  'Three for three. I stood up when I heard. Then I sat down again.',
  'The whole letter, done. Here’s my seal. Don’t get it warm.',
  'All present and correct. I may have shed a tear. It was dusty.',
];

const addressed: Record<OrderSide, string> = {
  fugitive: 'As Mr. X',
  detective: 'As a detective',
  either: 'On either side',
};

const seals: Record<Emblem, string> = {
  umbrella: 'The Umbrella',
  bowler: 'The Bowler Hat',
  teapot: 'The Teapot',
  magnifier: 'The Magnifying Glass',
  pigeon: 'The Pigeon',
  whistle: 'The Whistle',
  key: 'The Skeleton Key',
  helmet: 'The Custodian Helmet',
};

/** "21 to 27 December", naming both months when the week has two. */
function dates(from: Date, to: Date): string {
  const month = (date: Date) => date.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
  const start = month(from) === month(to) ? '' : ` ${month(from)}`;
  return `${from.getUTCDate()}${start} to ${to.getUTCDate()} ${month(to)}`;
}

/** Around the list of orders, in the message a player shares. */
const share = {
  title: (week: number, count: number) => `Sealed orders, week ${week}: all ${count} done 🏅`,
  dare: 'Can you follow orders?',
};

/** On the title screen, beside the envelope. */
const envelope = {
  name: 'Sealed orders',
  fresh: 'New this week',
  progress: (done: number, of: number) => `${done} of ${of} done`,
  complete: 'All done',
  breakSeal: 'Break the seal',
  later: 'Leave it for later',
};

const playAs: Record<OrderSide, string> = {
  fugitive: 'Play as Mr. X',
  detective: 'Play as a detective',
  either: 'Play on either side',
};

/** Days count today, so 1 is the last. Once every order is done, it says when the next letter comes. */
function daysLeft(days: number, complete: boolean): string {
  if (complete) return days === 1 ? 'New orders tomorrow' : `New orders in ${days} days`;
  return days === 1 ? 'Last day' : `${days} days left`;
}

const letter = {
  from: 'From Chief Inspector Mudge',
  title: 'Your orders',
  /** `during` comes from `dates` above. */
  week: (week: number, during: string) => `Week ${week}: ${during}`,
  close: 'Put the letter away',
  done: 'Done',
  /** A small button beside each order: about 7 letters. `playLabel` is the same button read aloud. */
  play: 'Play',
  playLabel: (side: OrderSide, order: string) => `${playAs[side]}: ${order}`,
  /** `strong` is in bold. */
  earned: (seal: Emblem) => ({ before: 'You’ve earned ', strong: seals[seal], after: '. It’s in your file.' }),
  /** In handwriting at the foot of the letter. */
  signature: 'Mudge',
  daysLeft,
};

/** In the player's file, where the seals are kept. */
const shelf = {
  title: (count: number) => `Mudge’s seals: ${count}`,
  waiting: 'Finish this week’s three sealed orders to earn it.',
  week: (week: number) => `Week ${week}`,
};

export const orders = {
  jobs,
  openings,
  postscripts,
  signOffs,
  addressed,
  seals,
  dates,
  share,
  envelope,
  letter,
  shelf,
};

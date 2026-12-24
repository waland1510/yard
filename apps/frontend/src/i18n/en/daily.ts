import type { Stop } from '../facts';
import { nameOf } from './places';

/** What passers-by saw. Each is a clue the player reasons from, so it has to be as exact as it is chatty. */
const witness = {
  north: (of: Stop) => `He’s north of ${nameOf(of)}. I’d swear to it.`,
  south: (of: Stop) => `He’s south of ${nameOf(of)}. I’d swear to it.`,
  east: (of: Stop) => `He ended up east of ${nameOf(of)}.`,
  west: (of: Stop) => `He ended up west of ${nameOf(of)}.`,
  nearRiver: 'You could smell the river from there.',
  farFromRiver: 'Nowhere near the river, that one.',
  station: 'I heard a train under the pavement. It’s an Underground stop.',
  busStop: 'He was stood right by a bus stop.',
  taxisOnly: 'No buses down that street. Taxis only.',
  nearest: (landmark: Stop) => `The nearest place you’d know is ${nameOf(landmark)}.`,
};

/** `caught` goes by how many raids it took: one, two, then three or more. */
const verdicts = {
  caught: [
    [
      'Sherlock would be jealous.',
      'One door, one Mr. X. Show-off.',
      'He hadn’t even taken his hat off.',
      'The Chief wants to know how you did that.',
    ],
    [
      'Watson would write this one up.',
      'Wrong door, right detective.',
      'He was halfway out of the window.',
      'Very tidy. The tea is on the Yard.',
    ],
    [
      'Lestrade would call that a triumph.',
      'Cutting it fine, detective.',
      'Third time lucky. We won’t tell the Chief.',
      'The report will say it was all part of the plan.',
    ],
  ],
  escaped: [
    'He waved at you from the bus.',
    'He sends his regards, and a postcard.',
    'The Chief would like a word. Bring your badge.',
    'You were very thorough. In the wrong places.',
  ],
};

const days = (count: number) => `${count} days running`;

/** `number` is null for a practice case. */
const share = {
  title: (number: number | null) => (number === null ? 'Mr. X practice case' : `Daily Mr. X No. ${number}`),
  caught: (raids: number, of: number) => `caught him in ${raids}/${of}`,
  escaped: 'he got away',
  streak: days,
};

/** The picture a player shares. */
const evidence = {
  caseName: (number: number | null) => (number === null ? 'Practice case' : `Case No. ${number}`),
  caught: (raids: number) => `Got him in ${raids} ${raids === 1 ? 'raid' : 'raids'}`,
  escaped: 'He got away',
  streak: (count: number) => (count === 1 ? 'Day one of a new streak' : days(count)),
  dare: 'Can you catch him?',
  /** Stamped across the picture in capitals: about 9 letters. */
  stamp: { caught: 'Caught', escaped: 'Escaped' },
};

/** "December 2026" */
const month = (date: Date) => date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export const daily = { witness, verdicts, share, evidence, month };

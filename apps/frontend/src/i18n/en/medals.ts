import type { GameLength } from '@yard/shared-utils';

type Lengths = Record<GameLength, number>;

/**
 * `how` is how to earn it, `story` the line engraved under the medal, and `drawing` what the
 * picture shows, for anyone who can't see it.
 */
export const medals = {
  'gone-by-morning': {
    name: 'Gone by Morning',
    how: 'Get away as the fugitive',
    story: 'The sun came up at 6:42. It has agreed to say nothing.',
    drawing: 'The rising sun raises an eyebrow at a figure tiptoeing over the rooftops with a suitcase',
  },
  'close-shave': {
    name: 'Close Shave',
    how: 'Get away after a detective was one stop behind',
    story: 'They missed you by a whisker. The whisker was less lucky.',
    drawing: 'A razor misses the face and takes the end off a splendid moustache',
  },
  ghost: {
    name: 'The Ghost',
    how: 'Get away without a detective ever being one stop behind',
    story: 'Witnesses describe a hat, a coat and lovely manners.',
    drawing: 'A hat, spectacles and a coat greet you politely with nobody inside them',
  },
  'double-trouble': {
    name: 'Double Trouble',
    how: 'Use both double moves in one game, or use a quick game’s only one and get away',
    story: 'One went left, one went right. Both of them were you.',
    drawing: 'Two identical fugitives eye each other, one behind a false moustache',
  },
  'river-rat': {
    name: 'River Rat',
    how: 'Slip away on the ferry',
    story: 'No ticket, no wake and no forwarding address.',
    drawing: 'A rat in a captain’s cap sails by moonlight, waving a hankie with its tail',
  },
  'grand-tour': {
    name: 'The Grand Tour',
    how: ({ full, quick }: Lengths) => `Visit ${full} famous places in one game, or ${quick} in a quick one`,
    story: 'You saw all the sights. None of them saw you.',
    drawing: 'Two eyes peep out of a suitcase covered in stickers, on a big wheel',
  },
  gotcha: {
    name: 'Gotcha!',
    how: 'Make the arrest yourself',
    story: 'The hat came quietly. The rest of him complained all the way.',
    drawing: 'A startled fugitive in a top hat holds up both hands, handcuffed',
  },
  'team-effort': {
    name: 'Team Effort',
    how: 'Be on the squad when a teammate makes the arrest, or when you corner the fugitive together',
    story: 'One very tall detective made the arrest. Please don’t undo the coat.',
    drawing: 'Three detectives stand on each other’s shoulders inside one long coat',
  },
  'quick-work': {
    name: 'Quick Work',
    how: ({ full, quick }: Lengths) => `Catch the fugitive within ${full} rounds, or ${quick} in a quick game`,
    story: 'Case opened, case closed, and the tea is still too hot to drink.',
    drawing: 'A cup of tea on a stopwatch, its steam shaped like a bolt of lightning',
  },
  'eleventh-hour': {
    name: 'The Eleventh Hour',
    how: ({ full, quick }: Lengths) => `Catch the fugitive in round ${full} or later, or ${quick} in a quick game`,
    story: 'Everyone else had gone to bed. So, very nearly, had the clock.',
    drawing: 'An alarm clock in a nightcap yawns at eleven, with one eye still open',
  },
  'hot-on-the-trail': {
    name: 'Hot on the Trail',
    how: (times: number) => `Be one stop behind ${times} times in one game`,
    story: 'The footprints were still warm. So was the nose.',
    drawing: 'A bloodhound in a deerstalker, its nose glowing red hot',
  },
  'picture-postcard': {
    name: 'Picture Postcard',
    how: 'Catch the fugitive at a famous place',
    story: 'A perfect view of the arrest. The pigeon has asked for copies.',
    drawing: 'A postage stamp of Tower Bridge, spoiled by a very large pigeon',
  },
  'sharp-eye': {
    name: 'Sharp Eye',
    how: 'Solve today’s case with your first raid',
    story: 'One look, one raid, one very surprised fugitive.',
    drawing: 'A magnifying glass over an enormous eye with a target for an iris',
  },
  'on-the-case': {
    name: 'On the Case',
    how: 'Solve the daily case three days running',
    story: 'Three days running. The calendar would like to sit down now.',
    drawing: 'A calendar showing the number three sprints along in red shoes',
  },
};

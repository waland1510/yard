export interface MedalLore {
  /** The line engraved under the medal. */
  story: string;
  /** What the drawing shows, for anyone who can't see it. */
  drawing: string;
}

const LORE = new Map<string, MedalLore>([
  [
    'gone-by-morning',
    {
      story: 'The sun came up at 6:42. It has agreed to say nothing.',
      drawing: 'The rising sun raises an eyebrow at a figure tiptoeing over the rooftops with a suitcase',
    },
  ],
  [
    'close-shave',
    {
      story: 'They missed you by a whisker. The whisker was less lucky.',
      drawing: 'A razor misses the face and takes the end off a splendid moustache',
    },
  ],
  [
    'ghost',
    {
      story: 'Witnesses describe a hat, a coat and lovely manners.',
      drawing: 'A hat, spectacles and a coat greet you politely with nobody inside them',
    },
  ],
  [
    'double-trouble',
    {
      story: 'One went left, one went right. Both of them were you.',
      drawing: 'Two identical fugitives eye each other, one behind a false moustache',
    },
  ],
  [
    'river-rat',
    {
      story: 'No ticket, no wake and no forwarding address.',
      drawing: 'A rat in a captain’s cap sails by moonlight, waving a hankie with its tail',
    },
  ],
  [
    'grand-tour',
    {
      story: 'You saw all the sights. None of them saw you.',
      drawing: 'Two eyes peep out of a suitcase covered in stickers, on a big wheel',
    },
  ],
  [
    'gotcha',
    {
      story: 'The hat came quietly. The rest of him complained all the way.',
      drawing: 'A startled fugitive in a top hat holds up both hands, handcuffed',
    },
  ],
  [
    'team-effort',
    {
      story: 'One very tall detective made the arrest. Please don’t undo the coat.',
      drawing: 'Three detectives stand on each other’s shoulders inside one long coat',
    },
  ],
  [
    'quick-work',
    {
      story: 'Case opened, case closed, and the tea is still too hot to drink.',
      drawing: 'A cup of tea on a stopwatch, its steam shaped like a bolt of lightning',
    },
  ],
  [
    'eleventh-hour',
    {
      story: 'Everyone else had gone to bed. So, very nearly, had the clock.',
      drawing: 'An alarm clock in a nightcap yawns at eleven, with one eye still open',
    },
  ],
  [
    'hot-on-the-trail',
    {
      story: 'The footprints were still warm. So was the nose.',
      drawing: 'A bloodhound in a deerstalker, its nose glowing red hot',
    },
  ],
  [
    'picture-postcard',
    {
      story: 'A perfect view of the arrest. The pigeon has asked for copies.',
      drawing: 'A postage stamp of Tower Bridge, spoiled by a very large pigeon',
    },
  ],
  [
    'sharp-eye',
    {
      story: 'One look, one raid, one very surprised fugitive.',
      drawing: 'A magnifying glass over an enormous eye with a target for an iris',
    },
  ],
  [
    'on-the-case',
    {
      story: 'Three days running. The calendar would like to sit down now.',
      drawing: 'A calendar showing the number three sprints along in red shoes',
    },
  ],
]);

export function medalLore(id: string): MedalLore | undefined {
  return LORE.get(id);
}

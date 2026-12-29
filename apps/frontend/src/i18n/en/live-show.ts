import * as at from '../../core/landmark-nodes';
import type { Exchange, Show, ShowScript } from '../../core/radio-lines';

/**
 * In the Hunger Games world the President has slipped out of his own mansion, and the Capitol's own
 * channel has to cover the hunt live. Two presenters talk instead of the detectives. Caesar opens and
 * adores everything, the President most of all; Claudius answers and has read the rules. Up to 95
 * letters each.
 */
const script: ShowScript = {
  opening: [
    ['Welcome, welcome! The President is out, and I am wearing two thousand tiny lights!', 'One has gone out.'],
    ['Good evening, Panem! Who’s excited?', 'It is mandatory, Caesar. Everybody is excited.'],
    ['And he’s off! Out of his own front door!', 'He left by the one marked ‘Exit’. Very advanced.'],
    ['Panem, the chase begins on my signal!', 'It began while you were waving.'],
    ['All eyes on the palace gates!', 'Especially the guard who just opened them.'],
    ['Can you feel that electric atmosphere?', 'Your jacket is plugged into my chair.'],
  ],
  taxi: [
    ['A chariot! And only slightly on fire!', 'The legal limit is ‘slightly’.'],
    ['Look at those horses go!', 'They are being paid in sugar lumps, which is more than I am.'],
    ['The white suit! The flames! The drama!', 'The cleaning bill.'],
    ['He’s taken a chariot, ladies and gentlemen!', 'Without indicating. I’ve made a note.'],
    ['One horse is gaining on the other!', 'They’re attached to the same chariot.'],
  ],
  bus: [
    ['A hovercraft! Smooth, silent, silver!', 'Eleven minutes late.'],
    ['He’s up, up and away!', 'Two metres up. It’s in the leaflet.'],
    ['Do they serve drinks on those?', 'They serve one drink. It is hovering.'],
    ['The President, on public transport!', 'He has asked for it to be less public.'],
    ['What a beautiful aerial shot!', 'That’s the underside of the hovercraft.'],
  ],
  underground: [
    ['The Tribute Train! Two hundred miles an hour!', 'And still no seat facing forwards.'],
    ['They have a dining car. With mahogany!', 'Somebody has already stabbed the table.'],
    ['Straight into the tunnel, with style!', 'And with a bread roll. The buffet has reported it.'],
    ['Next stop, glory!', 'Next stop, wherever it says. It’s a train.'],
    ['Can we get a camera on that train?', 'We did. It’s in the next district now.'],
  ],
  streak: [
    ['{Ride} again! That’s {n} in a row!', 'One more and he gets a free sandwich.'],
    ['{N} times running! He’s found his signature move!', 'He has found the one ticket machine that works.'],
    ['{Ride}, {ride}, {ride}! I love a theme!', 'I love a timetable. We are different people.'],
    ['Again! Is it strategy? Is it love?', 'It’s {ride}. It’s {n} times. It’s a loyalty card.'],
  ],
  secret: [
    ['A silver parachute! Somebody out there adores him!', 'Somebody out there has a tax write-off.'],
    ['A gift from a sponsor! What’s inside?', 'The rules forbid me to say. It’s soup.'],
    ['He’s vanished! Pure mystery! Where’s our camera?', 'Following a goose. There was a very good goose.'],
    ['How did he travel? We’ll never know!', 'We had one job, Caesar. It was ‘cameras’.'],
    ['The crowd gasps!', 'The crowd was shown a card that says ‘gasp’.'],
    ['A mystery ticket! What do we show the viewers?', 'Your face. It’s in the contract.'],
  ],
  double: [
    ['The Quarter Quell! Twice in one turn!', 'It’s in the rules. In very small letters. He put them there.'],
    ['Two moves! Rewind! Play it again!', 'We can’t rewind. It’s live. We’ve been over this.'],
    ['Tick, tock! He’s gone round the clock!', 'My sandwich isn’t even open.'],
    ['Twice! I’ve got goosebumps!', 'That’ll be the lights. They run warm.'],
    ['Two moves! Can we get a replay?', 'We’d be four moves behind.'],
  ],
  sighting: [
    ['There he is, {where}! And what a beard!', 'It’s a forty-metre face. We’d have found him eventually.'],
    ['{Where}! The sky has got his good side!', 'He has approved both sides. In writing.'],
    ['Boom! {X}, {where}!', 'That was confetti. Please stop lying down, everyone.'],
    ['He’s {where}! He’s glowing! Is he glowing?', 'It’s the white suit, Caesar. It does that under lights.'],
    ['{X} {where}! He looked straight at me!', 'He looked straight at the camera. The camera has been reassigned.'],
    ['Seen {where}! And not one smile!', 'That was the smile.'],
    ['Live pictures {where}! Look at that smile!', 'That’s the poster. He’s just behind it.'],
    ['There! {Where}! Freeze the picture!', 'If only it worked on the man.'],
  ],
  arrive: [
    ['{Mate} makes an entrance at {place}!', 'By the exit. The barrier is still going round.'],
    ['And here’s {mate} at {place}! Wave, darling!', '{Mate} waved at a statue. The statue was politer.'],
    ['{Mate}, live from {place}!', 'We asked for a comment. We got directions to the toilets.'],
    ['{Mate} has reached {place}! What a look!', 'What a look. What a pity about the hat stand.'],
    ['Ooh, {mate} at {place}! Is it a trap?', 'If it were, there wouldn’t be a queue.'],
  ],
  'last-ticket': [
    ['One {ride} ticket left for {mate}! The tension!', 'There’s a ticket machine right there. Nobody has said.'],
    ['{Mate}’s last {ride} ticket! Will it be used wisely?', 'I have it here in the script. ‘No.’'],
  ],
  'out-of-tickets': [
    ['{Mate} is out of {ride} tickets!', 'Shoes, Caesar. We are about to see some shoes.'],
    ['No more {ride} for {mate}! Dig deep, viewers!', 'You can sponsor a ticket. Please don’t sponsor soup again.'],
  ],
  quiet: [
    ['{N} rounds and not a glimpse! I’m on the edge of my seat!', 'It’s a stool. You were always on the edge.'],
    ['Where is he? {N} rounds of pure suspense!', 'We’ve shown the same rose bush since Tuesday. It has a fan club.'],
    ['Quiet, isn’t it? Too quiet!', 'We could enjoy it, Caesar. Just once.'],
    ['No sign of him for {n} rounds!', 'The rose bush has been offered its own show.'],
  ],
  soon: [
    ['Any moment now! Get the cannon ready!', 'Who has been at the confetti? There’s a sandwich in here.'],
    ['Brace yourselves! The sky’s about to light up!', 'If you own a wig, hold it now.'],
    ['Next move, we see that face!', 'Hair and make-up have been told. They’re crying.'],
    ['Don’t blink, Panem!', 'You may blink. The committee approved one blink.'],
  ],
  late: [
    ['Only {rounds} to go! I can’t breathe!', 'It’s the corset. It’s been the corset all evening.'],
    ['{Rounds} left! Can they catch him?', 'I had money on the goose.'],
    ['It’s nearly over! I’m not crying, you’re crying!', 'Your eyelashes have come off. Left one. My soup.'],
    ['{Rounds}, Claudius! History in the making!', 'I’ve typed two endings. I’d like to go home with either.'],
  ],
  idle: [
    ['Let’s go to our experts!', 'We are our experts.'],
    ['Tell me, Claudius, who are you wearing?', 'A shirt.'],
    ['The President has sent us a lovely note!', 'It says ‘stop filming’. In roses.'],
    ['Haymitch, any advice for our viewers?', 'He says stay alive, and could we keep it down.'],
    ['Effie says today is a big, big, big day!', 'She says that about bin day.'],
    ['A word from our sponsors!', 'The word is ‘refund’.'],
    ['Peeta’s hidden himself again! Can you spot him?', 'You’re leaning on him.'],
    ['Isn’t live television wonderful?', 'I was promised weather. I trained for weather.'],
    ['Buttercup the cat is trending!', 'He has declined an interview. With his claws.'],
    ['The mockingjays are singing along!', 'They’ve learnt my ringtone.'],
    ['We have a question from a viewer!', 'It’s your mother. She wants the jacket back.'],
  ],
};

/** Said once each, whoever arrives there. Each matches what stands there in the 3D city. */
const places: Readonly<Record<number, readonly Exchange[]>> = {
  [at.REGENTS_PARK]: [
    ['{Mate} in the training woods! Listen to those songbirds!', 'They’re doing an impression of you. It’s good.'],
  ],
  [at.MARYLEBONE]: [
    ['{Mate} at the Laurel, where supper comes with the show!', 'We are the show. The soup has better ratings.'],
  ],
  [at.BAKER_STREET]: [
    ['{Mate} on Baker Street! The notice says rebels hide here!', 'Then it’s a poor hiding place. It has a notice.'],
  ],
  [at.CAMDEN_MARKET]: [
    ['{Mate} at the Hob! What’s in the stew?', 'The sign says ‘ask no names’. That includes the stew.'],
  ],
  [at.KINGS_CROSS]: [
    ['{Mate} on the red carpet, where the train comes in!', 'Please keep the carpet clear. That means you, {mate}.'],
  ],
  [at.NOTTING_HILL]: [['{Mate} is on Stylists’ Row! Get the big wig!', 'The big one has scaffolding, Caesar.']],
  [at.HYDE_PARK]: [['{Mate}, right by the golden horn!', 'It is not a slide, {mate}. There’s a sign now.']],
  [at.OXFORD_CIRCUS]: [
    ['{Mate} on the parade avenue! Hear that crowd!', 'Cheering is expected. It says so on the barrier.'],
  ],
  [at.CHINATOWN]: [['{Mate} on Parachute Street! Gifts by the hour!', 'The hour is extra. So is the parachute.']],
  [at.PICCADILLY_CIRCUS]: [['{Mate}, forty metres tall, on every screen!', 'There’s spinach. In 4K.']],
  [at.TRAFALGAR_SQUARE]: [
    ['{Mate} at the Tin Parade! Every float is clockwork!', 'They wind down after five minutes. So does {mate}.'],
  ],
  [at.COVENT_GARDEN]: [
    ['{Mate} at the couture show! That gown is on fire!', 'It’s meant to be. Put the bucket down, {mate}.'],
  ],
  [at.LEICESTER_SQUARE]: [['{Mate} is on my stage! My very own stage!', 'In your very own chair. I’d let it go.']],
  [at.NATURAL_HISTORY_MUSEUM]: [
    ['{Mate} in the Hall of Victors! All that gold!', 'Every statue is two feet taller than its victor. I measured.'],
  ],
  [at.BUCKINGHAM_PALACE]: [
    [
      '{Mate} outside the President’s mansion! Smell those roses!',
      'Nobody’s home. That is rather the point of tonight.',
    ],
  ],
  [at.SOMERSET_HOUSE]: [['{Mate} at the Training Centre! Look at that form!', 'The straw man is ahead on points.']],
  [at.MILE_END]: [['{Mate} at District 4’s wharf! Smell the sea!', 'That’s Finnick’s lunch.']],
  [at.WESTMINSTER]: [
    ['{Mate} at the Justice Building! The President speaks at noon!', 'He may be a little late. He is being chased.'],
  ],
  [at.TOWER_BRIDGE]: [
    ['{Mate} at the River Gate! All aboard for the districts!', 'Pier three. Mind the gap. It’s two metres.'],
  ],
  [at.TOWER_HILL]: [
    ['{Mate} at the Peacekeepers’ garrison! So tidy!', 'There’s a curfew. They are all in bed, Caesar.'],
  ],
  [at.ST_PAULS]: [['{Mate} under the Great Dome! Isn’t it seamless?', 'There’s one seam. We’ve put a sign on it.']],
  [at.BANK]: [['{Mate} at the Sponsors’ Exchange! What are the odds?', 'Not great. They’ve printed them on a mug.']],
  [at.LIVERPOOL_STREET]: [
    [
      '{Mate} at the Tribute Terminus! Trains from every district!',
      'All delayed. It’s the one thing the districts share.',
    ],
  ],
  [at.WATERLOO]: [['{Mate} at the great clock! Tick, tock!', 'Lightning at twelve. Fog at four. Tea never.']],
  [at.BOND_STREET]: [
    ['{Mate} at Cinder & Silk! Gowns lit to order!', 'Please stand well back. That was the fitting room.'],
  ],
  [at.BATTERSEA]: [
    ['{Mate} at District 5’s power station! The power of it!', 'One man on a bicycle, Caesar. Wave to him.'],
  ],
  [at.HOLBORN]: [['{Mate} in Games Control! So many buttons!', 'Who touched the weather? It’s hailing in my office.']],
};

/** Caesar asks whoever caught him, who answers. `{where}` is where it happened. Up to 70 letters each. */
const sofa: readonly Exchange[] = [
  ['{Mate}! You caught the President! How does it feel?', 'Like a Tuesday. A long one.'],
  ['And there he was, {where}! What did he say?', 'He asked whether I had an appointment.'],
  ['Were you ever frightened?', 'Of the wigs.'],
  ['He ran so beautifully! Didn’t he run beautifully?', 'He walked. Briskly. We ran.'],
  ['Any words for the President?', 'Mind the roses on your way back in.'],
  ['Would you do it all again?', 'They tell me it starts in a minute.'],
  ['One smile for the viewers at home?', 'That was it.'],
  ['What will you do with the winnings?', 'Bread.'],
  ['What was the hardest part?', 'Getting past your camera crew.'],
  ['Do you have a message for the nation?', 'Can I have my coat back now?'],
];

/** When he got away. Up to 75 letters each. */
const standBy = {
  title: 'Please stand by',
  notes: [
    'We have lost the President. We have also lost camera four.',
    'Nothing is wrong. He is exactly where he means to be.',
    'The next programme is ninety minutes of a rose.',
    'Refunds are available in soup.',
    'The President is fine. He is fine. Stop asking.',
    'Caesar is crying. It’s glitter. It’s a whole thing.',
  ],
};

export const show: Show = {
  live: 'LIVE',
  host: 'Caesar Flickerman',
  foil: 'Claudius Templesmith',
  channel: 'Capitol Television, live',
  sofaTitle: 'On the sofa with Caesar',
  sofa,
  standBy,
  script,
  places,
};

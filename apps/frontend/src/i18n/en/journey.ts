import type { JourneyScript } from '../../core/journey-lines';
import type { TransportKind } from '../../core/map-data';
import type { ThemeName } from '../../core/theme-registry';
import type { Stop, Words } from '../facts';
import { midSentence, nameOf, whereIs } from './places';

const classic: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Cabbie',
    lines: [
      'You’ll never guess who I had in the back of this cab.',
      '{place}? I know a short cut. Everybody says that.',
      'Traffic’s murder. Figure of speech, guv.',
      '{place}, right you are. Don’t mind the wipers.',
      'That pigeon knows this junction better than I do.',
      'See that light? Been red since Tuesday.',
      'Mind the seat. Someone left a cello in here.',
      '{place}? I learnt that run in the snow.',
      'That’s my brother in the other cab. Don’t wave.',
      'Hear that rattle? Loose change from the eighties.',
    ],
    detective: ['“Follow that cab!” Thirty years I’ve waited for that.', 'Lost him again? I’d have checked the river.'],
    culprit: ['You look like that bloke off the posters. No offence.', 'Nice hat. Very, what’s the word, suspicious.'],
    hushed: [
      'Lights off, meter off. I never saw you.',
      'Cash, no names, and I’ve a terrible memory.',
      'Head down, guv. Blue lights on the left.',
      'Take the paper. Two holes for your eyes.',
      'I’ll let you out round the back.',
    ],
  },
  bus: {
    speaker: 'Conductor',
    lines: [
      'Hold on to something! {place} next.',
      'Front seat, top deck. Best view in London, that.',
      'Room for one more inside! {place} next.',
      'Ting ting! That’s the driver’s favourite tune.',
      'Someone’s left a single red wellie upstairs.',
      'Two bells mean go. Three means I slipped.',
      '{place} next. Check under your seat.',
      'Whoever’s practising the trumpet, lovely. Enough.',
      'Yes, the dog gets a ticket. He takes a seat.',
      'The upstairs crowd saw the rainbow first.',
    ],
    detective: ['Detectives ride free, but only if they catch him.'],
    culprit: ['Fares, please! Yes, you, behind the newspaper.'],
    hushed: [
      'Nobody ever looks at the back seat. Sit there.',
      'I’ll punch the ticket. I won’t read it.',
      'Collar up, sir. {place}, and not a word.',
      'Past the twins. They’ll make room.',
      'Stay seated till the crowd gets up.',
    ],
  },
  underground: {
    speaker: 'Announcement',
    lines: [
      'The next station is {place}.',
      '{place} next. Kindly let the villains off first.',
      'The next station is {place}. Coats on, collars up.',
      'This train calls at {place}. No loitering.',
      'Mind the gap at {place}. It’s a big one.',
      '{place}. Please take your umbrella this time.',
      'Approaching {place}. Bags off the seats.',
      '{place} next. Stand clear of the doors.',
      'For {place}, this is your stop.',
      '{place}. The whistling is quite normal.',
    ],
    hushed: [
      '{place} next. The camera there is broken.',
      'Last carriage, far end. {place} is next.',
      '{place}. Change here for nowhere in particular.',
      '{place}. Use the quiet end of the platform.',
      '{place}. Leave with the theatre crowd.',
    ],
  },
  river: {
    speaker: 'Skipper',
    lines: [
      '{place} by water. Nobody looks for footprints here.',
      'No lamps on the river, sir. No questions either.',
      'Mind the wet step. And mind who’s on the bridge.',
      'Low tide, thick fog. I’d say you were never here.',
      'Duck when I duck. That arch is older than us.',
      'See those lights? London looks good upside down.',
      'That swan owns this stretch. We pay in peas.',
      'Hear that echo? Best part of the job.',
      'Left hand on the rail. Right hand on your hat.',
    ],
    hushed: [],
  },
};

const harryPotter: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Apparition',
    lines: [
      'Breathe in, hold on, and try to arrive in one piece.',
      'Think hard of {place}, and don’t sneeze.',
      'Turn on the spot. Your eyebrows should follow.',
      'Count your fingers. Now count mine.',
      'Last time my left shoe got there before me.',
      'One sharp turn. You can blink again now.',
      'Pick a spot. Preferably outside a wall.',
    ],
    hushed: [
      'Cloak on first, then vanish. {place}, quietly.',
      'Wait for thunder. Now!',
      'Even your shadow can stay behind.',
      'Leave a little mist where you stood.',
    ],
  },
  bus: {
    speaker: 'Librarian',
    lines: [
      'Mind the trolleys, they wander when we turn.',
      '{place} next! Keep a finger in your page.',
      'London in four seconds. The brakes are extra.',
      'The atlas keeps turning to the page we’re on.',
      'Who taught the dictionaries to swear?',
      'Please stop feeding the adventure shelf.',
      'If the book bites, it’s overdue.',
    ],
    hushed: [
      'Under the cloak, last shelf. {place}, quietly.',
      'Hide in Fiction. Nobody checks the facts.',
      'Shh. The portraits are listening.',
      'No names on the lending slip today.',
    ],
  },
  underground: {
    speaker: 'Floo Network',
    lines: [
      'Say it clearly: {place}! Mumbling costs extra.',
      'Elbows in, eyes shut. {place} is the next grate.',
      'Fourth fireplace on the left for {place}.',
      'Green flames mean go. Purple means run.',
      'Soot brushes are by the exit.',
      'Keep your scarf well inside the fireplace.',
      'Mind the kettle at the other end.',
    ],
    hushed: [
      'Whisper it into the ashes: {place}.',
      'A pinch of powder. Barely a spark.',
      'Wipe the grate behind you.',
      'Keep low. The chimney has ears.',
    ],
  },
  river: {
    speaker: 'Portkey',
    lines: [
      'Everybody touch the boot. Don’t let go until it stops.',
      'One old boot to {place}, leaving now.',
      'That tug behind your belt is perfectly normal.',
      'That boot’s been abroad more often than I have.',
      'Laces tight? Good. Here comes the spin.',
      'Try landing on your own feet this time.',
      'The other boot goes somewhere else entirely.',
    ],
    hushed: [],
  },
};

const barbie: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Car radio',
    lines: [
      'Top down, music up. {place}, here we come!',
      'It’s sunny at {place}, and so are you.',
      'Sunglasses on. This is a very bright chase.',
      'You’re on the air! Give us your best car laugh.',
      'Wind report. Your hair looks incredible.',
      'Our next request comes from the back seat.',
      'We’ve got a green light and a pink sky!',
    ],
    hushed: [
      'Big hat, bigger sunglasses. Nobody knows a thing.',
      'Going off air. Just us and the wind.',
      'Turn the mirror away from the paparazzi.',
      'Even the sequins know when to lie low.',
    ],
  },
  bus: {
    speaker: 'Camper crew',
    lines: [
      'Snacks are in the back. {place} next!',
      'Sing louder, the wheels are keeping time!',
      'Next stop {place}, then marshmallows.',
      'Who packed a whole disco ball? Excellent.',
      'The map folds out into a picnic blanket!',
      'Last one awake gets to name the camper.',
      'Hold my lemonade. I see a photo booth!',
    ],
    hushed: [
      'Curtains closed, glitter off. {place}, shh.',
      'Under the blankets. We’re all asleep.',
      'Tell them it’s a private pyjama party.',
      'Quiet wheels. Even the ice cubes are still.',
    ],
  },
  underground: {
    speaker: 'Lifeguard',
    lines: [
      'Arms up, heels on! {place} is at the bottom.',
      'One at a time, please. Yes, even you.',
      'Wheeee! Next splash, {place}.',
      'The pink loop looks bigger from up here.',
      'Smile on the bend. That’s where the camera is!',
      'Ten points for style. Six for the landing.',
      'Someone catch that inflatable flamingo!',
    ],
    hushed: [
      'Slide softly. {place} is having a nap.',
      'Tiny splash. Like a sugar cube in tea.',
      'Slip behind the waterfall.',
      'Float past the cameras on your back.',
    ],
  },
  river: {
    speaker: 'Captain',
    lines: [
      'Welcome aboard! Next port, {place}.',
      'Pink sails, calm seas. {place} ahead!',
      'Dolphins off the bow. They’re racing us!',
      'We’re sailing straight into a peach sunset.',
      'Pink lemonade on deck in five!',
      'I’m taking us the scenic way. Both ways are scenic.',
    ],
    hushed: [],
  },
};

const hungerGames: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Charioteer',
    lines: [
      'Chin up and wave. {place} is watching.',
      'Next cheer, {place}. Look as if you chose this.',
      'The horses know the way. They were trained. Weren’t we all.',
      'Wave to the cheap seats. They paid the most.',
      'The applause starts at the white line.',
      'Smile for the close-up. Easy on the reins.',
      'These horses bow better than most ministers.',
    ],
    hushed: [
      'Cloak over the costume. {place}, and no waving.',
      'We’ll take the route they use for the flowers.',
      'The cameras follow the gold trim. Stay low.',
      'Velvet on the hooves tonight.',
    ],
  },
  bus: {
    speaker: 'Hover pilot',
    lines: [
      'Seats upright, wigs stowed. {place} next.',
      'Two metres up and holding. Mind the step at {place}.',
      'No wheels, no bumps, no refunds.',
      'The view is complimentary. The window costs extra.',
      'That hum is the engine practising the anthem.',
      'We’re level with the penthouses. Curtains, please.',
      'Our flight path was approved this morning. Twice.',
    ],
    hushed: [
      'Running dark. {place}, and nobody saw a hovercraft.',
      'Cloud cover. We have ten seconds.',
      'The manifest says laundry.',
      'Below the billboards. Hold tight.',
    ],
  },
  underground: {
    speaker: 'Train steward',
    lines: [
      'Two hundred miles an hour. Lamb stew before {place}?',
      'Next stop {place}. Chins up, smiles on!',
      'That’s mahogany. Elbows off it until {place}, please.',
      'Your soup will arrive before your spoon.',
      'The dining car is three districts long.',
      'That blur was the countryside.',
      'Dessert first. The journey is short.',
    ],
    hushed: [
      'Blinds down. {place} needn’t know.',
      'Through the pantry. Mind the silver.',
      'The last compartment has no mirror.',
      'One place setting fewer tonight.',
    ],
  },
  river: {
    speaker: 'Skipper',
    lines: [
      'Welcome aboard the Marigold. {place}, if the tide agrees.',
      'Nobody watches the river. Nobody in the Capitol can swim.',
      'They wanted a red carpet. It sank.',
      'Even the gulls sound rehearsed today.',
      'No cameras out here. You can stop smiling.',
      'The river still runs its own way.',
    ],
    hushed: [],
  },
};

const toronto: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Bike dock',
    lines: [
      'Unlocked. {place} is downhill. Coming back isn’t.',
      'Ring the bell. The parked van won’t move, but ring it.',
      '{place} in ten minutes. The streetcar says the same.',
      'Basket limit. One backpack or two dozen bagels.',
      'Bell tested. Pigeon unmoved.',
      'Lake breeze ahead. Somehow always a headwind.',
      'That hill looked much flatter on the app.',
      'Watch the tracks. Cross them at a right angle.',
    ],
    hushed: [
      'No bell, no lights. {place}, and mind the tracks.',
      'Quiet chain. Fresh oil.',
      'Coast past the cameras.',
      'Dock display asleep. Let’s keep it that way.',
    ],
  },
  bus: {
    speaker: 'Streetcar speaker',
    lines: [
      'Next stop, {place}. Then a red light. Then the same red light.',
      'We’re behind a left turn. Make yourselves at home.',
      'Two minutes to {place}. Please don’t time us.',
      'We have a green light. This is new.',
      'Next stop, {place}. Pull once. We heard you.',
      'Please move back. There’s a whole streetcar there.',
      'A second streetcar is following us for company.',
      'That squeal means we’re turning. Eventually.',
    ],
    hushed: [
      'Not in service. Nobody at {place} will doubt it.',
      'Rear doors only. Blend in with the backpacks.',
      'Destination sign blank. Perfect timing.',
      'Take the seat behind the hockey bags.',
    ],
  },
  underground: {
    speaker: 'Subway speaker',
    lines: [
      'Holding here, so the train ahead can feel appreciated.',
      'This delay was caused by an earlier delay. Next, {place}.',
      'Next station, {place}. Doors open on one side. Guess.',
      'No service past {place}. Shuttle buses are running.',
      'Next station, {place}. Please let people off.',
      '{place}. Keep your coffee upright.',
      'We are moving again. Thank you for noticing.',
      'Next up, {place}. This time we mean it.',
      'One chime for the doors. The rest is somebody’s phone.',
    ],
    hushed: [
      'This train isn’t stopping. Except at {place}. Shh.',
      'Take the exit behind the newsstand.',
      'Last car. Nobody looks up from the crossword.',
      'The platform’s empty. Now’s your chance.',
    ],
  },
  river: {
    speaker: 'Ferry deckhand',
    lines: [
      'All aboard for {place}. Skyline left, geese right.',
      'It’s a ferry. Nobody ever promised you fast.',
      'City behind us, islands ahead. Take a breath.',
      'The gull on the rail knows how to open a cooler.',
      'See the tower? Best view costs one ferry ticket.',
      'Keep your fries close. The gulls have a plan.',
      'Lake Ontario looks calm. Check your hair again.',
    ],
    hushed: [],
  },
};

const scripts: Record<ThemeName, Record<TransportKind, JourneyScript>> = {
  classic,
  'harry-potter': harryPotter,
  barbie,
  'hunger-games': hungerGames,
  toronto,
};

const words = (destination: Stop): Words => ({
  place: midSentence(nameOf(destination)),
  where: whereIs(destination),
});

export const journey = { scripts, words };

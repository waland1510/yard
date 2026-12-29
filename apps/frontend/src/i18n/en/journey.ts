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
    ],
    detective: ['“Follow that cab!” Thirty years I’ve waited for that.', 'Lost him again? I’d have checked the river.'],
    culprit: ['You look like that bloke off the posters. No offence.', 'Nice hat. Very, what’s the word, suspicious.'],
    hushed: [
      'Lights off, meter off. I never saw you.',
      'Cash, no names, and I’ve a terrible memory.',
      'Head down, guv. Blue lights on the left.',
    ],
  },
  bus: {
    speaker: 'Conductor',
    lines: [
      'Hold on to something! {place} next.',
      'Front seat, top deck. Best view in London, that.',
      'Room for one more inside! {place} next.',
      'Ting ting! That’s the driver’s favourite tune.',
    ],
    detective: ['Detectives ride free, but only if they catch him.'],
    culprit: ['Fares, please! Yes, you, behind the newspaper.'],
    hushed: [
      'Nobody ever looks at the back seat. Sit there.',
      'I’ll punch the ticket. I won’t read it.',
      'Collar up, sir. {place}, and not a word.',
    ],
  },
  underground: {
    speaker: 'Announcement',
    lines: [
      'The next station is {place}.',
      '{place} next. Kindly let the villains off first.',
      'The next station is {place}. Coats on, collars up.',
      'This train calls at {place}. No loitering.',
    ],
    hushed: [
      '{place} next. The camera there is broken.',
      'Last carriage, far end. {place} is next.',
      '{place}. Change here for nowhere in particular.',
    ],
  },
  river: {
    speaker: 'Skipper',
    lines: [
      '{place} by water. Nobody looks for footprints here.',
      'No lamps on the river, sir. No questions either.',
      'Mind the wet step. And mind who’s on the bridge.',
      'Low tide, thick fog. I’d say you were never here.',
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
    ],
    hushed: ['Cloak on first, then vanish. {place}, quietly.'],
  },
  bus: {
    speaker: 'Librarian',
    lines: [
      'Mind the trolleys, they wander when we turn.',
      '{place} next! Keep a finger in your page.',
      'London in four seconds. The brakes are extra.',
    ],
    hushed: ['Under the cloak, last shelf. {place}, quietly.'],
  },
  underground: {
    speaker: 'Floo Network',
    lines: [
      'Say it clearly: {place}! Mumbling costs extra.',
      'Elbows in, eyes shut. {place} is the next grate.',
      'Fourth fireplace on the left for {place}.',
    ],
    hushed: ['Whisper it into the ashes: {place}.'],
  },
  river: {
    speaker: 'Portkey',
    lines: [
      'Everybody touch the boot. Don’t let go until it stops.',
      'One old boot to {place}, leaving now.',
      'That tug behind your belt is perfectly normal.',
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
    ],
    hushed: ['Big hat, bigger sunglasses. Nobody knows a thing.'],
  },
  bus: {
    speaker: 'Camper crew',
    lines: [
      'Snacks are in the back. {place} next!',
      'Sing louder, the wheels are keeping time!',
      'Next stop {place}, then marshmallows.',
    ],
    hushed: ['Curtains closed, glitter off. {place}, shh.'],
  },
  underground: {
    speaker: 'Lifeguard',
    lines: [
      'Arms up, heels on! {place} is at the bottom.',
      'One at a time, please. Yes, even you.',
      'Wheeee! Next splash, {place}.',
    ],
    hushed: ['Slide softly. {place} is having a nap.'],
  },
  river: {
    speaker: 'Captain',
    lines: ['Welcome aboard! Next port, {place}.', 'Pink sails, calm seas. {place} ahead!'],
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
    ],
    hushed: ['Cloak over the costume. {place}, and no waving.'],
  },
  bus: {
    speaker: 'Hover pilot',
    lines: [
      'Seats upright, wigs stowed. {place} next.',
      'Two metres up and holding. Mind the step at {place}.',
      'No wheels, no bumps, no refunds.',
    ],
    hushed: ['Running dark. {place}, and nobody saw a hovercraft.'],
  },
  underground: {
    speaker: 'Train steward',
    lines: [
      'Two hundred miles an hour. Lamb stew before {place}?',
      'Next stop {place}. Chins up, smiles on!',
      'That’s mahogany. Elbows off it until {place}, please.',
    ],
    hushed: ['Blinds down. {place} needn’t know.'],
  },
  river: {
    speaker: 'Skipper',
    lines: [
      'Welcome aboard the Marigold. {place}, if the tide agrees.',
      'Nobody watches the river. Nobody in the Capitol can swim.',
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
    ],
    hushed: ['No bell, no lights. {place}, and mind the tracks.'],
  },
  bus: {
    speaker: 'Streetcar speaker',
    lines: [
      'Next stop, {place}. Then a red light. Then the same red light.',
      'We’re behind a left turn. Make yourselves at home.',
      'Two minutes to {place}. Please don’t time us.',
    ],
    hushed: ['Not in service. Nobody at {place} will doubt it.'],
  },
  underground: {
    speaker: 'Subway speaker',
    lines: [
      'Holding here, so the train ahead can feel appreciated.',
      'This delay was caused by an earlier delay. Next, {place}.',
      'Next station, {place}. Doors open on one side. Guess.',
      'No service past {place}. Shuttle buses are running.',
    ],
    hushed: ['This train isn’t stopping. Except at {place}. Shh.'],
  },
  river: {
    speaker: 'Ferry deckhand',
    lines: ['All aboard for {place}. Skyline left, geese right.', 'It’s a ferry. Nobody ever promised you fast.'],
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

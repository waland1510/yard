import {
  BAKER_STREET,
  BANK,
  BOND_STREET,
  BUCKINGHAM_PALACE,
  CAMDEN_MARKET,
  CHINATOWN,
  COVENT_GARDEN,
  HOLBORN,
  HYDE_PARK,
  KINGS_CROSS,
  LEICESTER_SQUARE,
  LIVERPOOL_STREET,
  MARYLEBONE,
  MILE_END,
  OXFORD_CIRCUS,
  PICCADILLY_CIRCUS,
  REGENTS_PARK,
  ST_PAULS,
  TOWER_BRIDGE,
  TOWER_HILL,
  TRAFALGAR_SQUARE,
  WATERLOO,
  WESTMINSTER,
} from '../../core/landmark-nodes';
import type { RadioFacts, RadioScript, Show, Voice } from '../../core/radio-lines';
import type { ThemeName } from '../../core/theme-registry';
import type { Words } from '../facts';
import { show } from './live-show';
import { ticket } from './numbers';
import { midSentence, nameOf, whereIs } from './places';
import { themes } from './themes';
import { transit } from './transit-show';

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const HE = { he: 'he', him: 'him', his: 'his' };
const SHE = { he: 'she', him: 'her', his: 'her' };

/** The words a line may use in braces. A capital inside them gives a capital outside: `{He}` is He or She. */
function words({ theme, ride, stop, mate, count, roundsLeft }: RadioFacts): Words {
  return {
    ...(theme === 'harry-potter' || theme === 'barbie' ? SHE : HE),
    x: themes[theme].culprit,
    ride:
      ride && (theme === 'classic' && ride !== 'underground' ? ticket(theme, ride).toLowerCase() : ticket(theme, ride)),
    n: count === undefined ? undefined : (NUMBERS[count] ?? 'countless'),
    place: stop && midSentence(nameOf(stop)),
    where: stop && whereIs(stop),
    mate: mate?.name,
    rounds: roundsLeft === undefined ? undefined : `${NUMBERS[roundsLeft]} ${roundsLeft === 1 ? 'round' : 'rounds'}`,
  };
}

/** Said under each name, so a stranger's sense of humour makes sense at once. */
const temperament: Record<Voice, string> = {
  veteran: 'thirty years in',
  rookie: 'first week',
  stickler: 'by the book',
  theorist: 'has a theory',
  hungry: 'missed lunch',
  fugitive: 'on your frequency',
};

/** Rides stand alone ("{ride} again"), never after "a" or "an". */
const shared: RadioScript = {
  opening: {
    veteran: [
      'Radio check. If you can hear me, try to sound less excited about it.',
      'Fresh batteries. Same old hiss. Let’s go.',
      'Start with the exits. Everyone forgets the exits.',
    ],
    rookie: [
      'Testing, testing. Is this on? I’ve always wanted to say ‘over’. Over.',
      'Can you hear me? Good. That was my confident voice.',
      'First clue! Oh. That’s my own footprint.',
    ],
    stickler: [
      'All units, keep this channel clear for police business. And grammar.',
      'Start your watches. Whoever’s whistling, stop.',
      'One voice at a time. Mine first.',
    ],
    theorist: [
      'I already know how this ends. It’s the middle I’m hazy on.',
      'Suppose the first move is a message. Who’s it for?',
      'I’ve got two theories. Give me a minute for a third.',
    ],
    hungry: [
      'Before we start, did anyone pack sandwiches? No? Unbelievable.',
      'Someone take the map. My hands are full of toast.',
      'If we wrap this up by six, I know a place.',
    ],
    fugitive: [
      'Good evening, all. Don’t mind me. I only tuned in for the drama.',
      'I can hear you breathing. Nervous already?',
      'Shall I give you a head start? Too late.',
    ],
  },
  streak: {
    veteran: [
      '{Ride} again. {He}’s either thrifty or lost.',
      '{Ride}, {n} times running. I’ve had marriages with less commitment.',
    ],
    rookie: [
      'That’s {ride} {n} times in a row! Is that a clue? It feels like a clue.',
      '{N} in a row! One more {ride} and I win a pound off the desk sergeant.',
    ],
    stickler: [
      '{Ride} again. That is {n} consecutive. I am keeping a column.',
      '{Ride} again. Somebody, somewhere, is collecting loyalty points.',
    ],
    theorist: [
      '{Ride}, {n} times. It spells something. Give me a minute. It spells {ride}.',
      'Nobody picks {ride} {n} times by accident. Except my aunt.',
    ],
    hungry: [
      '{Ride} again? I couldn’t eat the same breakfast {n} days running. Well. I could.',
      '{Ride}, {n} times over. Even I vary the filling.',
    ],
  },
  secret: {
    veteran: [
      'Hidden ticket. In my day villains had the decency to be seen queuing.',
      '{He}’s covered {his} tracks. I’d be offended if {he} hadn’t.',
    ],
    rookie: [
      '{He} hid {his} ticket! Can {he} do that? {He} can do that. Right.',
      'I’ve written ‘mystery’ in my notebook and underlined it twice.',
    ],
    stickler: [
      'Travelling by undisclosed means. There’s a by-law about that. I wrote it.',
      'My form has a box for this. The box says ‘other’.',
    ],
    theorist: [
      '{He}’s hiding something. Which is exactly what {he} wants us to think {he}’s hiding.',
      'It could have been anything. I’ve narrowed it down to that.',
    ],
    hungry: [
      'Secretive about {his} travel. I’m the same about biscuits.',
      'No idea how {he} travelled. Unrelated: who’s had my flask?',
    ],
    fugitive: [
      'How did I travel? Comfortably, thank you.',
      'I’d show you my ticket, but we’d both be embarrassed.',
      'A little mystery keeps the romance alive, officers.',
      'You can keep the ticket. I’m keeping the story.',
    ],
  },
  double: {
    veteran: [
      'Two moves at once. I haven’t had that sort of energy since decimalisation.',
      'In a hurry, is {he}? Good. People in a hurry trip over things.',
    ],
    rookie: [
      '{He} went twice! I’ve only just written down the first one!',
      'Do we get to go twice? No? Just thought I’d ask.',
    ],
    stickler: [
      'Two turns. I’ve checked the rules. It’s allowed. I’ve written a letter regardless.',
      'Two moves on one turn. Some of us were raised to share.',
    ],
    theorist: [
      'Two moves. One’s a bluff. Possibly both. I’ll need a bigger napkin.',
      'Twice in one go. {He} knows I was close to a breakthrough.',
    ],
    hungry: [
      'Moved twice? I’ve moved twice all day, and both were towards the kettle.',
      'Twice in one go. That’s how I approach a carvery.',
    ],
    fugitive: [
      'Two steps to every one of yours. Do keep up.',
      'I’d have waited, but you all looked so comfortable.',
      'You blinked. Twice.',
    ],
  },
  sighting: {
    veteran: [
      'Seen {where}. And me in the wrong shoes.',
      '{X} {where}, bold as brass. Thirty years and it still stings.',
      '{Where}. Lovely. Another part of London I can never enjoy again.',
      '{Where}. Watch who leaves when we arrive.',
    ],
    rookie: [
      'Seen {where}! I know where that is! Roughly! I’m running!',
      'It’s {him}! {Where}! {He}’s taller than the poster!',
      '{Where}! That’s on my map! It’s under my thumb!',
      '{Where}! I’m on it! Which way’s north again?',
    ],
    stickler: [
      'Sighting {where}, logged in ink. Nobody touch that street.',
      '{Where}. I’ve put a pin in the map, and a second pin for emphasis.',
      'Seen {where}. Everybody note the time. No, the correct time.',
      '{Where}. Mark the time before you all start running.',
    ],
    theorist: [
      '{Where}. I had that circled. I had everything circled, but still.',
      '{Where}. Exactly as I predicted, give or take the location.',
      '{Where}. Of course. It’s so obvious now that I’ve been told.',
      '{Where}. That explains the first move. Almost.',
    ],
    hungry: [
      '{Where}? There’s a decent pie shop round there. I mention it for operational reasons.',
      'Seen {where}. Nobody eat anything until I arrive.',
      '{Where}. I was there at lunchtime. Or I would’ve been, if I’d had one.',
      '{Where}. I can get there with my eyes shut. Follow the coffee.',
    ],
    fugitive: [
      'Yes, that was me {where}. I’d wave, but you’d only write it down.',
      '{Where}, and I do hope somebody got my good side.',
      'Lovely spot, {place}. I’d recommend it to anyone who isn’t being chased.',
      'You’ve found out where I was. History is such an underrated subject.',
      'Did you like the coat? I wore it specially.',
      '{Where}. You got my good side, I hope.',
    ],
  },
  arrive: {
    veteran: [
      'I’m at {place}. My knees are about ten minutes behind me.',
      '{Place}. I arrested a chap here once. Still sends a card.',
    ],
    rookie: [
      'I’m at {place}! Holding position! Is this what holding position looks like?',
      'I’m at {place} and someone asked me for directions! I sent them to you!',
    ],
    stickler: [
      'In position at {place}. I have asked a pigeon to move along.',
      '{Place}, and nobody is standing on the right. I’ll be here a while.',
    ],
    theorist: [
      'I’m at {place}. Something isn’t right here. Might be the drains.',
      '{Place}. If I were {x}, this is the last place I’d be. So here I am.',
    ],
    hungry: [
      'Reached {place}. I’ll search the bakery first. Thoroughly.',
      '{Place} is secure. So is my hot chocolate. No further questions.',
    ],
  },
  colleague: {
    veteran: [
      '{Mate}’s reached {place}. Sightseeing is for Sundays.',
      '{Mate}’s at {place}. If there’s a bench, save it for me.',
    ],
    rookie: [
      '{Mate} gets {place} and I get a bin and a lamp post. I’m not jealous. I’m learning.',
      '{Mate}, wave if you can see me from {place}! That might not be you.',
    ],
    stickler: [
      '{Mate}, if you must stand at {place}, tuck your shirt in. People take photographs.',
      'Noted: {mate}, {place}. Four minutes behind schedule. Yes, there’s a schedule.',
    ],
    theorist: [
      '{Mate}’s at {place}. That completes the triangle. Don’t ask which triangle.',
      '{Mate} at {place}, me here. {X} is in the gap. All of the gap.',
    ],
    hungry: [
      '{Mate}, while you’re at {place}, get me something with chips.',
      '{Mate}’s at {place}. There’s a cafe on the corner. That’s all I’m saying.',
    ],
  },
  'last-ticket': {
    veteran: ['One {ride} ticket left. I’ll save it for something worth standing up for.'],
    rookie: ['I’ve only one {ride} ticket left! I thought they were souvenirs!'],
    stickler: ['One {ride} ticket remaining. It is in an envelope marked ‘ticket’.'],
    theorist: ['My last {ride} ticket. {X} wants me to use it. So I won’t. Unless {he} wants that.'],
    hungry: ['One {ride} ticket left, and I found it in a pasty.'],
  },
  'out-of-tickets': {
    veteran: ['I’m out of {ride} tickets. They say walking’s good for you. They say it sitting down.'],
    rookie: ['No {ride} tickets left. Is there a form? There’s a form, isn’t there.'],
    stickler: ['My {ride} tickets are spent. I have kept the stubs. In order.'],
    theorist: ['Out of {ride} tickets. Now {he}’ll never guess my next move. Nor will I.'],
    hungry: ['No {ride} tickets left. I’ve checked every pocket. Found a mint, though.'],
  },
  quiet: {
    veteran: [
      '{N} rounds of nothing. I’ve had livelier nights guarding a statue.',
      'Not a whisper. {He}’s either very good or asleep. I’m close to one of those.',
    ],
    rookie: [
      'It’s gone very quiet. Is it always this quiet? I could hum.',
      'I tailed a suspicious figure for ten minutes. It was a postbox.',
    ],
    stickler: [
      '{N} rounds without a sighting. I’ve alphabetised my suspicions.',
      'Still nothing. And please stop reporting cats.',
    ],
    theorist: [
      '{N} rounds of silence. That isn’t silence. That’s somebody being silent.',
      'Has anyone considered that {x} is one of us? I made a list. I was on it.',
    ],
    hungry: [
      'Nothing for {n} rounds. The only thing growling out here is me.',
      'If {he}’s sat somewhere warm with a menu, I’ll be livid.',
    ],
    fugitive: [
      'So quiet tonight. You could hear a clue drop. You haven’t.',
      'Still looking? I’ve had time to read the paper. I’m in it.',
      'Somebody say something. I’ve got a long night and no wireless.',
    ],
  },
  soon: {
    veteran: ['{He} has to surface next round. Boots on. Both of them, if you can.'],
    rookie: ['Next round we see {him}! I’ve combed my hair and everything!'],
    stickler: [
      'A sighting is due next round. Pencils, please.',
      'One round until the next sighting. Nobody blink. That’s an instruction.',
    ],
    theorist: [
      'Next round we’ll know. Until then, I’m right.',
      '{He} shows {his} face next round. I’ve drawn what I expect. It’s mostly hat.',
    ],
    hungry: ['{He}’s due any minute. So was my pie, two hours ago.'],
  },
  late: {
    veteran: [
      '{Rounds} left. I’ve had colds last longer.',
      'We’re running out of night. Somebody catch {him} while I can still feel my feet.',
    ],
    rookie: ['Only {rounds} left! And I told my mum we’d got {him}!', 'If {he} gets away, I say we blame the fog.'],
    stickler: [
      '{Rounds} left. I have begun the paperwork for both outcomes.',
      'Time is short. I have just jaywalked. I don’t wish to discuss it.',
    ],
    theorist: [
      '{Rounds} left. All part of the plan. The plan is now mostly running.',
      'It’s now or never. To be fair, it’s been never for a while.',
    ],
    hungry: [
      '{Rounds} left, and I’m not hungry any more. Somebody should be worried.',
      'When this is over I’m eating the evidence.',
    ],
    fugitive: [
      '{Rounds} left. I’ve started packing.',
      'Nearly dawn. I’d offer you all breakfast, but you’d bring handcuffs.',
      'Cheer up, officers. You’ve had a lovely walk.',
    ],
  },
  idle: {
    veteran: [
      'I’ve got boots older than {x}.',
      'Whoever’s breathing on this channel, well done. Keep it up.',
      'Thirty years on the force, and the tea’s still beige.',
      'My feet have applied for early retirement. I’m countersigning.',
      'Hear that click? Somebody’s leaning on the switch.',
    ],
    rookie: [
      'I shouted ‘freeze’ at a man and he was a statue. He did really well.',
      'Is it bad if the map was upside down? Hypothetically? Since we started?',
      'I blew my whistle by accident. Sorry, everyone. Sorry, that horse.',
      'Do we get the magnifying glass now, or is that after the first month?',
      'How fast are we allowed to run on duty?',
    ],
    stickler: [
      'A reminder that ‘oi’ is not an approved call sign.',
      'I’ve cautioned myself for loitering. It’s only fair.',
      'Somebody has left this radio sticky. I will be dusting it for prints.',
      'Who keeps clicking that pen? I’ll find you before I find {him}.',
      'If you fold the map like that, we lose a district.',
    ],
    theorist: [
      'I know how {he}’s doing it. I’ve just lost the middle bit.',
      'Everyone’s a suspect. Especially that pigeon. It’s been at two of my stops.',
      'There are no coincidences. Funny, I was just about to say that.',
      'I followed my instincts. We are both lost now.',
      'I’ve joined the dots. It looks like a duck.',
    ],
    hungry: [
      'Does anyone else smell onions, or is that hope?',
      'I only volunteered because I misheard “stake-out”.',
      'Surveillance report: one chip shop, closed. Morale: also closed.',
      'Somebody’s eating crisps on this channel, and I want a name.',
      'That crackle was my crisp packet. Sorry.',
    ],
  },
};

const classic: RadioScript = {
  taxi: {
    veteran: [
      'Taxi. I hope he got one of the chatty ones. Serve him right.',
      'A black cab on a black night. So we’re looking for something dark.',
    ],
    rookie: [
      'He took a taxi! Can I say ‘follow that cab’? I’ve been practising!',
      'A cab! Do I flag down another one or just run dramatically?',
    ],
    stickler: ['Taxi. I trust he’s keeping the receipts. I would.'],
    theorist: ['Taxi. The driver knows something. They always do. And they’ll tell you, for miles.'],
    hungry: ['A taxi? On my wages that’s a three-course dinner.'],
  },
  bus: {
    veteran: ['Night bus. Look for a man regretting his choices.', 'Never chase a bus. Meet it at the lights.'],
    rookie: ['He’s on a bus! Top deck, right at the front, I bet. I would be.'],
    stickler: ['He took the bus. I do hope he thanked the driver.'],
    theorist: ['Bus. You wait all night for a clue, then it’s not in service.'],
    hungry: ['Bus. Somebody on the top deck will have chips. There’s always somebody.'],
  },
  underground: {
    veteran: [
      'He’s on the Underground. So’s my umbrella, since 1987. Keep an eye out.',
      'Underground, on a night with engineering works. The man has nerve.',
    ],
    rookie: ['Underground! Do I mind the gap, or does he? Both? Both.'],
    stickler: ['Underground. If he stood on the left of the escalator, add it to the charges.'],
    theorist: [
      'He’s gone underground. I’ve been saying that for weeks, but now it’s literal.',
      'If I fold the Tube map just here, we’ve got him.',
    ],
    hungry: ['Underground. Warm air and a stranger’s kebab. I’m almost jealous.'],
  },
  secret: {
    theorist: ['Secret ticket. Could be a boat. It’s never a boat. Which is what makes it a boat.'],
    stickler: ['Secret ticket. The inspector didn’t clip it. I shall be having words with the inspector.'],
  },
  idle: {
    veteran: ['Fog’s coming in. Good. I look better in it.'],
    stickler: ['The clock on my street is four minutes slow. I have informed Big Ben.'],
  },
};

const harryPotter: RadioScript = {
  taxi: {
    veteran: ['Apparition. One loud crack and gone. Constant vigilance. And earplugs.'],
    rookie: ['She Apparated! Last time I tried that I left an eyebrow in Kent.'],
    stickler: ['Destination, determination, deliberation. I’ll grant her two of the three.'],
    theorist: [
      'She Apparated. I felt it in my scar. Or I slept on it funny.',
      'Did you hear the crack? Or was that my glasses?',
    ],
    hungry: ['Apparating on an empty stomach? Mental. Respect, though.'],
  },
  bus: {
    veteran: ['She took the Knight Bus? Then she’s suffered enough for one night.'],
    rookie: ['Knight Bus! I’ve fallen over on every deck of that bus!'],
    stickler: ['The Knight Bus has no seat belts. Cushions do not count.'],
    theorist: ['Knight Bus. Nobody saw her get on. Nobody’s ever in a state to notice.'],
    hungry: [
      'Knight Bus. The tea’s extra. Worth it, mind. Most of it goes on you.',
      'Quick, before the bus turns my lunch into soup.',
    ],
  },
  underground: {
    veteran: ['Floo Network. Check every fireplace. Then check behind you.'],
    rookie: ['Floo Network! I always land in the wrong kitchen. They’ve started setting me a place.'],
    stickler: [
      'Floo Network. One has to speak clearly. So that rules out most of you.',
      'A clean hearth at a time like this is highly suspicious.',
    ],
    theorist: ['Follow the soot. It’s always the soot. Unless it’s just a chimney.'],
    hungry: ['Floo. One wrong word and you’ve missed dinner. I have nightmares about it.'],
  },
  secret: {
    rookie: ['If she’s invisible, how do we know I haven’t already caught her?'],
    theorist: ['I’d know an Invisibility Cloak anywhere. That’s rather the flaw in it.'],
    hungry: ['Invisible? Throw flour about. I’ve got flour. Don’t ask.'],
  },
  double: {
    veteran: ['A Time-Turner. She’s moved twice, and I’ve aged for both of them.'],
    stickler: ['A Time-Turner. When I had one, I used it for extra homework.'],
  },
  idle: {
    veteran: ['One eye on the street, one on the rooftops. It’s a gift. Mostly it’s a headache.'],
    rookie: ['My hair’s gone pink again. It does that when I’m being inconspicuous.'],
    hungry: ['If anyone sees a spider, I was never here.'],
  },
};

const barbie: RadioScript = {
  taxi: {
    veteran: [
      'The Pink Convertible. I taught her to park that thing. Nobody ever thanks you.',
      'Look for the car with a better manicure than mine.',
    ],
    rookie: ['Pink Convertible! Follow that sparkle!'],
    stickler: ['Pink Convertible. I hope she indicated. With flair, but indicated.'],
    theorist: ['A Pink Convertible. Or is that what the pink wants us to think?'],
    hungry: ['Top down in this weather? Think of the picnic.'],
  },
  bus: {
    veteran: ['A Dream Camper. In my day we had a Dream Tent, and it leaked.'],
    rookie: ['Dream Camper! It’s got bunk beds! Ours has got a draught!'],
    stickler: ['Dream Camper. I should very much like to see the parking permit.'],
    theorist: [
      'Who brings a camper to a getaway? Somebody who planned ahead. Chilling.',
      'What if the camper is just a handbag with wheels?',
    ],
    hungry: ['The Dream Camper has a fridge. I repeat, a fridge. All units.'],
  },
  underground: {
    veteran: ['She took the Dream Slide. My hips took it personally.'],
    rookie: ['Dream Slide! Can I go on the slide? For work?', 'I can see the splash from here! Save me a towel!'],
    stickler: ['One at a time on the Dream Slide, feet first. There’s a sign.'],
    theorist: ['Everybody asks where the slide goes. Nobody asks who built the ladder.'],
    hungry: ['Never use a slide straight after lunch. Not that I’ve had the chance.'],
  },
  secret: {
    veteran: ['Another Disguise. She’s had more careers than I’ve had hot dinners.'],
    rookie: ['She could be anyone! Are you her? Say something only you’d say!'],
    theorist: ['A Disguise. So we want someone who doesn’t look like her. That’s nearly everyone.'],
  },
  double: {
    rookie: ['A Glam Dash! In heels! I’m not even cross!'],
    stickler: ['Two moves and an outfit change. I am impressed, and I am fining her.'],
  },
  idle: {
    theorist: ['I don’t need a theory to matter. But I do have several.'],
    hungry: ['The dream kitchen has a plastic cake in it. That was a low moment.'],
  },
};

/** The Hunger Games world has presenters instead, in live-show.ts, and Toronto a loudspeaker, in transit-show.ts. */
const themed: Record<ThemeName, RadioScript> = {
  classic,
  'harry-potter': harryPotter,
  barbie,
  'hunger-games': {},
  toronto: {},
};

const shows: Partial<Record<ThemeName, Show>> = { 'hunger-games': show, toronto: transit };

/** For whichever detective is standing there. */
const places: Readonly<Record<number, readonly string[]>> = {
  [REGENTS_PARK]: ['Regent’s Park. The zoo says everyone’s accounted for, including the penguins.'],
  [MARYLEBONE]: ['Marylebone. I can spell it or I can say it. Not both.'],
  [BAKER_STREET]: ['Baker Street. Nine people have already told me how they’d solve it.'],
  [CAMDEN_MARKET]: ['Camden Market. I’m in a long coat with a radio and I’m the normal one.'],
  [KINGS_CROSS]: ['King’s Cross. Somebody’s run a trolley into a wall. They seem to think that’s my fault.'],
  [HYDE_PARK]: ['Hyde Park. There’s a man shouting on a box. He’s not ours, but I took notes.'],
  [OXFORD_CIRCUS]: ['Oxford Circus. No lions, no trapeze. I’d like my money back.'],
  [CHINATOWN]: ['Chinatown. My fortune cookie says ‘look behind you’. It’s a duck.'],
  [PICCADILLY_CIRCUS]: ['Piccadilly Circus. Bright enough to read a warrant by, if anyone had brought one.'],
  [TRAFALGAR_SQUARE]: ['Trafalgar Square. Nelson’s got the best view in London and he’s saying nothing.'],
  [COVENT_GARDEN]: ['Covent Garden. A mime saw everything. He’s being very unhelpful.'],
  [LEICESTER_SQUARE]: ['Leicester Square. The red carpet’s out. Nobody tell them it’s only me.'],
  [BUCKINGHAM_PALACE]: ['Buckingham Palace. I asked the guard if he’d seen anything. He didn’t say no.'],
  [MILE_END]: ['Mile End. It’s a good deal further than that. I’ve measured.'],
  [WESTMINSTER]: ['Westminster. Suspicious characters everywhere. None of them ours.'],
  [TOWER_BRIDGE]: ['Tower Bridge. If it goes up with me on it, I’m claiming overtime.'],
  [TOWER_HILL]: ['Tower Hill. The ravens are looking at me as if I owe them money.'],
  [ST_PAULS]: ['St. Paul’s. I whispered ‘anyone there?’ in the gallery. Somebody shushed me.'],
  [BANK]: ['Bank. Everything here is locked, which makes a pleasant change.'],
  [LIVERPOOL_STREET]: ['Liverpool Street. Nowhere near Liverpool. I’ve lodged a complaint.'],
  [WATERLOO]: ['Waterloo. I intend to do rather better than the last fellow.'],
  [BOND_STREET]: ['Bond Street. I can’t afford to stand here.'],
  [HOLBORN]: ['Holborn. There’s an L in it. It’s undercover.'],
};

interface DeviceVoice {
  lang: string | RegExp;
  prefer: RegExp;
  avoid: RegExp;
}

/** The voice that reads dispatches aloud, by how it's named on people's devices. */
const speech: DeviceVoice = { lang: 'en-GB', prefer: /daniel|george|ryan|male/i, avoid: /female/i };

/** Toronto's loudspeaker. Where the device has none of these, the voice above reads its lines. */
const loudspeaker: DeviceVoice = {
  lang: /^en-(CA|US)$/,
  prefer: /clara|heather|linda|samantha|ava|allison|susan|jenny|aria|zira|female/i,
  avoid: /compact/i,
};

export const radio = { temperament, shared, themed, places, shows, words, speech, loudspeaker };

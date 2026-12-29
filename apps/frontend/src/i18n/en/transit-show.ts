import * as at from '../../core/landmark-nodes';
import type { Show } from '../../core/radio-lines';

/**
 * In Toronto a raccoon is loose on the transit system, and the station loudspeaker covers the chase between
 * delays. The speaker is calm, official and always late. Gord has been waiting at the stop since before the
 * chase began. The joke is on the system and the city, never on the people who work there. Up to 95 letters each.
 */
const script: Show['script'] = {
  opening: [
    ['Attention, customers. A raccoon has entered the system without paying.', 'So that’s who the gates are for.'],
    ['Good evening. All lines are running on time.', 'Quick, somebody take a picture.'],
    ['Welcome aboard. There are no delays to report.', 'Something’s wrong. They never say that.'],
    ['Attention. A small passenger is travelling under a seat.', 'Finally, somebody found a seat.'],
    ['Customers are advised to secure their lunches.', 'You’re about a sandwich too late.'],
    ['We are investigating a tapping sound at the gates.', 'Four paws. One fare. Fair enough.'],
  ],
  taxi: [
    ['The suspect has left by City Bike.', 'His feet don’t reach the pedals. He’s still beating the streetcar.'],
    ['One bike is missing from the dock.', 'Trust a raccoon to find the one with both pedals.'],
    ['The bike lane ahead is blocked by a parked van.', 'It’s always the same van. It gets mail there.'],
    ['Customers in a hurry may wish to cycle.', 'First honest announcement in years.'],
    ['Please return all bikes to a dock.', 'Try explaining that to someone with a tree.'],
  ],
  bus: [
    ['The next streetcar arrives in two minutes.', 'It’s been two minutes since Tuesday.'],
    ['This streetcar is now going the other way. Thank you for your flexibility.', 'I was one stop from home.'],
    ['The suspect has boarded a streetcar.', 'Give it an hour. He’ll still be at that light.'],
    ['We are stopped behind a car that is turning left.', 'I’ve celebrated birthdays behind that car.'],
    ['The streetcar is making excellent time.', 'Is somebody pushing it?'],
  ],
  underground: [
    [
      'We are holding at this station to let the train ahead feel appreciated.',
      'I’d like to feel appreciated. At home.',
    ],
    ['We are holding for a delay caused by an earlier delay.', 'Go back far enough and it’s a horse.'],
    ['The suspect is on the subway. Please stand clear of the doors.', 'He’s holding them. With his tail.'],
    ['This train will now move at walking speed.', 'A lady with a stroller just waved at us. From in front.'],
    ['Please stand behind the yellow line.', 'Can we get that in raccoon?'],
  ],
  streak: [
    ['{Ride} again. That is {n} in a row.', '{N}! I’d settle for one.'],
    ['The suspect has taken the {ride} {n} times running.', 'And paid once. The transfer’s good for two hours.'],
    ['{Ride}, {ride} and {ride}. We thank him for his loyalty.', 'I’ve been loyal since 1986. Nobody’s thanked me.'],
  ],
  secret: [
    ['Shuttle buses are running. We can’t say where.', 'I was on one. I can’t say either.'],
    ['The suspect has boarded a shuttle bus.', 'Then he’s as lost as the rest of us.'],
    ['Shuttle buses will stop on the other side of the street.', 'There’s always another side of the street.'],
    ['We have lost sight of the suspect.', 'Try the lost and found. It’s open Thursdays, until about Thursday.'],
    ['Please follow the signs to the shuttle bus.', 'Somebody taped the sign to a pigeon.'],
    ['No route information is available.', 'Good to know he gets the same app as us.'],
  ],
  double: [
    ['Two streetcars are now arriving.', 'After forty minutes, here are both of them.'],
    ['The suspect has moved twice in one turn.', 'Well, the first one was full.'],
    ['Here is the next streetcar. And here is the next one.', 'And that’s it until spring.'],
    ['Our passenger has made two connections.', 'Tell him I’d like a lesson.'],
  ],
  sighting: [
    ['Service is suspended {where} due to a raccoon at track level.', 'He has right of way.'],
    ['{X} has been seen {where}. Please do not feed him.', 'Too late. He’s got my sandwich.'],
    ['Would the raccoon {where} please go to the ticket booth?', 'He’s been. He ate the tickets.'],
    ['{X}, {where}. Customers should expect delays.', 'We did. We do. We will.'],
    ['The suspect is {where}, wearing a black mask.', 'That’s his face.'],
    ['A striped tail has been reported {where}.', 'Any word on the rest of him?'],
    ['Customer assistance requested {where}.', 'If he asks for fries, say no.'],
  ],
  arrive: [
    ['{Mate} has arrived at {place}.', 'Somebody arrived? Write that down.'],
    ['Now arriving at {place}: {mate}.', 'On time? In this city? Check the ID.'],
    [
      '{Mate} is at {place}. There is no connecting service.',
      'There never is. You just stand there and connect with yourself.',
    ],
    ['{Mate} has reached {place}. Thank you for your patience.', 'I never said I was patient.'],
  ],
  'last-ticket': [
    ['{Mate} has one {ride} ticket left.', 'Don’t bend it. The machine takes that personally.'],
    ['One last {ride} ticket for {mate}.', 'I’d frame it.'],
  ],
  'out-of-tickets': [
    ['{Mate} is out of {ride} tickets. More are sold at any working machine.', 'So, no.'],
    ['No more {ride} for {mate}.', 'Walking’s faster. I’ve raced it. Twice.'],
  ],
  quiet: [
    ['The suspect has not been seen for {n} rounds.', 'Neither has the bus.'],
    ['There is no update at this time.', '{N} rounds with no update. That’s the update.'],
    ['{N} rounds without a sighting. Thank you for your patience.', 'Stop thanking me. I’ll start to expect it.'],
  ],
  soon: [
    ['The suspect will be visible at the next stop.', 'I’ll believe it when I see stripes.'],
    ['Stand behind the yellow line. A raccoon is approaching.', 'Everybody hold on to your lunch.'],
    ['Next arrival: one raccoon, in two minutes.', 'So, Thursday.'],
  ],
  late: [
    ['{Rounds} left before the end of service.', 'When did it start?'],
    ['This is the last train. {Rounds} to go.', 'After that it’s the night bus. Bring a blanket.'],
    ['{Rounds} left. Please collect your belongings.', 'I have a toque, a cold coffee and opinions.'],
    ['We are nearly at the end of the line. {Rounds} left.', 'I’ve grown this moustache since we left.'],
  ],
  idle: [
    ['The escalator at this station is now a staircase.', 'It was a staircase at my wedding.'],
    ['This station is closed this weekend. And next weekend.', 'Tell us when it’s open. It’s a shorter list.'],
    ['Construction will be finished in the spring.', 'Notice they never say which spring.'],
    ['Please move to the back of the vehicle.', 'Nobody’s ever seen the back. There may be people living there.'],
    ['Customers are reminded to be polite.', 'I said sorry to a door this morning.'],
    ['Your feedback is important to us.', 'I sent some in 1994. It’s on the streetcar.'],
    ['A mitten has been handed in at the lost and found.', 'It’s the left one. It’s always the left one.'],
    ['Snow is expected this winter.', 'Don’t tell the streetcars. They’ll panic.'],
    ['The time is now 8:52.', 'It was 8:52 an hour ago.'],
    ['The next announcement will follow shortly.', 'That’s my favourite one.'],
  ],
};

/** Said once each, whoever arrives there. Each matches what stands there in the 3D city. */
const places: Show['places'] = {
  [at.REGENTS_PARK]: [
    ['High Park. The cherry trees are in full bloom.', 'They were yesterday. It’s always yesterday.'],
  ],
  [at.MARYLEBONE]: [['The Danforth. The patios are open.', 'It’s four degrees. Everybody’s in shorts.']],
  [at.BAKER_STREET]: [['Mirvish Village. Two thousand light bulbs on one shop.', 'And my bus stop’s in the dark.']],
  [at.CAMDEN_MARKET]: [
    ['Kensington Market. Please do not move the parked car.', 'You couldn’t. It’s got a tree in it.'],
  ],
  [at.KINGS_CROSS]: [['Union Station. Please follow the temporary signs.', 'I followed them. I’m back here.']],
  [at.NOTTING_HILL]: [['Cabbagetown. A historic neighbourhood.', 'I asked for a cabbage. It’s all kale now.']],
  [at.HYDE_PARK]: [
    ['Centre Island. Please do not miss the last ferry.', 'My uncle missed it. He’s a lighthouse keeper now.'],
  ],
  [at.OXFORD_CIRCUS]: [
    ['Yonge and Bloor. Please let customers off first.', 'Nobody’s ever got off. We just change places.'],
  ],
  [at.CHINATOWN]: [
    ['Chinatown. Change here for the Spadina streetcar.', 'Order the dumplings. You’ve got time for dessert.'],
  ],
  [at.PICCADILLY_CIRCUS]: [
    [
      'Sankofa Square. It used to have another name.',
      'I still use the old one. At my age you only learn a square once.',
    ],
  ],
  [at.TRAFALGAR_SQUARE]: [
    ['Nathan Phillips Square. The large sign says TORONTO.', 'That’s so the streetcars know when to stop.'],
  ],
  [at.COVENT_GARDEN]: [
    ['St. Lawrence Market. Peameal bacon on a bun.', 'The one thing in this city that comes when you ask for it.'],
  ],
  [at.LEICESTER_SQUARE]: [
    ['King West. The film festival is showing ‘The Long Delay’.', 'Four hours. I thought it was the news.'],
  ],
  [at.NATURAL_HISTORY_MUSEUM]: [
    ['The ROM. The skeleton in the hall is a blue whale.', 'I thought it was the last fellow in line.'],
  ],
  [at.BUCKINGHAM_PALACE]: [
    ['Casa Loma. A castle with ninety-eight rooms.', 'He ran out of money and had to move. Very Toronto.'],
  ],
  [at.SOMERSET_HOUSE]: [
    ['Harbourfront. The rink is open.', 'That ice machine’s the only vehicle in town that’s on schedule.'],
  ],
  [at.MILE_END]: [['The Distillery. Please mind the cobblestones.', 'Eleven weddings a day, and one photograph.']],
  [at.WESTMINSTER]: [['Old City Hall. Please set your watch by the clock.', 'I did. I was early for work. By a week.']],
  [at.TOWER_BRIDGE]: [['The Cherry Street Bridge is up for a passing ship.', 'The ship passed on Tuesday.']],
  [at.TOWER_HILL]: [['Fort York. Under siege since 1813.', 'By condos.']],
  [at.ST_PAULS]: [['The SkyDome. It has a newer name.', 'Has it? Nobody’s mentioned it.']],
  [at.BANK]: [['Bay Street. The markets are closed.', 'So’s the elevator.']],
  [at.LIVERPOOL_STREET]: [
    ['Eglinton. The new line is now open.', 'My kid was born when they started digging. He shaves now.'],
  ],
  [at.WATERLOO]: [
    ['The Ex. Deep-fried butter is sold by the big wheel.', 'You eat one, and you can feel summer ending.'],
  ],
  [at.BOND_STREET]: [
    ['Yorkville. Please do not lean on the sports cars.', 'I bought a coffee here once. I’m still paying it off.'],
  ],
  [at.BATTERSEA]: [
    [
      'The Hearn. An empty power station with a very tall chimney.',
      'Somebody’s got plans for it. Somebody always has.',
    ],
  ],
  [at.HOLBORN]: [['Osgoode Hall. The gates were built to keep out cows.', 'Well, it nearly worked.']],
};

/** The speaker asks whoever caught him, who answers. `{where}` is where it happened. Up to 70 letters each. */
const sofa: Show['sofa'] = [
  ['{Mate}, how would you rate your arrest today?', 'Four stars. We waited a while for it.'],
  ['Where did you catch the suspect?', '{Where}. We were both waiting for the streetcar.'],
  ['Was the raccoon on time?', 'He was early. Nobody knew what to do.'],
  ['What did the suspect say?', 'He asked if his transfer was still good.'],
  ['Would you recommend this chase to a friend?', 'Only if they have a car.'],
  ['Did you find our signs helpful?', 'We found one. It pointed at a wall.'],
  ['Is there anything in the suggestion box?', 'Him. He lives in there.'],
  ['Please give the reason for your delay.', 'Raccoon.'],
  ['How did you know it was him?', 'He washed his hands in my coffee.'],
  ['Any advice for commuters?', 'Double knot the bag with the muffins.'],
];

/** When he got away. Up to 75 letters each. */
const standBy: Show['standBy'] = {
  title: 'Not in service',
  notes: [
    'We apologise for the inconvenience. The raccoon does not.',
    'Shuttle buses will take the detectives home. Eventually.',
    'He was last seen on a streetcar, so he can’t have gone far.',
    'Please check your green bin. Then check who’s holding the lid.',
    'Thank you for your patience. We have used all of it.',
    'The chase will resume in two minutes.',
  ],
};

export const transit: Show = {
  live: 'ALERT',
  host: 'Station speaker',
  foil: 'Gord',
  channel: 'Station announcements',
  sofaTitle: 'Customer satisfaction survey',
  sofa,
  standBy,
  script,
  places,
};

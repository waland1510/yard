import type { ThemeName } from '../../core/theme-registry';
import type { Person } from '../facts';
import { themes } from './themes';

/** `how` is how to earn it. What everybody starts with has none. */
const outfits = {
  trench: { name: 'The Trench Coat', line: 'Collar up. Briefcase full of somebody else’s papers.' },
  tourist: { name: 'Lost Tourist', line: 'Asks detectives the way. Goes the other one.' },
  jogger: {
    name: 'Midnight Jogger',
    line: 'Nobody stops a man who is clearly in training.',
    how: 'Become a Fare Dodger. He runs because he hasn’t paid.',
  },
  sweep: {
    name: 'Chimney Sweep',
    line: 'Leaves by the roof. Leaves a mess.',
    how: 'Become a Cat Burglar. They keep meeting on the same roofs.',
  },
  gent: {
    name: 'City Gent',
    line: 'Under the bowler, a smaller bowler.',
    how: 'Win the Close Shave medal. Mind the moustache.',
  },
  pearly: {
    name: 'Pearly King',
    line: 'Four thousand buttons, and not one of them quiet.',
    how: 'Become a Getaway Artist. Sewing on the buttons takes that long.',
  },
  beefeater: {
    name: 'Beefeater',
    line: 'Counts the Crown Jewels nightly. One fewer each time.',
    how: 'Become Crown Jeweller. The Tower doesn’t check references.',
  },
  'phone-box': {
    name: 'Phone Box',
    line: 'Stands perfectly still until you’ve finished your call.',
    how: 'Win The Ghost medal. Nobody looks twice at a phone box.',
  },
  snowman: {
    name: 'Snowman',
    line: 'Perfect until about half past ten, when the sun comes round.',
    how: 'Do Switching On, London’s winter mission. Bring your own carrot.',
  },
  tulip: {
    name: 'Potted Tulip',
    line: 'Stays where he’s put. Somebody keeps watering him.',
    how: 'Do Pollen Count, London’s spring mission. Mind the bees.',
  },
  'ice-cream': {
    name: 'Two Scoops',
    line: 'Nobody chases an ice cream. They queue for it.',
    how: 'Do Strawberries and Cream, London’s summer mission. Keep out of the sun.',
  },
  bedsheet: {
    name: 'Hotel Ghost',
    line: 'One sheet, two holes, no imagination. It works every time.',
    how: 'Do The Ghost Walk, London’s autumn mission. The hotel would like its sheet back.',
  },
  'dark-robes': { name: 'Darkest Robes', line: 'Laughs at her own jokes. Nobody asks which.' },
  witch: { name: 'Midnight Robes', line: 'The broom is for emergencies. And corners.' },
  prisoner: {
    name: 'Last Season’s Stripes',
    line: 'Left the island without checking out.',
    how: 'Become a Fare Dodger. The prison boat hasn’t been paid either.',
  },
  seeker: {
    name: 'Reserve Seeker',
    line: 'Catches small, shiny things. Sometimes even at the match.',
    how: 'Become a Safe-Cracker. Both jobs are all in the fingers.',
  },
  armour: {
    name: 'Suit of Armour',
    line: 'Stands in a corridor for centuries. Squeaks once.',
    how: 'Win The Grand Tour medal. Every castle has room for one more.',
  },
  stage: { name: 'The Encore', line: 'Left by the stage door. Still in costume.' },
  pink: { name: 'Hot Pink Getaway', line: 'If you can’t hide, coordinate.' },
  roller: {
    name: 'Roller Disco',
    line: 'Eight wheels. No brakes.',
    how: 'Become a Fare Dodger. Skates don’t need a ticket.',
  },
  astronaut: {
    name: 'Pink Astronaut',
    line: 'One small step. Then a very long run.',
    how: 'Become a Safe-Cracker. The helmet shuts like one.',
  },
  flamingo: {
    name: 'Pool Party',
    line: 'The flamingo saw nothing.',
    how: 'Win the Double Trouble medal. One for you, one for the flamingo.',
  },
  president: { name: 'Presidential White', line: 'A fresh rose in the lapel. Don’t ask what it covers.' },
  usher: { name: 'Borrowed Usher', line: 'White and gold, from the laundry basket marked XXL.' },
  'grand-wig': {
    name: 'Front-Row Wig',
    line: 'With a wig like this, nobody looks at the beard.',
    how: 'Become a Fare Dodger. The wig needs a seat of its own.',
  },
  candelabra: {
    name: 'Table Centrepiece',
    line: 'Three candles. One of them always gives up first.',
    how: 'Become a Safe-Cracker. The banqueting hall had a surprisingly good lock.',
  },
  weathercock: {
    name: 'Town Hall Weathercock',
    line: 'Always knows which way the wind blows.',
    how: 'Win the Gone by Morning medal. By sunrise the roof was missing its rooster.',
  },
  commuter: { name: 'Ordinary Commuter', line: 'Coat, briefcase, tail. Nothing to see here.' },
  goalie: { name: 'Practice Goalie', line: 'The mask goes on over the mask.' },
  inspector: {
    name: 'Hi-Vis Inspector',
    line: 'Carries a clipboard. No door in the city has ever questioned it.',
    how: 'Become a Fare Dodger. Nobody checks the ticket of whoever checks tickets.',
  },
  'green-bin': {
    name: 'Green Bin',
    line: 'Collected on Wednesday. Gone by Tuesday.',
    how: 'Become a Safe-Cracker. The lid is the harder of the two.',
  },
  stacked: {
    name: 'Three in a Coat',
    line: 'The top one does the talking. The bottom one does the walking. The middle one regrets this.',
    how: 'Win The Grand Tour medal. It takes three to carry the map.',
  },
  'four-coats': {
    name: 'Four Coats',
    line: 'Warm enough for January. Can’t put his arms down until April.',
    how: 'Do Skates Not Included, Toronto’s winter mission. Dress in layers. All of them.',
  },
  'cherry-tree': {
    name: 'Cherry Tree',
    line: 'Four thousand people took his picture. He should have charged.',
    how: 'Do Peak Bloom, Toronto’s spring mission. The bird comes with it.',
  },
  'traffic-cone': {
    name: 'Traffic Cone',
    line: 'Stood on one corner for eleven weeks. Nobody asked why.',
    how: 'Do Construction Season, Toronto’s summer mission. It ends eventually.',
  },
  pumpkin: {
    name: 'Pumpkin',
    line: 'Hollowed out by the wearer. He’d do it again.',
    how: 'Do Fattening Up, Toronto’s autumn mission. Keep the candle away from the tail.',
  },
};

const vehicles = {
  standard: {
    taxi: { name: 'Yellow cab', line: 'Easy to hail. Easy to describe to the police.' },
    bus: { name: 'Red bus', line: 'Three of these will be along in a minute.' },
    underground: { name: 'Modern station', line: 'Mind the gap.' },
    river: { name: 'Thames clipper', line: 'Only Mr. X ever catches it.' },
  },
  black: { name: 'Black cab', line: 'Knows a short cut. It isn’t.' },
  jack: {
    name: 'Union Jack cab',
    line: 'Blends in at royal weddings.',
    how: 'Become a Detective Sergeant. The stripes come with a flag.',
  },
  wartime: {
    name: 'Wartime bus',
    line: 'Lights out, netting up, still late.',
    how: 'Become a Detective Inspector. It has been waiting for one since 1941.',
  },
  christmas: {
    name: 'Christmas bus',
    line: 'Every light works. Nobody can find the bell.',
    how: 'Win the Team Effort medal. Somebody has to hold the ladder.',
  },
  steam: {
    name: 'Steam-age station',
    line: 'Opened in 1863. The smoke is still leaving.',
    how: 'Become a Detective Constable. New constables start at the bottom.',
  },
  barge: {
    name: 'Royal barge',
    line: 'Needs eight oarsmen. You have a briefcase.',
    how: 'Win the River Rat medal. Rats travel first class.',
  },
};

/** The wardrobe's own signs. Its tabs, one for each world, have room for about 14 letters. */
const room = {
  title: 'Wardrobe',
  close: 'Close the wardrobe',
  worlds: 'World',
  world: (theme: ThemeName) => (theme === 'classic' ? 'London' : themes[theme].name),
  inUse: 'In use',
  owned: 'Yours',
  locked: 'Not yet yours',
  disguises: 'Disguises',
  disguisesFor: (culprit: Person) => `Disguises for ${culprit.name}`,
  disguisesNote: 'Only you see these. The detectives always see the first one.',
  vehicles: 'Vehicles',
  fleet: 'Your getaway fleet',
  garage: { taxi: 'Taxis', bus: 'Buses', underground: 'Underground', river: 'River' },
  fleetNote: 'They’re on the streets whenever you play as Mr. X. Detectives get plain ones.',
};

export const wardrobe = { outfits, vehicles, room };

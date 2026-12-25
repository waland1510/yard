import type { ThemeName, ThemeTransportLabels } from '../../core/theme-registry';

interface ThemeWording {
  name: string;
  culprit: string;
  /** Detectives 1 to 5. */
  detectives: readonly [string, string, string, string, string];
  transportation: ThemeTransportLabels;
  /** At most 8 letters each, and all different. */
  transportationShort: ThemeTransportLabels;
}

export const themes: Record<ThemeName, ThemeWording> = {
  classic: {
    name: 'Classic',
    culprit: 'Mr. X',
    detectives: ['Hunch', 'Pearl', 'Bailey', 'Docket', 'Trifle'],
    transportation: {
      taxi: 'Taxi',
      bus: 'Bus',
      underground: 'Underground',
      secret: 'Secret',
      double: 'Double',
      river: 'River',
    },
    transportationShort: {
      taxi: 'Taxi',
      bus: 'Bus',
      underground: 'Tube',
      secret: 'Secret',
      double: 'Double',
      river: 'Ferry',
    },
  },
  'harry-potter': {
    name: 'Harry Potter',
    culprit: 'Bellatrix',
    detectives: ['Harry', 'Hermione', 'Ron', 'Mad-Eye', 'Tonks'],
    transportation: {
      taxi: 'Apparition',
      bus: 'Knight Bus',
      underground: 'Floo Network',
      secret: 'Invisibility Cloak',
      double: 'Time-Turner',
      river: 'Portkey',
    },
    transportationShort: {
      taxi: 'Apparate',
      bus: 'Knight',
      underground: 'Floo',
      secret: 'Cloak',
      double: 'Turner',
      river: 'Portkey',
    },
  },
  barbie: {
    name: 'Barbie World',
    culprit: 'Dazzle',
    detectives: ['Marlo', 'Juno', 'Priya', 'Beau', 'Odette'],
    transportation: {
      taxi: 'Pink Convertible',
      bus: 'Dream Camper',
      underground: 'Dream Slide',
      secret: 'Disguise',
      double: 'Glam Dash',
      river: 'Pink Yacht',
    },
    transportationShort: {
      taxi: 'Car',
      bus: 'Camper',
      underground: 'Slide',
      secret: 'Disguise',
      double: 'Dash',
      river: 'Yacht',
    },
  },
  'hunger-games': {
    name: 'Hunger Games',
    culprit: 'Snow',
    detectives: ['Katniss', 'Peeta', 'Gale', 'Finnick', 'Johanna'],
    transportation: {
      taxi: 'Chariot',
      bus: 'Hovercraft',
      underground: 'Tribute Train',
      secret: 'Silver Parachute',
      double: 'Quarter Quell',
      river: 'District 4 Boat',
    },
    transportationShort: {
      taxi: 'Chariot',
      bus: 'Hover',
      underground: 'Train',
      secret: 'Chute',
      double: 'Quell',
      river: 'D4 Boat',
    },
  },
  toronto: {
    name: 'Toronto',
    culprit: 'Rocco',
    detectives: ['Queenie', 'Duff', 'Dina', 'Winston', 'Roncy'],
    transportation: {
      taxi: 'City Bike',
      bus: 'Streetcar',
      underground: 'Subway',
      secret: 'Shuttle Bus',
      double: 'Streetcar Pair',
      river: 'Island Ferry',
    },
    transportationShort: {
      taxi: 'Bike',
      bus: '501 Car',
      underground: 'Subway',
      secret: 'Shuttle',
      double: 'Pair',
      river: 'Ferry',
    },
  },
};

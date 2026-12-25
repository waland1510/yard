export interface Theme {
  name: string;
  characters: {
    culprit: {
      name: string;
      image: string;
    };
    detectives: {
      name: string;
      image: string;
    }[];
  };
  transportation: {
    taxi: string;
    bus: string;
    underground: string;
    secret: string;
    double: string;
    river: string;
  };
}

export const themes: Record<string, Theme> = {
  classic: {
    name: 'Classic',
    characters: {
      culprit: { name: 'Mr. X', image: '/images/classic/mr-x.webp' },
      detectives: [
        { name: 'Hunch', image: '/images/classic/hunch.webp' },
        { name: 'Pearl', image: '/images/classic/pearl.webp' },
        { name: 'Bailey', image: '/images/classic/bailey.webp' },
        { name: 'Docket', image: '/images/classic/docket.webp' },
        { name: 'Trifle', image: '/images/classic/trifle.webp' },
      ],
    },
    transportation: {
      taxi: 'Taxi',
      bus: 'Bus',
      underground: 'Underground',
      secret: 'Secret',
      double: 'Double',
      river: 'River',
    },
  },
  'harry-potter': {
    name: 'Harry Potter',
    characters: {
      culprit: { name: 'Bellatrix', image: '/images/harry-potter/bellatrix.webp' },
      detectives: [
        { name: 'Harry', image: '/images/harry-potter/harry.webp' },
        { name: 'Hermione', image: '/images/harry-potter/hermione.webp' },
        { name: 'Ron', image: '/images/harry-potter/ron.webp' },
        { name: 'Mad-Eye', image: '/images/harry-potter/mad-eye.webp' },
        { name: 'Tonks', image: '/images/harry-potter/tonks.webp' },
      ],
    },
    transportation: {
      taxi: 'Apparition',
      bus: 'Knight Bus',
      underground: 'Floo Network',
      secret: 'Invisibility Cloak',
      double: 'Time-Turner',
      river: 'Portkey',
    },
  },
  barbie: {
    name: 'Barbie World',
    characters: {
      culprit: { name: 'Dazzle', image: '/images/barbie/dazzle.webp' },
      detectives: [
        { name: 'Marlo', image: '/images/barbie/marlo.webp' },
        { name: 'Juno', image: '/images/barbie/juno.webp' },
        { name: 'Priya', image: '/images/barbie/priya.webp' },
        { name: 'Beau', image: '/images/barbie/beau.webp' },
        { name: 'Odette', image: '/images/barbie/odette.webp' },
      ],
    },
    transportation: {
      taxi: 'Pink Convertible',
      bus: 'Dream Camper',
      underground: 'Dream Slide',
      secret: 'Disguise',
      double: 'Glam Dash',
      river: 'Pink Yacht',
    },
  },
  'hunger-games': {
    name: 'Hunger Games',
    characters: {
      culprit: { name: 'Snow', image: '/images/hunger-games/snow.webp' },
      detectives: [
        { name: 'Katniss', image: '/images/hunger-games/katniss.webp' },
        { name: 'Peeta', image: '/images/hunger-games/peeta.webp' },
        { name: 'Gale', image: '/images/hunger-games/gale.webp' },
        { name: 'Finnick', image: '/images/hunger-games/finnick.webp' },
        { name: 'Johanna', image: '/images/hunger-games/johanna.webp' },
      ],
    },
    transportation: {
      taxi: 'Chariot',
      bus: 'Hovercraft',
      underground: 'Tribute Train',
      secret: 'Silver Parachute',
      double: 'Quarter Quell',
      river: 'District 4 Boat',
    },
  },
  toronto: {
    name: 'Toronto',
    characters: {
      culprit: { name: 'Rocco', image: '/images/toronto/rocco.webp' },
      detectives: [
        { name: 'Queenie', image: '/images/toronto/queenie.webp' },
        { name: 'Duff', image: '/images/toronto/duff.webp' },
        { name: 'Dina', image: '/images/toronto/dina.webp' },
        { name: 'Winston', image: '/images/toronto/winston.webp' },
        { name: 'Roncy', image: '/images/toronto/roncy.webp' },
      ],
    },
    transportation: {
      taxi: 'City Bike',
      bus: 'Streetcar',
      underground: 'Subway',
      secret: 'Shuttle Bus',
      double: 'Streetcar Pair',
      river: 'Island Ferry',
    },
  },
};

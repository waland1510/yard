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
      culprit: { name: 'Mr. X', image: '/images/culprit.png' },
      detectives: [
        { name: 'Detective 1', image: '/images/detective1.png' },
        { name: 'Detective 2', image: '/images/detective2.png' },
        { name: 'Detective 3', image: '/images/detective3.png' },
        { name: 'Detective 4', image: '/images/detective4.png' },
        { name: 'Detective 5', image: '/images/detective5.png' },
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
      culprit: { name: 'Dazzle', image: '/images/barbie/dazzle.svg' },
      detectives: [
        { name: 'Marlo', image: '/images/barbie/marlo.svg' },
        { name: 'Juno', image: '/images/barbie/juno.svg' },
        { name: 'Priya', image: '/images/barbie/priya.svg' },
        { name: 'Beau', image: '/images/barbie/beau.svg' },
        { name: 'Odette', image: '/images/barbie/odette.svg' },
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
      culprit: { name: 'Snow', image: '/images/hunger-games/snow.svg' },
      detectives: [
        { name: 'Katniss', image: '/images/hunger-games/katniss.svg' },
        { name: 'Peeta', image: '/images/hunger-games/peeta.svg' },
        { name: 'Gale', image: '/images/hunger-games/gale.svg' },
        { name: 'Finnick', image: '/images/hunger-games/finnick.svg' },
        { name: 'Johanna', image: '/images/hunger-games/johanna.svg' },
      ],
    },
    transportation: {
      taxi: 'Chariot',
      bus: 'Peacekeeper Truck',
      underground: 'Tribute Train',
      secret: 'Camouflage',
      double: 'Sponsor Gift',
      river: 'Hovercraft',
    },
  },
};

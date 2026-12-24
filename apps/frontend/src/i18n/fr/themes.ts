import type { Wording } from '../wording';

export const themes: Wording['themes'] = {
  classic: {
    name: 'Classique',
    culprit: 'Mister X',
    detectives: ['Détective 1', 'Détective 2', 'Détective 3', 'Détective 4', 'Détective 5'],
    transportation: {
      taxi: 'Taxi',
      bus: 'Bus',
      underground: 'Métro',
      secret: 'Secret',
      double: 'Double',
      river: 'Bateau',
    },
    transportationShort: {
      taxi: 'Taxi',
      bus: 'Bus',
      underground: 'Métro',
      secret: 'Secret',
      double: 'Double',
      river: 'Bateau',
    },
  },
  'harry-potter': {
    name: 'Harry Potter',
    culprit: 'Bellatrix',
    detectives: ['Harry', 'Hermione', 'Ron', 'Fol Œil', 'Tonks'],
    transportation: {
      taxi: 'Transplanage',
      bus: 'Magicobus',
      underground: 'Réseau de Cheminette',
      secret: 'Cape d’invisibilité',
      double: 'Retourneur de temps',
      river: 'Portoloin',
    },
    transportationShort: {
      taxi: 'Transpl.',
      bus: 'Magicobus',
      underground: 'Cheminée',
      secret: 'Cape',
      double: 'Sablier',
      river: 'Portoloin',
    },
  },
  barbie: {
    name: 'Monde de Barbie',
    culprit: 'Dazzle',
    detectives: ['Marlo', 'Juno', 'Priya', 'Beau', 'Odette'],
    transportation: {
      taxi: 'Cabriolet rose',
      bus: 'Camping-star',
      underground: 'Toboglam',
      secret: 'Déguisement',
      double: 'Sprint glamour',
      river: 'Yacht rose',
    },
    transportationShort: {
      taxi: 'Cabrio',
      bus: 'Camping',
      underground: 'Toboglam',
      secret: 'Costume',
      double: 'Sprint',
      river: 'Yacht',
    },
  },
};

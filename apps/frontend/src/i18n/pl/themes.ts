import type { Wording } from '../wording';

export const themes: Wording['themes'] = {
  classic: {
    name: 'Klasyka',
    culprit: 'Mister X',
    detectives: ['Detektyw 1', 'Detektyw 2', 'Detektyw 3', 'Detektyw 4', 'Detektyw 5'],
    transportation: {
      taxi: 'Taksówka',
      bus: 'Autobus',
      underground: 'Metro',
      secret: 'Tajny bilet',
      double: 'Podwójny ruch',
      river: 'Prom',
    },
    transportationShort: {
      taxi: 'Taxi',
      bus: 'Autobus',
      underground: 'Metro',
      secret: 'Tajny',
      double: 'Podwójny',
      river: 'Prom',
    },
  },
  'harry-potter': {
    name: 'Harry Potter',
    culprit: 'Bellatriks',
    detectives: ['Harry', 'Hermiona', 'Ron', 'Szalonooki', 'Tonks'],
    transportation: {
      taxi: 'Teleportacja',
      bus: 'Błędny Rycerz',
      underground: 'Sieć Fiuu',
      secret: 'Peleryna-niewidka',
      double: 'Zmieniacz czasu',
      river: 'Świstoklik',
    },
    transportationShort: {
      taxi: 'Teleport',
      bus: 'Rycerz',
      underground: 'Fiuu',
      secret: 'Peleryna',
      double: 'Czas',
      river: 'Świst',
    },
  },
  barbie: {
    name: 'Świat Barbie',
    culprit: 'Dazzle',
    detectives: ['Marlo', 'Juno', 'Priya', 'Beau', 'Odette'],
    transportation: {
      taxi: 'Różowy kabriolet',
      bus: 'Kamper Marzeń',
      underground: 'Zjeżdżalnia Marzeń',
      secret: 'Przebranie',
      double: 'Sprint w szpilkach',
      river: 'Różowy jacht',
    },
    transportationShort: {
      taxi: 'Kabrio',
      bus: 'Kamper',
      underground: 'Zjazd',
      secret: 'Kostium',
      double: 'Sprint',
      river: 'Jacht',
    },
  },
};

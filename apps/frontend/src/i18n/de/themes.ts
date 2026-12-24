import type { Wording } from '../wording';

export const themes: Wording['themes'] = {
  classic: {
    name: 'Klassisch',
    culprit: 'Mister X',
    detectives: ['Detektiv 1', 'Detektiv 2', 'Detektiv 3', 'Detektiv 4', 'Detektiv 5'],
    transportation: {
      taxi: 'Taxi',
      bus: 'Bus',
      underground: 'U-Bahn',
      secret: 'Geheimticket',
      double: 'Doppelzug',
      river: 'Fähre',
    },
    transportationShort: {
      taxi: 'Taxi',
      bus: 'Bus',
      underground: 'U-Bahn',
      secret: 'Geheim',
      double: 'Doppel',
      river: 'Fähre',
    },
  },
  'harry-potter': {
    name: 'Harry Potter',
    culprit: 'Bellatrix',
    detectives: ['Harry', 'Hermine', 'Ron', 'Mad-Eye', 'Tonks'],
    transportation: {
      taxi: 'Apparieren',
      bus: 'Fahrender Ritter',
      underground: 'Flohnetzwerk',
      secret: 'Tarnumhang',
      double: 'Zeitumkehrer',
      river: 'Portschlüssel',
    },
    transportationShort: {
      taxi: 'Appar.',
      bus: 'Ritter',
      underground: 'Floh',
      secret: 'Umhang',
      double: 'Umkehrer',
      river: 'Schlüssel',
    },
  },
  barbie: {
    name: 'Barbie-Welt',
    culprit: 'Dazzle',
    detectives: ['Marlo', 'Juno', 'Priya', 'Beau', 'Odette'],
    transportation: {
      taxi: 'Pinkmobil',
      bus: 'Traumcamper',
      underground: 'Traumrutsche',
      secret: 'Verkleidung',
      double: 'Glitzersprint',
      river: 'Traumyacht',
    },
    transportationShort: {
      taxi: 'Cabrio',
      bus: 'Camper',
      underground: 'Rutsche',
      secret: 'Kostüm',
      double: 'Sprint',
      river: 'Yacht',
    },
  },
};

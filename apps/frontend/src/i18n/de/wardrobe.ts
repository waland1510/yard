import type { Wording } from '../wording';
import { career } from './career';
import { medals } from './medals';
import { themes } from './themes';

const [, assistant, sergeant, inspector] = career.ranks.detective.map(({ title }) => title);
const [, dodger, climber, , artist, , jeweller] = career.ranks.fugitive.map(({ title }) => title);
const medal = (id: keyof typeof medals) => `Hol dir die Medaille „${medals[id].name}“.`;

export const wardrobe: Wording['wardrobe'] = {
  outfits: {
    trench: { name: 'Der Trenchcoat', line: 'Kragen hoch. Aktentasche voll mit fremden Papieren.' },
    tourist: { name: 'Verirrter Tourist', line: 'Fragt Detektive nach dem Weg. Nimmt den anderen.' },
    jogger: {
      name: 'Mitternachtsjogger',
      line: 'Wer so offensichtlich trainiert, wird nicht angehalten.',
      how: `Werde ${dodger}. Er rennt, weil er nicht bezahlt hat.`,
    },
    sweep: {
      name: 'Schornsteinfeger',
      line: 'Bringt Glück. Vor allem sich selbst.',
      how: `Werde ${climber}. Man trifft sich ständig auf denselben Dächern.`,
    },
    gent: {
      name: 'Feiner Herr',
      line: 'Unter der Melone: eine kleinere Melone.',
      how: `${medal('close-shave')} Vorsicht, Schnurrbart.`,
    },
    pearly: {
      name: 'Knopfkönig',
      line: 'Viertausend Knöpfe, und nicht einer davon ist leise.',
      how: `Werde ${artist}. So lange dauert das Annähen der Knöpfe.`,
    },
    beefeater: {
      name: 'Beefeater',
      line: 'Zählt jede Nacht die Kronjuwelen. Jedes Mal eins weniger.',
      how: `Werde ${jeweller}. Der Tower prüft keine Zeugnisse.`,
    },
    'phone-box': {
      name: 'Telefonzelle',
      line: 'Rührt sich nicht, bis du aufgelegt hast. Fasse dich kurz!',
      how: `${medal('ghost')} Nach einer Telefonzelle dreht sich keiner um.`,
    },
    witch: { name: 'Mitternachtsrobe', line: 'Der Besen ist für Notfälle. Und für die Ecken.' },
    pink: { name: 'Flucht in Pink', line: 'Wenn schon auffallen, dann farblich abgestimmt.' },
  },
  vehicles: {
    standard: {
      taxi: { name: 'Gelbes Taxi', line: 'Leicht zu finden. Auch für die Polizei.' },
      bus: { name: 'Roter Bus', line: 'Gleich kommen drei davon auf einmal.' },
      underground: { name: 'Moderne Station', line: 'Vorsicht an der Bahnsteigkante.' },
      river: { name: 'Themsefähre', line: 'Die erwischt immer nur Mister X.' },
    },
    black: { name: 'Schwarzes Taxi', line: 'Kennt eine Abkürzung. Es ist keine.' },
    jack: {
      name: 'Union-Jack-Taxi',
      line: 'Unauffällig. Bei königlichen Hochzeiten.',
      how: `Werde ${sergeant}. Zu den Streifen gibt es eine Flagge dazu.`,
    },
    wartime: {
      name: 'Bus von 1941',
      line: 'Licht aus, Netze vor den Scheiben, trotzdem zu spät.',
      how: `Werde ${inspector}. Der Bus wartet seit 1941 auf einen.`,
    },
    christmas: {
      name: 'Weihnachtsbus',
      line: 'Jedes Lämpchen brennt. Nur den Halteknopf findet keiner.',
      how: `${medal('team-effort')} Einer muss die Leiter halten.`,
    },
    steam: {
      name: 'Dampflok-Station',
      line: 'Eröffnet 1863. Der Rauch zieht noch ab.',
      how: `Werde ${assistant}. Wer neu ist, fängt ganz unten an.`,
    },
    barge: {
      name: 'Königliche Barke',
      line: 'Braucht acht Ruderer. Du hast eine Aktentasche.',
      how: `${medal('river-rat')} Ratten reisen erster Klasse.`,
    },
  },
  room: {
    title: 'Kleiderschrank',
    close: 'Schrank schließen',
    worlds: 'Welt',
    world: (theme) => (theme === 'classic' ? 'London' : themes[theme].name),
    inUse: 'Im Einsatz',
    owned: 'Gehört dir',
    locked: 'Noch nicht deins',
    disguises: 'Verkleidungen',
    disguisesFor: (culprit) => `Verkleidungen für ${culprit.name}`,
    disguisesNote: 'Die siehst nur du. Für die Detektive bleibt es immer der Trenchcoat.',
    vehicles: 'Fahrzeuge',
    fleet: 'Dein Fluchtfuhrpark',
    garage: { taxi: 'Taxis', bus: 'Busse', underground: 'U-Bahn', river: 'Themse' },
    fleetNote: 'Er ist unterwegs, sobald du Mister X spielst. Detektive kriegen die Standardausführung.',
  },
};

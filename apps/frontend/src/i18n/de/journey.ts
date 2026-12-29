import type { JourneyScript } from '../../core/journey-lines';
import type { TransportKind } from '../../core/map-data';
import type { ThemeName } from '../../core/theme-registry';
import type { Stop, Words } from '../facts';
import type { Wording } from '../wording';
import { slots } from './cases';
import { nameOf, placeForms, whereIs } from './places';

/** The cabbie speaks a little Berlinerisch, as London cabbies always have in German films. */
const classic: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Taxifahrer',
    lines: [
      'Sie glauben nicht, wen ick hier schon alles hinten drin hatte.',
      '{place}? Da kenn ick ’ne Abkürzung. Dit sagen alle.',
      'Mörderischer Verkehr heute. Nur so ’ne Redensart, {you:Chef|Chefin}.',
      '{place}, wird jemacht. Die Scheibenwischer quietschen immer so.',
    ],
    detective: [
      '„Folgen Sie dem Wagen!“ Dreißig Jahre hab ick darauf jewartet.',
      'Schon wieder entwischt? Ick hätt ja am Fluss jeguckt.',
    ],
    culprit: [
      'Sie sehen aus wie der Kerl auf den Plakaten. Nüscht für unjut.',
      'Schicker Hut. Sehr, wie sagt man, verdächtig.',
    ],
    hushed: [
      'Licht aus, Uhr aus. Ick hab Sie nie jesehen.',
      'Bar, keine Namen, und mein Jedächtnis is miserabel.',
      'Kopf runter, {you:Chef|Chefin}. Blaulicht von links.',
    ],
  },
  bus: {
    speaker: 'Schaffner',
    lines: [
      'Gut festhalten! Nächster Halt: {place}.',
      'Oben, ganz vorne. Schönere Aussicht gibt’s in London nicht.',
      'Einer geht noch rein! Nächster Halt: {place}.',
      'Ting, ting! Das ist dem Fahrer sein Lieblingslied.',
    ],
    detective: ['Detektive fahren frei. Aber nur, wenn sie ihn kriegen.'],
    culprit: ['Die Fahrscheine, bitte! Ja, Sie, hinter der Zeitung.'],
    hushed: [
      'Auf die Rückbank guckt nie einer. Setzen Sie sich da hin.',
      'Ich loche das Ticket. Vom Lesen war nie die Rede.',
      'Kragen hoch, {you:der Herr|die Dame}. {place}, und kein Wort.',
    ],
  },
  underground: {
    speaker: 'Durchsage',
    lines: [
      'Nächste Station: {place}.',
      'Nächste Station: {place}. Bitte lassen Sie die Ganoven zuerst aussteigen.',
      'Nächste Station: {place}. Mäntel zu, Kragen hoch.',
      'Zurückbleiben, bitte! Nächster Halt {place}. Herumlungern untersagt.',
    ],
    hushed: [
      'Nächste Station: {place}. Die Kamera dort ist defekt.',
      'Letzter Wagen, ganz hinten. Als Nächstes: {place}.',
      '{place}. Hier haben Sie Anschluss an nichts Bestimmtes.',
    ],
  },
  river: {
    speaker: 'Fährmann',
    lines: [
      '{place} auf dem Wasserweg. Hier sucht keiner nach Fußspuren.',
      'Auf dem Fluss brennt keine Laterne. Und ich frag auch nichts.',
      'Vorsicht, nasse Stufe. Und Vorsicht, wer da auf der Brücke steht.',
      'Ebbe und dicker Nebel. Ich würde sagen, Sie waren nie hier.',
    ],
    hushed: [],
  },
};

const harryPotter: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Apparieren',
    lines: [
      'Einatmen, festhalten und möglichst in einem Stück ankommen.',
      'Denk ganz fest an {place.den}. Und jetzt nicht niesen.',
      'Auf der Stelle drehen. Die Augenbrauen kommen hoffentlich nach.',
    ],
    hushed: ['Erst der Umhang, dann verschwinden. {place}, und leise.'],
  },
  bus: {
    speaker: 'Bibliothekarin',
    lines: [
      'Vorsicht mit den Bücherwagen, in den Kurven wandern sie.',
      'Nächster Halt: {place}! Und das Lesezeichen nicht vergessen.',
      'Quer durch London in vier Sekunden. Bremsen kostet extra.',
    ],
    hushed: ['Unter den Umhang, hinterstes Regal. {place}, und kein Mucks.'],
  },
  underground: {
    speaker: 'Flohnetzwerk',
    lines: [
      'Deutlich sprechen: {place}! Wer nuschelt, landet in Wales.',
      'Ellbogen ran, Augen zu. Der nächste Kamin ist {place}.',
      '{place}? Vierter Kamin links.',
    ],
    hushed: ['Nur in die Asche flüstern: {place}.'],
  },
  river: {
    speaker: 'Portschlüssel',
    lines: [
      'Alle an den Stiefel fassen. Loslassen erst, wenn er stillhält.',
      'Ein alter Stiefel {place.zu}, Abreise sofort.',
      'Das Reißen hinter dem Bauchnabel ist völlig normal.',
    ],
    hushed: [],
  },
};

const barbie: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Autoradio',
    lines: [
      'Verdeck auf, Musik lauter. {place}, wir kommen!',
      '{Where} scheint die Sonne. Und hinterm Steuer auch.',
      'Sonnenbrille auf! Das wird eine sehr grelle Verfolgungsjagd.',
    ],
    hushed: ['Großer Hut, noch größere Sonnenbrille. Keiner weiß was.'],
  },
  bus: {
    speaker: 'Campercrew',
    lines: [
      'Snacks sind hinten. Nächster Halt: {place}!',
      'Lauter singen, die Räder klatschen schon mit!',
      'Erst {place}, dann Marshmallows.',
    ],
    hushed: ['Vorhänge zu, Glitzer aus. {place}, psst.'],
  },
  underground: {
    speaker: 'Bademeister',
    lines: [
      'Arme hoch, Absätze an! Unten wartet {place.der}.',
      'Einzeln rutschen! Und nicht vom Beckenrand springen!',
      'Huiii! Nächster Platsch: {place}.',
    ],
    hushed: ['Ganz leise rutschen. {Place.der} hält gerade Mittagsschlaf.'],
  },
  river: {
    speaker: 'Kapitänin',
    lines: ['Willkommen an Bord! Nächster Hafen: {place}.', 'Rosa Segel, ruhige See. {place} voraus!'],
    hushed: [],
  },
};

const hungerGames: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Wagenlenker',
    lines: [
      'Kinn hoch und winken. {Place.der} schaut zu.',
      'Nächster Jubel: {place}. Bitte so gucken, als wär’s freiwillig.',
      'Die Pferde kennen den Weg. Sind dressiert. Wie wir alle.',
    ],
    hushed: ['Umhang übers Kostüm. {place}, und nicht winken.'],
  },
  bus: {
    speaker: 'Hoverpilotin',
    lines: [
      'Lehnen senkrecht, Perücken verstaut. Nächster Halt: {place}.',
      'Zwei Meter Flughöhe, und die halten wir. {Where} bitte auf die Stufe achten.',
      'Keine Räder, kein Geholper, kein Geld zurück.',
    ],
    hushed: ['Lichter aus. {place}, und niemand hat ein Hovercraft gesehen.'],
  },
  underground: {
    speaker: 'Zugbegleitung',
    lines: [
      'Dreihundert Stundenkilometer. Probieren Sie bis {place} unbedingt den Lammeintopf.',
      'Nächster Halt: {place}. Rücken gerade, Lächeln an!',
      'Das ist Mahagoni. Ellbogen runter, bitte, bis {place}.',
    ],
    hushed: ['Rollos runter. {Place.der} muss das nicht wissen.'],
  },
  river: {
    speaker: 'Skipper',
    lines: [
      'Willkommen an Bord der Ringelblume. {place}, wenn die Gezeiten mitspielen.',
      'Auf den Fluss achtet keiner. Im Kapitol kann keiner schwimmen.',
    ],
    hushed: [],
  },
};

const toronto: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Radstation',
    lines: [
      'Rad entsperrt. {Place.zu} geht’s bergab. Zurück leider nicht.',
      'Ruhig klingeln. Der Lieferwagen parkt trotzdem weiter. Aber klingeln.',
      'Zehn Minuten bis {place.zu}. Das sagt die Straßenbahn auch.',
    ],
    hushed: ['Nicht klingeln, Licht aus. {Place}, und Vorsicht, Gleise.'],
  },
  bus: {
    speaker: 'Bordansage',
    lines: [
      'Nächster Halt: {place}. Danach eine rote Ampel. Danach dieselbe rote Ampel.',
      'Vor uns möchte jemand links abbiegen. Machen Sie es sich gemütlich.',
      'Noch zwei Minuten bis {place.zu}. Bitte nicht mitstoppen.',
    ],
    hushed: ['Außer Betrieb. {Where} wundert das niemanden.'],
  },
  underground: {
    speaker: 'Durchsage',
    lines: [
      'Wir halten hier, damit sich der Zug vor uns wertgeschätzt fühlt.',
      'Grund der Verspätung ist eine frühere Verspätung. Nächster Halt: {place}.',
      'Nächste Station: {place}. Der Ausstieg ist auf einer Seite. Raten Sie.',
      'Ab {place} ist die Strecke gesperrt. Es fahren Ersatzbusse.',
    ],
    hushed: ['Dieser Zug hält nirgends. Außer {where}. Psst.'],
  },
  river: {
    speaker: 'Matrose',
    lines: [
      'Alle an Bord, es geht {place.zu}. Links die Skyline, rechts die Gänse.',
      'Das ist eine Fähre. Von schnell hat nie jemand was gesagt.',
    ],
    hushed: [],
  },
};

const scripts: Record<ThemeName, Record<TransportKind, JourneyScript>> = {
  classic,
  'harry-potter': harryPotter,
  barbie,
  'hunger-games': hungerGames,
  toronto,
};

const words = (destination: Stop): Words => ({
  place: nameOf(destination),
  ...slots('place', placeForms(destination)),
  where: whereIs(destination),
});

export const journey: Wording['journey'] = { scripts, words };

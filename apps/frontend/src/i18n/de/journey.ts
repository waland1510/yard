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
      'Die Taube kennt die Kreuzung besser als ick.',
      'Die Ampel da? Seit Dienstag rot.',
      'Vorsicht, da hat einer sein Cello vergessen.',
      '{place}? Die Tour hab ick im Schnee gelernt.',
      'Mein Bruder im andern Taxi. Bloß nich winken.',
      'Dit Klappern? Kleingeld aus den Achtzigern.',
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
      'Hier, die Zeitung. Mit zwei Gucklöchern.',
      'Ick lass Sie hinten raus.',
    ],
  },
  bus: {
    speaker: 'Schaffner',
    lines: [
      'Gut festhalten! Nächster Halt: {place}.',
      'Oben, ganz vorne. Schönere Aussicht gibt’s in London nicht.',
      'Einer geht noch rein! Nächster Halt: {place}.',
      'Ting, ting! Das ist dem Fahrer sein Lieblingslied.',
      'Oben steht ein einzelner roter Gummistiefel.',
      'Zweimal klingeln heißt los. Dreimal war ein Versehen.',
      'Nächster Halt {place}. Unter den Sitz schauen!',
      'Die Trompete klingt schön. Jetzt reicht’s.',
      'Der Hund sitzt, also zahlt er auch.',
      'Oben hat man den Regenbogen zuerst gesehen.',
    ],
    detective: ['Detektive fahren frei. Aber nur, wenn sie ihn kriegen.'],
    culprit: ['Die Fahrscheine, bitte! Ja, Sie, hinter der Zeitung.'],
    hushed: [
      'Auf die Rückbank guckt nie einer. Setzen Sie sich da hin.',
      'Ich loche das Ticket. Vom Lesen war nie die Rede.',
      'Kragen hoch, {you:der Herr|die Dame}. {place}, und kein Wort.',
      'Hinter die Zwillinge. Die rücken schon.',
      'Bleiben Sie sitzen, bis alle aufstehen.',
    ],
  },
  underground: {
    speaker: 'Durchsage',
    lines: [
      'Nächste Station: {place}.',
      'Nächste Station: {place}. Bitte lassen Sie die Ganoven zuerst aussteigen.',
      'Nächste Station: {place}. Mäntel zu, Kragen hoch.',
      'Zurückbleiben, bitte! Nächster Halt {place}. Herumlungern untersagt.',
      '{place}. Vorsicht an der Bahnsteigkante.',
      '{place}. Diesmal den Schirm mitnehmen.',
      'Gleich {place}. Taschen von den Sitzen.',
      'Gleich {place}. Türen frei halten.',
      'Wer nach {place} will, steigt hier aus.',
      '{place}. Das Pfeifen ist ganz normal.',
    ],
    hushed: [
      'Nächste Station: {place}. Die Kamera dort ist defekt.',
      'Letzter Wagen, ganz hinten. Als Nächstes: {place}.',
      '{place}. Hier haben Sie Anschluss an nichts Bestimmtes.',
      '{place}. Hinten am Bahnsteig ist es ruhig.',
      '{place}. Unter die Theatergäste mischen.',
    ],
  },
  river: {
    speaker: 'Fährmann',
    lines: [
      '{place} auf dem Wasserweg. Hier sucht keiner nach Fußspuren.',
      'Auf dem Fluss brennt keine Laterne. Und ich frag auch nichts.',
      'Vorsicht, nasse Stufe. Und Vorsicht, wer da auf der Brücke steht.',
      'Ebbe und dicker Nebel. Ich würde sagen, Sie waren nie hier.',
      'Wenn ich mich ducke, ducken Sie sich auch.',
      'Die Lichter? London sieht kopfüber gut aus.',
      'Hier regiert der Schwan. Wir zahlen in Erbsen.',
      'Hören Sie das Echo? Das Beste an dem Beruf.',
      'Links die Reling, rechts den Hut festhalten.',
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
      'Zähl deine Finger. Jetzt meine.',
      'Letztes Mal kam mein linker Schuh vor mir an.',
      'Eine scharfe Drehung. Jetzt darfst du blinzeln.',
      'Such dir einen Punkt. Möglichst nicht in der Wand.',
    ],
    hushed: [
      'Erst der Umhang, dann verschwinden. {place}, und leise.',
      'Warte auf den Donner. Jetzt!',
      'Dein Schatten darf hierbleiben.',
      'Lass ein bisschen Nebel zurück.',
    ],
  },
  bus: {
    speaker: 'Bibliothekarin',
    lines: [
      'Vorsicht mit den Bücherwagen, in den Kurven wandern sie.',
      'Nächster Halt: {place}! Und das Lesezeichen nicht vergessen.',
      'Quer durch London in vier Sekunden. Bremsen kostet extra.',
      'Der Atlas blättert von selbst zu unserem Standort.',
      'Wer hat den Wörterbüchern das Fluchen beigebracht?',
      'Bitte das Abenteuerregal nicht füttern.',
      'Bücher, die beißen, sind überfällig.',
    ],
    hushed: [
      'Unter den Umhang, hinterstes Regal. {place}, und kein Mucks.',
      'Zur Belletristik. Da prüft keiner die Fakten.',
      'Psst. Die Porträts lauschen.',
      'Heute keine Namen auf dem Leihschein.',
    ],
  },
  underground: {
    speaker: 'Flohnetzwerk',
    lines: [
      'Deutlich sprechen: {place}! Wer nuschelt, landet in Wales.',
      'Ellbogen ran, Augen zu. Der nächste Kamin ist {place}.',
      '{place}? Vierter Kamin links.',
      'Grün heißt los. Violett heißt rennen.',
      'Rußbürsten gibt’s am Ausgang.',
      'Der Schal bleibt im Kamin.',
      'Vorsicht, am anderen Ende steht ein Kessel.',
    ],
    hushed: [
      'Nur in die Asche flüstern: {place}.',
      'Eine Prise Pulver. Kaum ein Funke.',
      'Wisch das Gitter hinter dir ab.',
      'Kopf runter. Der Kamin hat Ohren.',
    ],
  },
  river: {
    speaker: 'Portschlüssel',
    lines: [
      'Alle an den Stiefel fassen. Loslassen erst, wenn er stillhält.',
      'Ein alter Stiefel {place.zu}, Abreise sofort.',
      'Das Reißen hinter dem Bauchnabel ist völlig normal.',
      'Der Stiefel reist öfter ins Ausland als ich.',
      'Schnürsenkel fest? Gut. Jetzt dreht’s.',
      'Diesmal bitte auf den eigenen Füßen landen.',
      'Der andere Stiefel fährt ganz woandershin.',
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
      'Du bist auf Sendung! Lass dein Cabrio-Lachen hören!',
      'Windbericht. Deine Frisur ist umwerfend.',
      'Der nächste Musikwunsch kommt vom Rücksitz.',
      'Grüne Ampel und rosa Himmel!',
    ],
    hushed: [
      'Großer Hut, noch größere Sonnenbrille. Keiner weiß was.',
      'Sendepause. Nur wir und der Wind.',
      'Dreh den Spiegel von den Paparazzi weg.',
      'Sogar die Pailletten halten sich bedeckt.',
    ],
  },
  bus: {
    speaker: 'Campercrew',
    lines: [
      'Snacks sind hinten. Nächster Halt: {place}!',
      'Lauter singen, die Räder klatschen schon mit!',
      'Erst {place}, dann Marshmallows.',
      'Wer hat die Discokugel eingepackt? Sehr gut.',
      'Die Karte ist auch eine Picknickdecke!',
      'Wer zuletzt einschläft, darf den Camper taufen.',
      'Halt meine Limo. Da ist ein Fotoautomat!',
    ],
    hushed: [
      'Vorhänge zu, Glitzer aus. {place}, psst.',
      'Unter die Decken. Wir schlafen alle.',
      'Sag, das ist eine private Pyjamaparty.',
      'Leise Fahrt. Sogar die Eiswürfel sind still.',
    ],
  },
  underground: {
    speaker: 'Bademeister',
    lines: [
      'Arme hoch, Absätze an! Unten wartet {place.der}.',
      'Einzeln rutschen! Und nicht vom Beckenrand springen!',
      'Huiii! Nächster Platsch: {place}.',
      'Die rosa Schleife wirkt von oben größer.',
      'In der Kurve lächeln. Da ist die Kamera!',
      'Zehn Punkte für den Stil. Sechs für die Landung.',
      'Fangt den aufblasbaren Flamingo!',
    ],
    hushed: [
      'Ganz leise rutschen. {Place.der} hält gerade Mittagsschlaf.',
      'Kleiner Platscher. Wie ein Zuckerwürfel im Tee.',
      'Husch hinter den Wasserfall.',
      'Treib auf dem Rücken an den Kameras vorbei.',
    ],
  },
  river: {
    speaker: 'Kapitänin',
    lines: [
      'Willkommen an Bord! Nächster Hafen: {place}.',
      'Rosa Segel, ruhige See. {place} voraus!',
      'Delfine am Bug. Sie wollen ein Rennen!',
      'Wir segeln in einen pfirsichfarbenen Abend.',
      'In fünf Minuten gibt’s rosa Limo an Deck!',
      'Wir nehmen die schöne Route. Beide sind schön.',
    ],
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
      'Wink den billigen Plätzen. Sie zahlen am meisten.',
      'Der Applaus beginnt an der weißen Linie.',
      'Lächeln für die Nahaufnahme. Zügel locker.',
      'Die Pferde verbeugen sich besser als die Minister.',
    ],
    hushed: [
      'Umhang übers Kostüm. {place}, und nicht winken.',
      'Wir nehmen den Weg für die Blumenlieferung.',
      'Die Kameras folgen dem Goldrand. Kopf runter.',
      'Heute Nacht tragen die Hufe Samt.',
    ],
  },
  bus: {
    speaker: 'Hoverpilotin',
    lines: [
      'Lehnen senkrecht, Perücken verstaut. Nächster Halt: {place}.',
      'Zwei Meter Flughöhe, und die halten wir. {Where} bitte auf die Stufe achten.',
      'Keine Räder, kein Geholper, kein Geld zurück.',
      'Aussicht gratis. Fenster gegen Aufpreis.',
      'Der Motor summt schon mal die Hymne.',
      'Auf Höhe der Penthäuser. Vorhänge zu.',
      'Die Route wurde heute früh genehmigt. Zweimal.',
    ],
    hushed: [
      'Lichter aus. {place}, und niemand hat ein Hovercraft gesehen.',
      'Wolkendecke. Wir haben zehn Sekunden.',
      'Laut Frachtbrief sind wir Wäsche.',
      'Unter den Reklametafeln durch. Festhalten.',
    ],
  },
  underground: {
    speaker: 'Zugbegleitung',
    lines: [
      'Dreihundert Stundenkilometer. Probieren Sie bis {place} unbedingt den Lammeintopf.',
      'Nächster Halt: {place}. Rücken gerade, Lächeln an!',
      'Das ist Mahagoni. Ellbogen runter, bitte, bis {place}.',
      'Die Suppe kommt vor dem Löffel.',
      'Der Speisewagen ist drei Distrikte lang.',
      'Der verschwommene Streifen war die Landschaft.',
      'Erst der Nachtisch. Die Fahrt ist kurz.',
    ],
    hushed: [
      'Rollos runter. {Place.der} muss das nicht wissen.',
      'Durch die Speisekammer. Vorsicht mit dem Silber.',
      'Im letzten Abteil gibt es keinen Spiegel.',
      'Heute Abend ein Gedeck weniger.',
    ],
  },
  river: {
    speaker: 'Skipper',
    lines: [
      'Willkommen an Bord der Ringelblume. {place}, wenn die Gezeiten mitspielen.',
      'Auf den Fluss achtet keiner. Im Kapitol kann keiner schwimmen.',
      'Sie wollten einen roten Teppich. Er sank.',
      'Selbst die Möwen klingen heute einstudiert.',
      'Hier draußen keine Kameras. Lächeln einstellen.',
      'Der Fluss geht noch seinen eigenen Weg.',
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
      'In den Korb passt ein Rucksack oder 24 Bagels.',
      'Klingel geprüft. Taube unbeeindruckt.',
      'Brise vom See. Irgendwie immer Gegenwind.',
      'In der App war der Hügel viel flacher.',
      'Gleise im rechten Winkel überqueren.',
    ],
    hushed: [
      'Nicht klingeln, Licht aus. {Place}, und Vorsicht, Gleise.',
      'Leise Kette. Frisch geölt.',
      'An den Kameras vorbeirollen.',
      'Die Anzeige schläft. Lassen wir sie schlafen.',
    ],
  },
  bus: {
    speaker: 'Bordansage',
    lines: [
      'Nächster Halt: {place}. Danach eine rote Ampel. Danach dieselbe rote Ampel.',
      'Vor uns möchte jemand links abbiegen. Machen Sie es sich gemütlich.',
      'Noch zwei Minuten bis {place.zu}. Bitte nicht mitstoppen.',
      'Wir haben Grün. Das ist neu.',
      'Nächster Halt {place}. Einmal ziehen reicht.',
      'Bitte nach hinten. Da ist noch eine ganze Bahn.',
      'Eine zweite Bahn leistet uns Gesellschaft.',
      'Das Quietschen kündigt eine Kurve an. Irgendwann.',
    ],
    hushed: [
      'Außer Betrieb. {Where} wundert das niemanden.',
      'Nur hinten. Zwischen den Rucksäcken bleiben.',
      'Zielanzeige leer. Perfektes Timing.',
      'Hinter die Hockeytaschen setzen.',
    ],
  },
  underground: {
    speaker: 'Durchsage',
    lines: [
      'Wir halten hier, damit sich der Zug vor uns wertgeschätzt fühlt.',
      'Grund der Verspätung ist eine frühere Verspätung. Nächster Halt: {place}.',
      'Nächste Station: {place}. Der Ausstieg ist auf einer Seite. Raten Sie.',
      'Ab {place} ist die Strecke gesperrt. Es fahren Ersatzbusse.',
      'Nächste Station {place}. Erst aussteigen lassen.',
      '{place}. Kaffee gerade halten.',
      'Wir fahren wieder. Danke fürs Bemerken.',
      'Gleich {place}. Diesmal wirklich.',
      'Ein Ton für die Türen. Der Rest ist ein Handy.',
    ],
    hushed: [
      'Dieser Zug hält nirgends. Außer {where}. Psst.',
      'Zum Ausgang hinter dem Kiosk.',
      'Letzter Wagen. Alle lösen Kreuzworträtsel.',
      'Der Bahnsteig ist leer. Jetzt oder nie.',
    ],
  },
  river: {
    speaker: 'Matrose',
    lines: [
      'Alle an Bord, es geht {place.zu}. Links die Skyline, rechts die Gänse.',
      'Das ist eine Fähre. Von schnell hat nie jemand was gesagt.',
      'Die Stadt im Rücken, die Inseln voraus. Durchatmen.',
      'Die Möwe an der Reling kann Kühlboxen öffnen.',
      'Sehen Sie den Turm? Beste Aussicht zum Fährtarif.',
      'Pommes festhalten. Die Möwen haben einen Plan.',
      'Der Ontariosee wirkt ruhig. Und Ihre Frisur?',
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

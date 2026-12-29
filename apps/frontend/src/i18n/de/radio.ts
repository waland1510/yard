import {
  BAKER_STREET,
  BANK,
  BOND_STREET,
  BUCKINGHAM_PALACE,
  CAMDEN_MARKET,
  CHINATOWN,
  COVENT_GARDEN,
  HOLBORN,
  HYDE_PARK,
  KINGS_CROSS,
  LEICESTER_SQUARE,
  LIVERPOOL_STREET,
  MARYLEBONE,
  MILE_END,
  OXFORD_CIRCUS,
  PICCADILLY_CIRCUS,
  REGENTS_PARK,
  ST_PAULS,
  TOWER_BRIDGE,
  TOWER_HILL,
  TRAFALGAR_SQUARE,
  WATERLOO,
  WESTMINSTER,
} from '../../core/landmark-nodes';
import type { RadioFacts, RadioScript } from '../../core/radio-lines';
import type { ThemeName } from '../../core/theme-registry';
import type { Words } from '../facts';
import type { Wording } from '../wording';
import { slots } from './cases';
import { show } from './live-show';
import { roundsInWords } from './numbers';
import { pronouns } from './people';
import { nameOf, placeForms, whereIs } from './places';
import { nameOfRide, rideForms } from './rides';
import { themes } from './themes';
import { transit } from './transit-show';

const NUMBERS = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'];

/** `{n}` is never one, and works on its own as well as in `{n}mal`. */
function words({ theme, ride, stop, mate, count, roundsLeft }: RadioFacts): Words {
  return {
    ...pronouns(theme),
    x: themes[theme].culprit,
    ride: ride && nameOfRide(theme, ride),
    ...slots('ride', ride && rideForms(theme, ride)),
    n: count === undefined ? undefined : (NUMBERS[count] ?? 'zig'),
    place: stop && nameOf(stop),
    ...slots('place', stop && placeForms(stop)),
    where: stop && whereIs(stop),
    mate: mate?.name,
    rounds: roundsLeft === undefined ? undefined : roundsInWords(roundsLeft),
  };
}

const temperament: Wording['radio']['temperament'] = {
  veteran: 'dreißig Dienstjahre',
  rookie: 'erste Woche',
  stickler: 'streng nach Vorschrift',
  theorist: 'hat eine Theorie',
  hungry: 'ohne Mittagessen',
  fugitive: 'auf eurer Frequenz',
};

const shared: RadioScript = {
  opening: {
    veteran: [
      'Funkprobe. Wer mich hört, bitte etwas weniger begeistert antworten.',
      'Neue Batterien. Das alte Rauschen. Los.',
      'Erst die Ausgänge. Die vergisst jeder.',
    ],
    rookie: [
      'Test, Test. Geht das Ding? Ich wollte schon immer mal „Ende“ sagen. Ende.',
      'Hört ihr mich? Gut. So klinge ich selbstbewusst.',
      'Erste Spur! Oh. Mein eigener Fußabdruck.',
    ],
    stickler: [
      'An alle: Dieser Kanal ist nur für Dienstliches. Und für ganze Sätze.',
      'Uhren starten. Und hört auf zu pfeifen.',
      'Immer nur einer. Ich zuerst.',
    ],
    theorist: [
      'Ich weiß schon, wie es ausgeht. Nur in der Mitte ist es noch neblig.',
      'Der erste Zug ist eine Botschaft. Aber für wen?',
      'Zwei Theorien hab ich. Gleich sind’s drei.',
    ],
    hungry: [
      'Bevor wir anfangen: Hat jemand belegte Brote dabei? Nein? Und so was nennt sich Einsatz.',
      'Nehmt die Karte. Ich hab die Hände voller Toast.',
      'Wenn wir bis sechs fertig sind, weiß ich ein gutes Lokal.',
    ],
    fugitive: [
      'Guten Abend, die Herrschaften. Lassen Sie sich nicht stören, ich höre nur wegen der Spannung zu.',
      'Ich höre euch atmen. Schon nervös?',
      'Soll ich euch Vorsprung geben? Zu spät.',
    ],
  },
  streak: {
    veteran: [
      'Schon wieder {ride.der}. Entweder ist {er} sparsam, oder {er} hat sich verlaufen.',
      '{N}mal {ride} hintereinander. Ich war schon kürzer verheiratet.',
    ],
    rookie: [
      'Das ist jetzt {n}mal {ride} am Stück! Ist das eine Spur? Es fühlt sich an wie eine Spur.',
      '{N}mal am Stück! Noch einmal {ride}, und ich kriege ein Pfund vom Pförtner.',
    ],
    stickler: [
      'Wieder {ride}. {N}mal in Folge. Ich führe eine Strichliste. Mit Lineal.',
      'Schon wieder {ride}. Da sammelt doch jemand Treuepunkte.',
    ],
    theorist: [
      '{N}mal {ride}. Das ist ein Code. Moment, ich hab’s gleich. Er lautet „{ride}“.',
      '{N}mal {ride} ist kein Zufall. So was passiert höchstens meiner Tante.',
    ],
    hungry: [
      'Schon wieder {ride}? Ich könnte nie {n}mal hintereinander dasselbe frühstücken. Doch. Könnte ich.',
      '{N}mal {ride}. Selbst ich wechsle ab und zu den Aufschnitt.',
    ],
  },
  secret: {
    veteran: [
      'Kein Ticket zu sehen. Früher hatten Ganoven noch den Anstand, sich anzustellen.',
      '{Er} hat {sein}e Spuren verwischt. Alles andere hätte mich auch gekränkt.',
    ],
    rookie: [
      '{Er} hat das Ticket versteckt! Darf {er} das? {Er} darf das. Gut.',
      'Ich hab „rätselhaft“ ins Notizbuch geschrieben und zweimal unterstrichen.',
    ],
    stickler: [
      'Reise mit unbekanntem Verkehrsmittel. Dagegen gibt es eine Verordnung. Sie ist von mir.',
      'Mein Formular hat dafür ein eigenes Feld. Es heißt „Sonstiges“.',
    ],
    theorist: [
      '{Er} verheimlicht etwas. Und damit will {er} uns verheimlichen, was {er} verheimlicht.',
      'Es kann alles gewesen sein. Darauf hab ich es jetzt eingegrenzt.',
    ],
    hungry: [
      'So heimlich tu ich sonst nur mit Keksen.',
      'Keine Ahnung, wie {er} da weggekommen ist. Andere Frage: Wer war an meiner Thermoskanne?',
    ],
    fugitive: [
      'Wie ich gereist bin? Bequem, danke der Nachfrage.',
      'Ich würde Ihnen mein Ticket ja zeigen, aber dann wären wir beide verlegen.',
      'Ein kleines Geheimnis hält die Beziehung frisch, meine Herrschaften.',
      'Behaltet die Fahrkarte. Die Geschichte behalte ich.',
    ],
  },
  double: {
    veteran: [
      'Zwei Züge auf einmal. So viel Schwung hatte ich zuletzt vor der Währungsreform.',
      'Da hat es jemand eilig. Gut so. Wer rennt, der stolpert.',
    ],
    rookie: [
      '{Er} war zweimal dran! Ich hab doch gerade erst das erste Mal aufgeschrieben!',
      'Dürfen wir auch zweimal? Nein? War nur eine Frage.',
    ],
    stickler: [
      'Zwei Züge. Laut Regelwerk zulässig. Beschwert habe ich mich trotzdem.',
      'Zweimal hintereinander. Hinten anstellen ist wohl aus der Mode.',
    ],
    theorist: [
      'Zwei Züge. Einer davon ist ein Bluff. Vielleicht beide. Ich brauche einen größeren Bierdeckel.',
      'Zwei auf einmal. {Er} hat gemerkt, dass ich kurz vor dem Durchbruch stand.',
    ],
    hungry: [
      'Zweimal bewegt? Hab ich mich heute auch. Beide Male zum Kühlschrank.',
      'Zweimal hintereinander. Genau so mache ich das am Buffet.',
    ],
    fugitive: [
      'Zwei Schritte, wo Sie einen machen. Bleiben Sie doch bitte dran.',
      'Ich hätte ja gewartet, aber Sie saßen alle gerade so gemütlich.',
      'Ihr habt geblinzelt. Zweimal.',
    ],
  },
  sighting: {
    veteran: [
      '{Where} gesichtet. Und ich in den falschen Schuhen.',
      '{X} {where}, frech wie Oskar. Dreißig Dienstjahre, und es wurmt mich immer noch.',
      '{Where}. Na wunderbar. Wieder eine schöne Ecke, die mir verdorben ist.',
      '{Where}. Achtet darauf, wer geht, wenn wir kommen.',
    ],
    rookie: [
      'Gesichtet {where}! Ich weiß, wo das ist! Ungefähr! Ich renne!',
      'Da ist {er}! {Where}! In echt viel größer als auf dem Plakat!',
      '{Where}! Das ist auf meiner Karte! Da war mein Daumen drauf!',
      '{Where}! Ich übernehme! Wo war noch mal Norden?',
    ],
    stickler: [
      'Sichtung {where}, mit Tinte vermerkt. Dass mir da keiner was anfasst.',
      '{Where}. Ich habe eine Nadel in die Karte gesteckt. Und eine zweite, zur Betonung.',
      'Gesichtet {where}. Alle bitte die Uhrzeit notieren. Nein, die richtige.',
      '{Where}. Erst die Uhrzeit notieren, dann rennen.',
    ],
    theorist: [
      '{Where}. Das hatte ich eingekreist. Ich hatte alles eingekreist, aber trotzdem.',
      '{Where}. Genau wie von mir vorhergesagt, bis auf den Ort.',
      '{Where}. Natürlich. Liegt völlig auf der Hand, jetzt, wo man es mir sagt.',
      '{Where}. Das erklärt den ersten Zug. Fast.',
    ],
    hungry: [
      '{Where}? Da gibt es hervorragenden Backfisch. Das ist ein rein dienstlicher Hinweis.',
      'Gesichtet {where}. Und keiner isst was, bis ich da bin.',
      '{Where}. Da wollte ich in der Mittagspause hin. Die Mittagspause kam nicht.',
      '{Where}. Da finde ich blind hin. Immer dem Kaffee nach.',
    ],
    fugitive: [
      'Jawohl, das war ich, {where}. Ich würde ja winken, aber Sie schreiben das nur wieder auf.',
      '{Where}, und hoffentlich von meiner Schokoladenseite.',
      'Hübsches Fleckchen, {place.der}. Sehr zu empfehlen, sofern man nicht gejagt wird.',
      'Nun wissen Sie, wo ich war. Geschichte ist ja ein so unterschätztes Fach.',
      'Gefällt Ihnen der Mantel? Den habe ich eigens für Sie angezogen.',
      '{Where}. Hoffentlich sieht man meine Schokoladenseite.',
    ],
  },
  arrive: {
    veteran: [
      'Bin {where}. Meine Knie kommen in zehn Minuten nach.',
      '{Place}. Hier hab ich mal einen verhaftet. Der schreibt heute noch zu Weihnachten.',
    ],
    rookie: [
      'Bin {where}! Halte die Stellung! Sieht das so aus, wenn man die Stellung hält?',
      'Bin {where}, und jemand hat mich nach dem Weg gefragt! Ich hab ihn zu euch geschickt!',
    ],
    stickler: [
      'Habe {where} Stellung bezogen. Eine Taube wurde zum Weitergehen aufgefordert.',
      '{Place}, und keiner steht rechts. Das kann hier dauern.',
    ],
    theorist: [
      'Bin {where}. Irgendwas ist hier faul. Könnte auch der Gully sein.',
      '{Place}. Als {x} wäre ich überall, nur nicht hier. Also bin ich hier.',
    ],
    hungry: [
      '{Place} erreicht. Ich durchsuche zuerst die Bäckerei. Gründlich.',
      '{Place} ist gesichert. Mein Kakao auch. Keine weiteren Fragen.',
    ],
  },
  colleague: {
    veteran: [
      '{Mate} ist {where}. Besichtigungen bitte nur sonntags.',
      '{Mate} ist {where}. Falls da eine Parkbank steht: Platz freihalten.',
    ],
    rookie: [
      '{Mate} kriegt {place.den} und ich eine Mülltonne mit Laterne. Ich bin nicht neidisch. Ich lerne.',
      '{Mate}, wink mal, wenn du mich {place.von} aus siehst! Moment. Das bist gar nicht du.',
    ],
    stickler: [
      '{Mate}, wenn du schon {where} herumstehst, dann Hemd in die Hose. Da wird fotografiert.',
      'Vermerkt: {mate}, {place}. Vier Minuten hinter dem Zeitplan. Ja, es gibt einen Zeitplan.',
    ],
    theorist: [
      '{Mate} ist {where}. Damit ist das Dreieck komplett. Fragt nicht, welches.',
      '{Mate} {where}, ich hier. {X} steckt in der Lücke. Die Lücke ist London.',
    ],
    hungry: [
      '{Mate}, wenn du schon {where} bist: für mich einmal Pommes rot-weiß.',
      '{Mate} ist {where}. Da ist ein Café an der Ecke. Mehr sag ich nicht.',
    ],
  },
  'last-ticket': {
    veteran: ['Noch ein {ride.card}. Das heb ich mir auf, bis sich das Aufstehen lohnt.'],
    rookie: ['Ich hab nur noch ein {ride.card}! Ich dachte, die sind zum Sammeln!'],
    stickler: ['Verbleibend: ein {ride.card}. Es liegt in einem Umschlag mit der Aufschrift „Ticket“.'],
    theorist: ['Mein letztes {ride.card}. {X} will, dass ich es benutze. Also nicht. Außer, {er} will genau das.'],
    hungry: ['Noch genau ein {ride.card}, und das klebte am Leberwurstbrot.'],
  },
  'out-of-tickets': {
    veteran: ['Keine {ride.cards} mehr. Laufen ist gesund, sagen die Leute. Das sagen sie im Sitzen.'],
    rookie: ['Keine {ride.cards} mehr. Gibt es da ein Formular? Da gibt es bestimmt ein Formular.'],
    stickler: ['{Ride.cards} aufgebraucht. Die Abschnitte habe ich aufbewahrt. Nach Datum.'],
    theorist: ['Keine {ride.cards} mehr. Jetzt errät {er} nie, was ich vorhabe. Ich auch nicht.'],
    hungry: ['Alle Taschen durchsucht: kein einziges {ride.card}. Dafür ein Pfefferminz.'],
  },
  quiet: {
    veteran: [
      '{N} Runden nichts. Ich hab schon Denkmäler bewacht, da war mehr los.',
      'Kein Mucks. Entweder ist {er} sehr gut, oder {er} schläft. Eins davon schaff ich auch gleich.',
    ],
    rookie: [
      'Ganz schön still geworden. Ist das immer so still? Ich könnte was summen.',
      'Ich hab zehn Minuten lang eine verdächtige Gestalt beschattet. Es war ein Briefkasten.',
    ],
    stickler: [
      '{N} Runden ohne Sichtung. Ich habe meine Verdächtigungen alphabetisch sortiert.',
      'Weiterhin nichts. Und bitte keine Katzen mehr melden.',
    ],
    theorist: [
      '{N} Runden Stille. Das ist keine Stille. Da ist jemand still.',
      'Und wenn {x} {x:einer|eine} von uns ist? Ich hab eine Liste gemacht. Ich stand drauf.',
    ],
    hungry: [
      'Seit {n} Runden nichts. Das Einzige, was hier draußen knurrt, ist mein Magen.',
      'Wenn {er} jetzt irgendwo im Warmen über der Speisekarte sitzt, werde ich ungemütlich.',
    ],
    fugitive: [
      'So still heute. Man könnte eine Spur fallen hören. Sie offenbar nicht.',
      'Suchen Sie noch? Ich habe inzwischen die Zeitung gelesen. Ich stehe drin.',
      'Nun sagen Sie doch was. Die Nacht ist lang, und Sie sind mein ganzes Abendprogramm.',
    ],
  },
  soon: {
    veteran: ['Nächste Runde muss {er} sich zeigen. Stiefel an. Nach Möglichkeit beide.'],
    rookie: ['Nächste Runde sehen wir {ihn}! Ich hab mich extra gekämmt!'],
    stickler: [
      'Nächste Runde ist eine Sichtung fällig. Bleistifte bereithalten.',
      'Eine Runde bis zur Sichtung. Niemand blinzelt. Das ist eine Dienstanweisung.',
    ],
    theorist: [
      'Nächste Runde wissen wir mehr. Bis dahin habe ich recht.',
      'Nächste Runde zeigt {er} {sein} Gesicht. Ich hab schon eine Skizze gemacht. Es ist hauptsächlich Hut.',
    ],
    hungry: ['{Er} müsste jeden Moment auftauchen. So hieß es bei meiner Pizza auch. Vor zwei Stunden.'],
  },
  late: {
    veteran: [
      'Noch {rounds}. Bei mir dauert jeder Schnupfen länger.',
      'Uns geht die Nacht aus. Schnappt {ihn}, solange ich meine Füße noch spüre.',
    ],
    rookie: [
      'Nur noch {rounds}! Und ich hab Mama schon erzählt, dass wir {ihn} haben!',
      'Wenn {er} entkommt, schieben wir’s auf den Nebel, ja?',
    ],
    stickler: [
      'Noch {rounds}. Den Papierkram habe ich für beide Ausgänge vorbereitet.',
      'Die Zeit drängt. Ich bin soeben bei Rot gegangen. Ich möchte nicht darüber sprechen.',
    ],
    theorist: [
      'Noch {rounds}. Alles läuft nach Plan. Der Plan besteht jetzt hauptsächlich aus Rennen.',
      'Jetzt oder nie. Wobei „nie“ schon eine ganze Weile vorne liegt.',
    ],
    hungry: [
      'Noch {rounds}, und ich hab keinen Hunger mehr. Das sollte euch Sorgen machen.',
      'Wenn das hier vorbei ist, esse ich die Beweismittel.',
    ],
    fugitive: [
      'Noch {rounds}. Ich fange schon mal an zu packen.',
      'Es wird bald hell. Ich würde Sie ja zum Frühstück bitten, aber Sie bringen nur wieder Handschellen mit.',
      'Kopf hoch, meine Herrschaften. Es war doch ein sehr schöner Spaziergang.',
    ],
  },
  idle: {
    veteran: [
      'Ich hab Stiefel, die sind älter als {x}.',
      'Wer auch immer da in den Funk atmet: sehr gut. Weitermachen.',
      'Dreißig Jahre Polizei, und der Tee ist immer noch beige.',
      'Meine Füße haben Frührente beantragt. Ich habe befürwortet.',
      'Hört ihr das Klicken? Da lehnt jemand am Schalter.',
    ],
    rookie: [
      'Ich hab „Keine Bewegung!“ gerufen, und es war eine Statue. Hat super mitgemacht.',
      'Ist es schlimm, wenn die Karte falsch rum war? Rein theoretisch? Von Anfang an?',
      'Ich hab aus Versehen gepfiffen. Entschuldigung, alle. Entschuldigung, Pferd.',
      'Kriegen wir die Lupe jetzt gleich oder erst nach der Probezeit?',
      'Wie schnell dürfen wir im Dienst laufen?',
    ],
    stickler: [
      'Ich erinnere daran, dass „Ey“ kein zugelassenes Rufzeichen ist.',
      'Ich habe mich wegen Herumlungerns verwarnt. Gleiches Recht für alle.',
      'Dieses Funkgerät klebt. Ich werde Fingerabdrücke nehmen. Von allen.',
      'Wer klickt hier ständig mit dem Kugelschreiber? Dich finde ich noch vor {ihm}.',
      'Faltet ihr die Karte so, fehlt uns ein ganzer Bezirk.',
    ],
    theorist: [
      'Ich weiß, wie {er} es macht. Ich komme nur gerade nicht drauf.',
      'Alle sind verdächtig. Vor allem diese Taube. Die war schon an zwei meiner Haltestellen.',
      'Es gibt keine Zufälle. Komisch, genau das wollte ich gerade sagen.',
      'Ich bin meinem Bauchgefühl gefolgt. Jetzt haben wir uns beide verlaufen.',
      'Die Punkte ergeben eine Ente.',
    ],
    hungry: [
      'Riecht hier noch jemand Zwiebeln, oder ist das die Hoffnung?',
      'Ich hab mich nur gemeldet, weil jemand „Schnitzeljagd“ gesagt hat. Es gibt gar kein Schnitzel.',
      'Lagebericht: eine Pommesbude, geschlossen. Stimmung: ebenfalls geschlossen.',
      'Da isst jemand Chips auf diesem Kanal, und ich will einen Namen.',
      'Das Knistern war meine Chipstüte. Sorry.',
    ],
  },
};

const classic: RadioScript = {
  taxi: {
    veteran: [
      'Taxi. Hoffentlich hat er einen von den Gesprächigen erwischt. Geschieht ihm recht.',
      'Ein schwarzes Taxi in einer schwarzen Nacht. Wir suchen also etwas Dunkles.',
    ],
    rookie: [
      'Er hat ein Taxi genommen! Darf ich „Folgen Sie dem Wagen!“ sagen? Ich hab geübt!',
      'Ein Taxi! Wink ich eins ran oder renne ich dramatisch los?',
    ],
    stickler: ['Taxi. Ich will hoffen, er lässt sich eine Quittung geben.'],
    theorist: ['Taxi. Der Fahrer weiß was. Die wissen immer was. Und sie erzählen es, bis man aussteigt.'],
    hungry: ['Ein Taxi? Bei meinem Gehalt ist das ein Drei-Gänge-Menü.'],
  },
  bus: {
    veteran: [
      'Nachtbus. Wir suchen einen Mann, der seine Entscheidungen bereut.',
      'Nie dem Bus nachrennen. An der Ampel kriegt man ihn.',
    ],
    rookie: ['Er sitzt im Bus! Oben, ganz vorne, wetten? Da würde ich sitzen.'],
    stickler: ['Bus. Ich hoffe, er ist vorne eingestiegen. Es steht groß an der Tür.'],
    theorist: ['Bus. Da wartet man die ganze Nacht auf eine Spur, und dann steht „Betriebsfahrt“ drauf.'],
    hungry: ['Bus. Oben hat garantiert einer Pommes. Einer hat immer Pommes.'],
  },
  underground: {
    veteran: [
      'Er ist in der U-Bahn. Mein Regenschirm auch, seit 1987. Haltet die Augen offen.',
      'U-Bahn, und das bei Schienenersatzverkehr. Der Mann hat Nerven.',
    ],
    rookie: ['U-Bahn! „Zurückbleiben, bitte!“ Gilt das für ihn oder für mich? Ach so. Für mich.'],
    stickler: ['U-Bahn. Falls er auf der Rolltreppe links stand, kommt das mit in die Anklage.'],
    theorist: [
      'Er ist in den Untergrund gegangen. Das sage ich seit Wochen, aber jetzt mit Fahrplan.',
      'Falte ich den U-Bahn-Plan genau hier, haben wir ihn.',
    ],
    hungry: ['U-Bahn. Warme Luft und fremder Döner. Ich bin fast neidisch.'],
  },
  secret: {
    theorist: ['Geheimticket. Könnte ein Boot sein. Es ist nie ein Boot. Und genau deshalb ist es ein Boot.'],
    stickler: ['Geheimticket, und der Schaffner hat es nicht gelocht. Den knöpfe ich mir vor.'],
  },
  idle: {
    veteran: ['Nebel zieht auf. Gut so. Der macht mich zehn Jahre jünger.'],
    stickler: ['Die Uhr in meiner Straße geht vier Minuten nach. Ich habe Big Ben in Kenntnis gesetzt.'],
  },
};

const harryPotter: RadioScript = {
  taxi: {
    veteran: ['Appariert. Ein Knall, und weg. Immer wachsam! Und Ohrstöpsel.'],
    rookie: ['Sie ist appariert! Bei meinem letzten Versuch blieb eine Augenbraue in Kent.'],
    stickler: ['Ziel, Wille, Bedacht. Zwei von drei gestehe ich ihr zu.'],
    theorist: [
      'Sie ist appariert. Ich hab’s in der Narbe gespürt. Oder ich hab schlecht gelegen.',
      'War das der Knall beim Apparieren oder meine Brille?',
    ],
    hungry: ['Apparieren auf leeren Magen? Völlig irre. Aber Respekt.'],
  },
  bus: {
    veteran: ['Sie hat den Fahrenden Ritter genommen? Dann ist sie für heute gestraft genug.'],
    rookie: ['Der Fahrende Ritter! In dem Bus bin ich schon auf jedem Deck hingefallen!'],
    stickler: ['Der Fahrende Ritter hat keine Gurte. Kissen zählen nicht.'],
    theorist: ['Fahrender Ritter. Niemand hat sie gesehen. Da drin sind alle mit Festhalten beschäftigt.'],
    hungry: [
      'Fahrender Ritter. Tee kostet extra, lohnt sich aber. Man hat noch tagelang was davon. Im Pulli.',
      'Schnell, bevor der Bus mein Essen zu Suppe schüttelt.',
    ],
  },
  underground: {
    veteran: ['Flohnetzwerk. Behaltet jeden Kamin im Auge. Und dann dreht euch um.'],
    rookie: ['Flohnetzwerk! Ich lande immer in der falschen Küche. Die decken inzwischen für mich mit.'],
    stickler: [
      'Flohnetzwerk. Da muss man deutlich sprechen. Die meisten von euch scheiden also aus.',
      'Ein sauberer Kamin ist jetzt höchst verdächtig.',
    ],
    theorist: ['Folgt dem Ruß. Es ist immer der Ruß. Außer, es ist bloß ein Schornstein.'],
    hungry: ['Flohnetzwerk. Einmal genuschelt, und man verpasst das Abendessen. Davon träume ich schlecht.'],
  },
  secret: {
    rookie: ['Wenn sie unsichtbar ist, woher wissen wir, dass ich sie nicht längst hab?'],
    theorist: ['Einen Tarnumhang würde ich überall erkennen. Das ist ja der Haken an den Dingern.'],
    hungry: ['Unsichtbar? Schmeißt Mehl. Ich hab Mehl dabei. Fragt nicht.'],
  },
  double: {
    veteran: ['Ein Zeitumkehrer. Zweimal gezogen ist sie. Zweimal gealtert bin ich.'],
    stickler: ['Ein Zeitumkehrer. Als ich einen hatte, habe ich damit mehr Hausaufgaben gemacht.'],
  },
  idle: {
    veteran: ['Ein Auge auf der Straße, eins auf den Dächern. Das ist eine Gabe. Meistens ist es Kopfweh.'],
    rookie: ['Meine Haare sind wieder rosa. Das passiert immer, wenn ich unauffällig bin.'],
    hungry: ['Falls jemand eine Spinne sieht: Ich war nie hier.'],
  },
};

const barbie: RadioScript = {
  taxi: {
    veteran: [
      'Das Pinkmobil. Einparken hab ich ihr beigebracht. Gedankt hat’s mir keiner.',
      'Sucht den Wagen mit der besseren Maniküre als meiner.',
    ],
    rookie: ['Das Pinkmobil! Folgt dem Glitzer!'],
    stickler: ['Das Pinkmobil. Hoffentlich hat sie geblinkt. Mit Stil, aber geblinkt.'],
    theorist: ['Ein Pinkmobil. Oder will das Pink nur, dass wir das denken?'],
    hungry: ['Verdeck auf, bei dem Wetter? Denkt denn keiner an den Picknickkorb?'],
  },
  bus: {
    veteran: ['Ein Traumcamper. Wir hatten früher ein Traumzelt. Da hat es reingeregnet.'],
    rookie: ['Der Traumcamper! Der hat Stockbetten! Wir haben Durchzug!'],
    stickler: ['Traumcamper. Da würde ich sehr gern mal den Anwohnerparkausweis sehen.'],
    theorist: [
      'Wer flieht denn im Wohnmobil? Jemand, der vorausplant. Mir wird ganz kalt.',
      'Und wenn der Camper nur eine Handtasche auf Rädern ist?',
    ],
    hungry: ['Der Traumcamper hat einen Kühlschrank. Ich wiederhole: einen Kühlschrank. An alle.'],
  },
  underground: {
    veteran: ['Sie hat die Traumrutsche genommen. Meine Hüfte nimmt das persönlich.'],
    rookie: [
      'Die Traumrutsche! Darf ich auch mal rutschen? Dienstlich?',
      'Ich sehe das Spritzwasser von hier! Hebt mir ein Handtuch auf!',
    ],
    stickler: ['Auf der Traumrutsche immer nur einzeln, Füße voran. Da hängt ein Schild.'],
    theorist: ['Alle fragen, wohin die Rutsche führt. Keiner fragt, wer die Leiter gebaut hat.'],
    hungry: ['Direkt nach dem Essen rutscht man nicht. Danach könnte ich mich richten, wenn es Essen gäbe.'],
  },
  secret: {
    veteran: ['Schon wieder eine Verkleidung. Die hatte mehr Berufe als ich warme Mahlzeiten.'],
    rookie: ['Sie könnte jeder sein! Bist du sie? Sag was, das nur du sagen würdest!'],
    theorist: ['Eine Verkleidung. Wir suchen also jemanden, der nicht aussieht wie sie. Das sind fast alle.'],
  },
  double: {
    rookie: ['Ein Glitzersprint! Auf Absätzen! Ich bin nicht mal sauer!'],
    stickler: ['Zweimal gezogen und einmal umgezogen. Ich bin beeindruckt. Das Bußgeld bleibt.'],
  },
  idle: {
    theorist: ['Ich bin genug, auch ohne Theorie. Ich habe aber mehrere.'],
    hungry: ['Die Torte in der Traumküche ist aus Plastik. Das war ein Tiefpunkt.'],
  },
};

const themed: Record<ThemeName, RadioScript> = {
  classic,
  'harry-potter': harryPotter,
  barbie,
  'hunger-games': {},
  toronto: {},
};

const shows: Wording['radio']['shows'] = { 'hunger-games': show, toronto: transit };

const places: Wording['radio']['places'] = {
  [REGENTS_PARK]: ['Regent’s Park. Laut Zoo sind alle vollzählig, auch die Pinguine.'],
  [MARYLEBONE]: ['Marylebone. So schreibt man’s. Wie man’s ausspricht, weiß hier auch keiner.'],
  [BAKER_STREET]: ['Baker Street. Neun Leute haben mir schon erklärt, wie sie den Fall lösen würden.'],
  [CAMDEN_MARKET]: ['Camden Market. Ich steh hier mit Trenchcoat und Funkgerät und bin {me:der|die} Normalste.'],
  [KINGS_CROSS]: ['King’s Cross. Da ist jemand mit dem Gepäckwagen in die Wand. Jetzt guckt er, als wär’s meine.'],
  [HYDE_PARK]: ['Hyde Park. Da steht einer auf einer Kiste und schreit. Nicht unserer, aber ich hab mitgeschrieben.'],
  [OXFORD_CIRCUS]: ['Oxford Circus. Kein Löwe, kein Trapez. Ich will mein Geld zurück.'],
  [CHINATOWN]: ['Chinatown. In meinem Glückskeks steht „Dreh dich um“. Hinter mir steht eine Ente.'],
  [PICCADILLY_CIRCUS]: ['Piccadilly Circus. So hell, man könnte den Haftbefehl lesen. Wenn ihn jemand dabeihätte.'],
  [TRAFALGAR_SQUARE]: ['Trafalgar Square. Nelson hat die beste Aussicht von London und verweigert die Aussage.'],
  [COVENT_GARDEN]: ['Covent Garden. Ein Pantomime hat alles gesehen. Er ist keine große Hilfe.'],
  [LEICESTER_SQUARE]: ['Leicester Square. Der rote Teppich liegt schon. Sagt denen nicht, dass nur ich komme.'],
  [BUCKINGHAM_PALACE]: [
    'Buckingham-Palast. Ich hab die Wache gefragt, ob sie was gesehen hat. Sie hat nicht Nein gesagt.',
  ],
  [MILE_END]: ['Mile End. Von wegen eine Meile. Ich hab nachgemessen.'],
  [WESTMINSTER]: ['Westminster. Überall verdächtige Gestalten. Keine davon ist unsere.'],
  [TOWER_BRIDGE]: ['Tower Bridge. Wenn die mit mir oben drauf hochklappt, sind das Überstunden.'],
  [TOWER_HILL]: ['Tower Hill. Die Raben gucken, als würde ich ihnen Geld schulden.'],
  [ST_PAULS]: ['St Paul’s. Ich hab in der Kuppel „Jemand da?“ geflüstert. Es kam ein „Pst!“ zurück.'],
  [BANK]: ['Bank. Und weit und breit keine zum Hinsetzen.'],
  [LIVERPOOL_STREET]: ['Liverpool Street. Bis Liverpool sind es dreihundert Kilometer. Ich habe mich beschwert.'],
  [WATERLOO]: ['Waterloo. Da hat schon mal einer verloren, und der hatte deutlich mehr Leute.'],
  [BOND_STREET]: ['Bond Street. Hier kostet schon das Rumstehen.'],
  [HOLBORN]: ['Holborn. Da ist ein L drin. Es ermittelt verdeckt.'],
};

const speech = { lang: 'de-DE', prefer: /markus|viktor|martin|yannick|conrad|stefan|male/i, avoid: /female/i };

const loudspeaker: Wording['radio']['loudspeaker'] = {
  lang: /^de-DE$/,
  prefer: /anna|petra|hedda|katja|female/i,
  avoid: /compact/i,
};

export const radio: Wording['radio'] = { temperament, shared, themed, places, shows, words, speech, loudspeaker };

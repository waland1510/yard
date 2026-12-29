import * as at from '../../core/landmark-nodes';
import type { Show } from '../../core/radio-lines';

const script: Show['script'] = {
  opening: [
    ['Achtung, Fahrgäste. Ein Waschbär hat das Netz ohne Ticket betreten.', 'Für den sind also die Sperren gedacht.'],
    ['Guten Abend. Alle Linien fahren pünktlich.', 'Schnell, macht mal einer ein Foto.'],
    ['Willkommen an Bord. Es liegen keine Verspätungen vor.', 'Da stimmt was nicht. Das sagen die sonst nie.'],
    ['Achtung. Ein kleiner Fahrgast reist unter einem Sitz.', 'Endlich hat jemand einen Sitz gefunden.'],
    ['Bitte sichern Sie Ihr Mittagessen.', 'Die Ansage kommt ein Sandwich zu spät.'],
    ['Wir prüfen ein Klopfen an den Sperren.', 'Vier Pfoten. Ein Fahrschein. Geht klar.'],
  ],
  taxi: [
    [
      'Der Verdächtige ist mit einem Leihrad geflüchtet.',
      'Er kommt nicht an die Pedale. Schneller als die Straßenbahn ist er trotzdem.',
    ],
    ['An der Station fehlt ein Leihrad.', 'Typisch Waschbär. Findet das einzige mit zwei Pedalen.'],
    [
      'Der Radweg ist durch einen parkenden Lieferwagen blockiert.',
      'Immer derselbe. Der kriegt da inzwischen seine Post hin.',
    ],
    ['Fahrgästen in Eile empfehlen wir das Fahrrad.', 'Die erste ehrliche Durchsage seit Jahren.'],
    ['Bitte alle Räder an der Station abgeben.', 'Erklär das mal einem, der auf einem Baum wohnt.'],
  ],
  bus: [
    ['Die nächste Straßenbahn kommt in zwei Minuten.', 'In zwei Minuten kommt die seit Dienstag.'],
    [
      'Diese Straßenbahn fährt ab sofort in die Gegenrichtung. Danke für Ihre Flexibilität.',
      'Eine Haltestelle noch, und ich wäre zu Hause gewesen.',
    ],
    [
      'Der Verdächtige ist in eine Straßenbahn gestiegen.',
      'Lasst euch Zeit. In einer Stunde steht er noch an derselben Ampel.',
    ],
    ['Wir stehen hinter einem Auto, das links abbiegen möchte.', 'Hinter dem hab ich schon Geburtstage gefeiert.'],
    ['Die Straßenbahn kommt sehr gut voran.', 'Schiebt jemand an?'],
  ],
  underground: [
    [
      'Wir halten hier, damit sich der Zug vor uns wertgeschätzt fühlt.',
      'Ich würde mich auch gern wertgeschätzt fühlen. Zu Hause.',
    ],
    ['Grund für diese Verspätung ist eine frühere Verspätung.', 'Ganz am Anfang war es ein Pferd.'],
    ['Der Verdächtige ist in der U-Bahn. Bitte die Türen freigeben.', 'Er hält sie auf. Für seine ganze Familie.'],
    [
      'Dieser Zug fährt jetzt in Schrittgeschwindigkeit weiter.',
      'Gerade hat uns ein Kinderwagen überholt. Das Kind hat gewinkt.',
    ],
    ['Bitte hinter der gelben Linie bleiben.', 'Geht das auch auf Waschbärisch?'],
  ],
  streak: [
    ['Wieder {ride}. Das war {n}mal in Folge.', '{N}mal! Mir würde einmal reichen.'],
    [
      'Der Verdächtige nahm {n}mal hintereinander {ride.den}.',
      'Und hat einmal bezahlt. Umsteigen darf man zwei Stunden lang.',
    ],
    [
      '{Ride}, {ride} und {ride}. Wir danken für seine Treue.',
      'Ich bin seit 1986 treu. Bei mir hat sich noch keiner bedankt.',
    ],
  ],
  secret: [
    ['Es fahren Ersatzbusse. Wo genau, können wir nicht sagen.', 'Ich saß in einem. Ich kann es auch nicht sagen.'],
    ['Der Verdächtige ist in einen Ersatzbus gestiegen.', 'Dann weiß er jetzt selbst nicht, wo er ist.'],
    ['Die Ersatzbusse halten auf der anderen Straßenseite.', 'Egal, wo man steht. Es ist immer die andere.'],
    [
      'Wir haben den Verdächtigen aus den Augen verloren.',
      'Fragt im Fundbüro. Das hat donnerstags offen, ungefähr bis Donnerstag.',
    ],
    ['Bitte folgen Sie den Schildern zum Ersatzbus.', 'Das Schild klebt an einer Taube. Die ist schon umgestiegen.'],
    ['Keine Routeninformationen verfügbar.', 'Er hat also dieselbe App wie wir.'],
  ],
  double: [
    ['Es fahren jetzt zwei Straßenbahnen ein.', 'Vierzig Minuten nichts, und dann alle beide.'],
    ['Der Verdächtige ist zweimal hintereinander gefahren.', 'Na klar. Die erste Bahn war voll.'],
    ['Hier kommt die nächste Bahn. Und hier kommt die nächste.', 'Und das war’s dann bis zum Frühjahr.'],
    ['Unser Fahrgast hat zwei Anschlüsse erwischt.', 'Ich hätte gern Nachhilfe.'],
  ],
  sighting: [
    ['Kein Zugverkehr {where}. Grund ist ein Waschbär im Gleis.', 'Der hat Vorfahrt.'],
    ['{X} wurde {where} gesehen. Bitte nicht füttern.', 'Zu spät. Er hat mein Sandwich.'],
    ['Der Waschbär {where} möchte sich bitte am Schalter melden.', 'War er schon. Er hat die Tickets gefressen.'],
    ['{X} ist {where}. Bitte rechnen Sie mit Verspätungen.', 'Haben wir. Tun wir. Werden wir.'],
    ['Der Verdächtige ist {where} und trägt eine schwarze Maske.', 'Das ist sein Gesicht.'],
    ['Ein gestreifter Schwanz {where}.', 'Und wo ist der Rest von ihm?'],
    ['Hilfe für einen Fahrgast {where} erbeten.', 'Wenn er Pommes will, sag nein.'],
  ],
  arrive: [
    ['{Mate} ist {where} angekommen.', 'Es ist jemand angekommen? Schreibt das auf.'],
    ['Soeben {where} eingetroffen: {mate}.', 'Pünktlich? In dieser Stadt? Lasst euch den Ausweis zeigen.'],
    [
      '{Mate} ist {where}. Es besteht kein Anschluss.',
      'Besteht hier nie. Man steht rum und findet Anschluss an sich selbst.',
    ],
    ['{Mate} hat {place.den} erreicht. Danke für Ihre Geduld.', 'Von Geduld hab ich nie was gesagt.'],
  ],
  'last-ticket': [
    ['{Mate} hat noch genau ein {ride.card}.', 'Bloß nicht knicken. Das nimmt der Automat persönlich.'],
    ['Ein letztes {ride.card} für {mate}.', 'Das würde ich einrahmen.'],
  ],
  'out-of-tickets': [
    ['{Mate} hat keine {ride.cards} mehr. Neue gibt es an jedem funktionierenden Automaten.', 'Also nirgends.'],
    [
      'Für {mate} gibt es keine {ride.cards} mehr.',
      'Zu Fuß ist man eh schneller. Ich bin gegen die Bahn angetreten. Zweimal.',
    ],
  ],
  quiet: [
    ['Der Verdächtige wurde seit {n} Runden nicht gesehen.', 'Der Bus auch nicht.'],
    ['Derzeit liegen uns keine neuen Informationen vor.', '{N} Runden ohne Information. Das ist die Information.'],
    [
      '{N} Runden ohne Sichtung. Vielen Dank für Ihre Geduld.',
      'Hört auf, euch zu bedanken. Sonst gewöhne ich mich dran.',
    ],
  ],
  soon: [
    ['An der nächsten Haltestelle zeigt sich der Verdächtige.', 'Das glaube ich erst, wenn ich Streifen sehe.'],
    ['Bitte hinter die gelbe Linie treten. Ein Waschbär fährt ein.', 'Und haltet eure Butterbrote fest.'],
    ['Nächste Ankunft: ein Waschbär, in zwei Minuten.', 'Donnerstag also.'],
  ],
  late: [
    ['Noch {rounds} bis Betriebsschluss.', 'Wann war denn Betriebsbeginn?'],
    ['Dies ist der letzte Zug. Noch {rounds}.', 'Danach kommt der Nachtbus. Bringt eine Decke mit.'],
    [
      'Noch {rounds}. Bitte achten Sie auf Ihr Gepäck.',
      'Eine Pudelmütze, ein kalter Kaffee und jede Menge Meinungen. Alles da.',
    ],
    ['Wir erreichen in Kürze die Endstation. Noch {rounds}.', 'Den Schnurrbart hatte ich beim Einsteigen noch nicht.'],
  ],
  idle: [
    ['Die Rolltreppe an dieser Station ist ab sofort eine Treppe.', 'Bei meiner Hochzeit war sie auch schon eine.'],
    [
      'Diese Station ist am Wochenende geschlossen. Am nächsten auch.',
      'Sagt uns lieber, wann sie offen ist. Die Liste ist kürzer.',
    ],
    ['Die Bauarbeiten sind im Frühjahr abgeschlossen.', 'In welchem, sagen sie nie.'],
    [
      'Bitte gehen Sie im Wagen ganz nach hinten durch.',
      'Ganz hinten war noch nie jemand. Vielleicht wohnen da Leute.',
    ],
    ['Wir bitten um einen höflichen Umgang miteinander.', 'Ich hab mich heute früh bei einer Tür entschuldigt.'],
    ['Ihre Meinung ist uns wichtig.', 'Ich hab 1994 eine abgeschickt. Sie kommt mit der Straßenbahn.'],
    ['Im Fundbüro wurde ein Fäustling abgegeben.', 'Der linke. Es ist immer der linke.'],
    ['In diesem Winter ist mit Schnee zu rechnen.', 'Sagt das bloß nicht der Straßenbahn. Die kriegt Panik.'],
    ['Es ist jetzt 8:52 Uhr.', 'Das war es vor einer Stunde auch schon.'],
    ['Die nächste Durchsage folgt in Kürze.', 'Das ist meine Lieblingsdurchsage.'],
  ],
};

const places: Show['places'] = {
  [at.REGENTS_PARK]: [
    [
      'High Park. Die Kirschbäume stehen in voller Blüte.',
      'Gestern standen sie in voller Blüte. Es ist immer gestern.',
    ],
  ],
  [at.MARYLEBONE]: [['Danforth Avenue. Die Terrassen sind geöffnet.', 'Bei vier Grad. Und alle in kurzen Hosen.']],
  [at.BAKER_STREET]: [
    ['Mirvish Village. Zweitausend Glühbirnen an einem einzigen Laden.', 'Und meine Haltestelle liegt im Dunkeln.'],
  ],
  [at.CAMDEN_MARKET]: [
    ['Kensington Market. Bitte das geparkte Auto nicht bewegen.', 'Geht auch gar nicht. Da wächst ein Baum drin.'],
  ],
  [at.KINGS_CROSS]: [
    ['Union Station. Bitte folgen Sie den provisorischen Schildern.', 'Hab ich gemacht. Jetzt bin ich wieder hier.'],
  ],
  [at.NOTTING_HILL]: [
    ['Cabbagetown. Unser historisches Kohlviertel.', 'Ich wollte einen Kohlkopf. Den gibt es nur noch als Smoothie.'],
  ],
  [at.HYDE_PARK]: [
    [
      'Centre Island. Bitte verpassen Sie nicht die letzte Fähre.',
      'Mein Onkel hat sie verpasst. Er ist jetzt Leuchtturmwärter.',
    ],
  ],
  [at.OXFORD_CIRCUS]: [
    [
      'Yonge & Bloor. Bitte erst aussteigen lassen.',
      'Hier ist noch nie jemand ausgestiegen. Wir tauschen nur die Plätze.',
    ],
  ],
  [at.CHINATOWN]: [
    [
      'Chinatown. Umstieg zur Straßenbahn auf der Spadina Avenue.',
      'Erst mal Teigtaschen. Für den Nachtisch reicht die Zeit auch noch.',
    ],
  ],
  [at.PICCADILLY_CIRCUS]: [
    [
      'Sankofa Square. Der Platz hieß früher anders.',
      'Ich sag noch den alten Namen. In meinem Alter lernt man einen Platz nur einmal.',
    ],
  ],
  [at.TRAFALGAR_SQUARE]: [
    [
      'Nathan Phillips Square. Auf dem großen Schriftzug steht TORONTO.',
      'Damit die Straßenbahn weiß, wo sie halten muss.',
    ],
  ],
  [at.COVENT_GARDEN]: [
    [
      'St. Lawrence Market. Hier gibt es Peameal-Bacon im Brötchen.',
      'Das Einzige in dieser Stadt, das kommt, wenn man es bestellt.',
    ],
  ],
  [at.LEICESTER_SQUARE]: [
    [
      'King Street West. Das Filmfestival zeigt „Die lange Verspätung“.',
      'Vier Stunden. Ich dachte, das sind die Nachrichten.',
    ],
  ],
  [at.NATURAL_HISTORY_MUSEUM]: [
    [
      'Royal Ontario Museum. Das Skelett in der Halle ist ein Blauwal.',
      'Ich dachte, das ist der Letzte in der Schlange.',
    ],
  ],
  [at.BUCKINGHAM_PALACE]: [
    [
      'Casa Loma. Ein Schloss mit achtundneunzig Zimmern.',
      'Dem Bauherrn ging das Geld aus, und er musste ausziehen. Typisch Toronto.',
    ],
  ],
  [at.SOMERSET_HOUSE]: [
    [
      'Harbourfront. Die Eisbahn ist geöffnet.',
      'Die Eismaschine ist das einzige Fahrzeug der Stadt, das nach Plan fährt.',
    ],
  ],
  [at.MILE_END]: [
    ['Distillery District. Vorsicht, Kopfsteinpflaster.', 'Elf Hochzeiten am Tag, und alle machen dasselbe Foto.'],
  ],
  [at.WESTMINSTER]: [
    [
      'Altes Rathaus. Bitte stellen Sie Ihre Uhr nach der Turmuhr.',
      'Hab ich. Ich war zu früh bei der Arbeit. Eine Woche.',
    ],
  ],
  [at.TOWER_BRIDGE]: [
    ['Die Cherry Street Bridge ist für ein Schiff hochgeklappt.', 'Das Schiff war am Dienstag durch.'],
  ],
  [at.TOWER_HILL]: [['Fort York. Belagert seit 1813.', 'Von Eigentumswohnungen.']],
  [at.ST_PAULS]: [['Der SkyDome. Er hat inzwischen einen neueren Namen.', 'Ach ja? Hat mir keiner gesagt.']],
  [at.BANK]: [['Bay Street. Die Börse ist geschlossen.', 'Der Aufzug auch.']],
  [at.LIVERPOOL_STREET]: [
    [
      'Eglinton. Die neue Linie ist eröffnet.',
      'Beim ersten Spatenstich kam mein Sohn zur Welt. Er rasiert sich jetzt.',
    ],
  ],
  [at.WATERLOO]: [
    [
      'Exhibition Place. Am Riesenrad gibt es frittierte Butter.',
      'Ein Bissen, und man spürt, wie der Sommer zu Ende geht.',
    ],
  ],
  [at.BOND_STREET]: [
    [
      'Yorkville. Bitte nicht an die Sportwagen lehnen.',
      'Ich hab hier mal einen Kaffee gekauft. Den zahle ich heute noch ab.',
    ],
  ],
  [at.BATTERSEA]: [
    [
      'Kraftwerk Hearn. Es steht leer und hat einen sehr hohen Schornstein.',
      'Irgendwer hat damit immer Großes vor. Seit Jahrzehnten.',
    ],
  ],
  [at.HOLBORN]: [['Osgoode Hall. Die Tore sollten einst Kühe fernhalten.', 'Na ja. Fast hätte es geklappt.']],
};

const sofa: Show['sofa'] = [
  ['{Mate}, wie bewerten Sie die heutige Festnahme?', 'Vier Sterne. Wir mussten eine Weile darauf warten.'],
  ['Wo haben Sie den Verdächtigen gefasst?', '{Where}. Wir haben beide auf die Straßenbahn gewartet.'],
  ['War der Waschbär pünktlich?', 'Er war zu früh. Keiner wusste, was man da macht.'],
  ['Was hat der Verdächtige gesagt?', 'Er wollte wissen, ob sein Ticket noch gilt.'],
  ['Würden Sie diese Jagd weiterempfehlen?', 'Nur Leuten mit Auto.'],
  ['Waren unsere Schilder hilfreich?', 'Eins haben wir gefunden. Es zeigte auf eine Wand.'],
  ['Liegt etwas im Kummerkasten?', 'Er. Er wohnt da drin.'],
  ['Bitte nennen Sie den Grund Ihrer Verspätung.', 'Waschbär.'],
  ['Woran hast du ihn erkannt?', 'Er hat sich in meinem Kaffee die Hände gewaschen.'],
  ['Ein Tipp für Pendler?', 'Die Muffintüte doppelt zuknoten.'],
];

const standBy: Show['standBy'] = {
  title: 'Bitte nicht einsteigen',
  notes: [
    'Wir bitten um Entschuldigung. Der Waschbär nicht.',
    'Ersatzbusse bringen die Detektive nach Hause. Irgendwann.',
    'Zuletzt saß er in einer Straßenbahn. Er kann also nicht weit sein.',
    'Bitte prüfen Sie Ihre Biotonne. Und dann, wer den Deckel hält.',
    'Vielen Dank für Ihre Geduld. Sie ist jetzt aufgebraucht.',
    'Die Jagd geht in zwei Minuten weiter.',
  ],
};

export const transit: Show = {
  live: 'ACHTUNG',
  host: 'Lautsprecher',
  foil: 'Gord',
  channel: 'Eine Durchsage für alle Fahrgäste',
  sofaTitle: 'Fahrgastbefragung',
  sofa,
  standBy,
  script,
  places,
};

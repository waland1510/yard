import * as at from '../../core/landmark-nodes';
import type { Exchange, Show, ShowScript } from '../../core/radio-lines';

const script: ShowScript = {
  opening: [
    [
      'Willkommen, willkommen! Der Präsident ist durchgebrannt, und ich trage zweitausend Lämpchen!',
      'Eins davon auch.',
    ],
    ['Guten Abend, Panem! Wer freut sich?', 'Das ist Pflicht, Caesar. Alle freuen sich.'],
    ['Und weg ist er! Zur eigenen Haustür hinaus!', 'Er nahm die mit dem Schild „Ausgang“. Ganz hohe Schule.'],
    ['Panem, die Jagd beginnt auf mein Zeichen!', 'Sie begann, während du gewinkt hast.'],
    ['Alle Augen aufs Palasttor!', 'Vor allem die Wache, die es gerade geöffnet hat.'],
    ['Spürst du die Spannung?', 'Dein Jackett hängt am Stromanschluss meines Stuhls.'],
  ],
  taxi: [
    ['Ein Streitwagen! Und er brennt nur ein bisschen!', '„Ein bisschen“ ist die gesetzliche Obergrenze.'],
    ['Seht nur, wie die Pferde laufen!', 'Die kriegen Zuckerwürfel dafür. Ich kriege nicht mal das.'],
    ['Der weiße Anzug! Die Flammen! Das Drama!', 'Die Reinigungsrechnung.'],
    ['Er nimmt den Streitwagen, meine Damen und Herren!', 'Ohne zu blinken. Ich habe es notiert.'],
    ['Das eine Pferd holt auf!', 'Sie ziehen denselben Wagen.'],
  ],
  bus: [
    ['Ein Hovercraft! Sanft, still, silbern!', 'Und elf Minuten zu spät.'],
    ['Er hebt ab! Hoch, höher, davon!', 'Zwei Meter hoch. Steht im Faltblatt.'],
    ['Gibt es an Bord eigentlich Getränke?', 'Es gibt ein Getränk. Es schwebt.'],
    ['Der Präsident in öffentlichen Verkehrsmitteln!', 'Er hat darum gebeten, dass sie weniger öffentlich sind.'],
    ['Was für eine Luftaufnahme!', 'Das ist die Unterseite des Hovercrafts.'],
  ],
  underground: [
    ['Der Tributzug! Dreihundert Stundenkilometer!', 'Und wieder kein Platz in Fahrtrichtung.'],
    ['Es gibt einen Speisewagen. Mit Mahagoni!', 'Im Tisch steckt schon wieder ein Messer.'],
    ['Ab in den Tunnel, und das mit Stil!', 'Und mit einem Brötchen. Das Buffet hat Anzeige erstattet.'],
    ['Nächster Halt: Ruhm!', 'Nächster Halt laut Fahrplan. Es ist ein Zug.'],
    ['Kriegen wir eine Kamera in den Zug?', 'Ja. Sie ist schon im nächsten Distrikt.'],
  ],
  streak: [
    ['Schon wieder {ride}! {N}mal hintereinander!', 'Beim nächsten Mal gibt es ein belegtes Brötchen gratis.'],
    ['{N}mal am Stück! Er hat sein Markenzeichen gefunden!', 'Er hat den einen Automaten gefunden, der funktioniert.'],
    ['{Ride}, {ride}, {ride}! Ich liebe Themenabende!', 'Ich liebe Fahrpläne. Wir sind sehr verschieden.'],
    ['Schon wieder! Ist das Strategie? Ist das Liebe?', 'Das ist {ride}. Das ist {n}mal. Das ist eine Treuekarte.'],
  ],
  secret: [
    ['Ein Silberfallschirm! Da draußen verehrt ihn jemand!', 'Da draußen setzt ihn jemand von der Steuer ab.'],
    ['Ein Geschenk von einem Sponsor! Was ist wohl drin?', 'Das darf ich laut Vorschrift nicht sagen. Suppe.'],
    ['Er ist verschwunden! Ein Rätsel! Wo ist unsere Kamera?', 'Die filmt eine Gans. Es war eine sehr gute Gans.'],
    ['Womit ist er gereist? Wir werden es nie erfahren!', 'Wir hatten eine Aufgabe, Caesar. Sie lautete „Kameras“.'],
    ['Ein Raunen geht durch die Menge!', 'Man hat der Menge ein Schild gezeigt. Darauf steht „Raunen“.'],
    ['Eine geheime Fahrkarte! Was zeigen wir jetzt?', 'Dein Gesicht. Steht im Vertrag.'],
  ],
  double: [
    ['Das Jubel-Jubiläum! Zweimal in einem Zug!', 'Steht in den Regeln. Ganz klein gedruckt. Von ihm.'],
    ['Zwei Züge! Zurückspulen! Noch mal von vorn!', 'Geht nicht. Wir sind live. Das hatten wir schon.'],
    ['Tick, tack! Einmal rund um die Uhr!', 'Mein Butterbrot ist noch nicht mal ausgepackt.'],
    ['Zweimal! Mir läuft es heiß und kalt den Rücken runter!', 'Heiß sind deine Lämpchen. Kalt ist die Klimaanlage.'],
    ['Zwei Züge! Eine Wiederholung, bitte!', 'Dann liegen wir vier Züge zurück.'],
  ],
  sighting: [
    [
      'Da ist er, {where}! Und was für ein Bart!',
      'Das Gesicht ist vierzig Meter hoch. Irgendwann hätten wir ihn gefunden.',
    ],
    ['{Where}! Und der Himmel zeigt seine Schokoladenseite!', 'Er hat beide Seiten freigegeben. Schriftlich.'],
    ['Bumm! {X}, {where}!', 'Das war Konfetti. Bitte alle wieder aufstehen.'],
    ['Er ist {where}! Er strahlt! Strahlt er?', 'Das ist der weiße Anzug, Caesar. Der macht das im Scheinwerferlicht.'],
    ['{X} {where}! Er hat mich direkt angesehen!', 'Er hat die Kamera angesehen. Die Kamera wurde versetzt.'],
    ['Gesichtet {where}! Und nicht ein Lächeln!', 'Das war das Lächeln.'],
    ['Livebilder {where}! Dieses Lächeln!', 'Das ist das Plakat. Er steht dahinter.'],
    ['Da! {Where}! Standbild!', 'Wenn das bei ihm auch ginge.'],
  ],
  arrive: [
    ['Großer Auftritt für {mate} {where}!', 'Durch den Ausgang. Das Drehkreuz dreht sich noch.'],
    ['Und da ist {mate} {where}! Wink mal, Schätzchen!', '{Mate} hat einer Statue gewinkt. Die Statue war höflicher.'],
    ['{Mate}, live {place.von}!', 'Wir baten um einen Kommentar. Wir bekamen den Weg zur Toilette erklärt.'],
    ['{Mate} ist {where} angekommen! Was für ein Anblick!', 'Was für ein Anblick. Schade um den Hutständer.'],
    ['Oh, {mate} {where}! Ob das eine Falle ist?', 'Dann stünde keine Schlange davor.'],
  ],
  'last-ticket': [
    ['Nur noch ein {ride.card} für {mate}! Diese Spannung!', 'Da drüben steht ein Automat. Es sagt nur keiner was.'],
    ['Das letzte {ride.card} für {mate}! Wird es klug eingesetzt?', 'Steht hier im Ablaufplan: „Nein.“'],
  ],
  'out-of-tickets': [
    ['{Mate} hat keine {ride.cards} mehr!', 'Schuhe, Caesar. Gleich bekommen wir Schuhe zu sehen.'],
    [
      'Schluss mit {ride} für {mate}! Greift in die Tasche, liebe Zuschauer!',
      'Ihr könnt ein Ticket sponsern. Bitte nicht wieder Suppe.',
    ],
  ],
  quiet: [
    [
      '{N} Runden und keine Spur! Ich sitze nur noch auf der Stuhlkante!',
      'Das ist ein Hocker. Der besteht nur aus Kante.',
    ],
    [
      'Wo steckt er? {N} Runden reine Hochspannung!',
      'Wir zeigen seit Dienstag denselben Rosenbusch. Er hat einen Fanclub.',
    ],
    ['Ruhig, nicht wahr? Zu ruhig!', 'Wir könnten es genießen, Caesar. Nur ein einziges Mal.'],
    ['Seit {n} Runden kein Lebenszeichen von ihm!', 'Dem Rosenbusch wurde eine eigene Sendung angeboten.'],
  ],
  soon: [
    [
      'Gleich ist es so weit! Macht die Konfettikanone bereit!',
      'Wer war an der Kanone? Da steckt ein Butterbrot drin.',
    ],
    ['Festhalten! Gleich leuchtet der Himmel auf!', 'Wer eine Perücke besitzt, hält sie jetzt bitte fest.'],
    ['Im nächsten Zug sehen wir dieses Gesicht!', 'Die Maske weiß Bescheid. Sie weint.'],
    ['Jetzt nicht blinzeln, Panem!', 'Ihr dürft blinzeln. Der Ausschuss hat einmal Blinzeln genehmigt.'],
  ],
  late: [
    ['Nur noch {rounds}! Ich kriege keine Luft!', 'Das ist das Korsett. Das ist schon den ganzen Abend das Korsett.'],
    ['{Rounds} noch! Kriegen sie ihn?', 'Ich hatte auf die Gans gesetzt.'],
    ['Gleich ist es vorbei! Ich weine nicht, du weinst!', 'Dir ist eine Wimper abgegangen. Die linke. In meine Suppe.'],
    [
      'Noch {rounds}, Claudius! Hier wird Geschichte geschrieben!',
      'Ich habe zwei Schlüsse getippt. Mit jedem davon ginge ich gern nach Hause.',
    ],
  ],
  idle: [
    ['Schalten wir zu unseren Experten!', 'Die Experten sind wir.'],
    ['Verrat uns, Claudius: Wen trägst du heute?', 'Ein Hemd.'],
    ['Der Präsident hat uns ein reizendes Briefchen geschickt!', 'Darin steht „Kamera aus“. In Rosen.'],
    ['Haymitch, ein Rat für unsere Zuschauer?', 'Er sagt: am Leben bleiben. Und ob es auch leiser geht.'],
    ['Effie sagt, heute ist ein ganz, ganz, ganz großer Tag!', 'Das sagt sie auch, wenn die Müllabfuhr kommt.'],
    ['Und nun ein Wort von unseren Sponsoren!', 'Das Wort lautet „Rückerstattung“.'],
    ['Peeta hat sich wieder getarnt! Wer entdeckt ihn?', 'Du lehnst an ihm.'],
    ['Ist Livefernsehen nicht herrlich?', 'Man hatte mir das Wetter versprochen. Ich habe Wetter gelernt.'],
    ['Kater Butterblume ist das Thema des Abends!', 'Ein Interview hat er abgelehnt. Mit den Krallen.'],
    ['Die Spotttölpel singen mit!', 'Sie können jetzt meinen Klingelton.'],
    ['Eine Zuschauerfrage!', 'Deine Mutter will ihr Jackett zurück.'],
  ],
};

const places: Readonly<Record<number, readonly Exchange[]>> = {
  [at.REGENTS_PARK]: [
    ['{Mate} im Übungswald! Hört nur, die Singvögel!', 'Die machen gerade dich nach, Caesar. Gar nicht schlecht.'],
  ],
  [at.MARYLEBONE]: [
    [
      '{Mate} im „Lorbeer“, wo es zum Abendessen eine Show gibt!',
      'Die Show sind wir. Die Suppe hat die bessere Quote.',
    ],
  ],
  [at.BAKER_STREET]: [
    [
      '{Mate} in der Baker Street! Laut Aushang verstecken sich hier Rebellen!',
      'Dann ist es ein schlechtes Versteck. Es hat einen Aushang.',
    ],
  ],
  [at.CAMDEN_MARKET]: [
    ['{Mate} im Hob! Was ist heute im Eintopf?', 'Auf dem Schild steht „Keine Namen“. Das gilt auch für den Eintopf.'],
  ],
  [at.KINGS_CROSS]: [
    ['{Mate} auf dem roten Teppich, direkt am Bahnsteig!', 'Den Teppich bitte freihalten. Ja, du auch, {mate}.'],
  ],
  [at.NOTTING_HILL]: [
    ['{Mate} in der Stylistengasse! Her mit der großen Perücke!', 'Die große ist eingerüstet, Caesar.'],
  ],
  [at.HYDE_PARK]: [
    ['{Mate}, direkt am goldenen Füllhorn!', 'Das ist keine Rutsche, {mate}. Inzwischen hängt ein Schild dran.'],
  ],
  [at.OXFORD_CIRCUS]: [
    ['{Mate} auf der Paradeallee! Hört nur, die Menge!', 'Jubel wird erwartet. So steht es am Absperrgitter.'],
  ],
  [at.CHINATOWN]: [
    ['{Mate} in der Fallschirmgasse! Geschenke im Stundentakt!', 'Die Stunde kostet extra. Der Fallschirm auch.'],
  ],
  [at.PICCADILLY_CIRCUS]: [
    ['{Mate}, vierzig Meter groß, auf allen Bildschirmen!', 'Da hängt Spinat zwischen den Zähnen. In 4K.'],
  ],
  [at.TRAFALGAR_SQUARE]: [
    [
      '{Mate} bei der Blechparade! Jeder Wagen ist zum Aufziehen!',
      'Nach fünf Minuten sind sie abgelaufen. {Mate} auch.',
    ],
  ],
  [at.COVENT_GARDEN]: [
    ['{Mate} bei der Modenschau! Das Kleid steht in Flammen!', 'Das gehört so. Stell den Eimer wieder hin, {mate}.'],
  ],
  [at.LEICESTER_SQUARE]: [
    ['{Mate} ist auf meiner Bühne! Auf meiner ureigenen Bühne!', 'In deinem ureigenen Sessel. Lass gut sein.'],
  ],
  [at.NATURAL_HISTORY_MUSEUM]: [
    [
      '{Mate} in der Halle der Sieger! So viel Gold!',
      'Jede Statue ist einen halben Meter größer als ihr Sieger. Ich habe nachgemessen.',
    ],
  ],
  [at.BUCKINGHAM_PALACE]: [
    [
      '{Mate} vor der Präsidentenvilla! Riecht nur, die Rosen!',
      'Es ist keiner zu Hause. Darum geht es heute Abend ja.',
    ],
  ],
  [at.SOMERSET_HOUSE]: [
    ['{Mate} im Trainingscenter! Seht euch diese Haltung an!', 'Die Strohpuppe führt nach Punkten.'],
  ],
  [at.MILE_END]: [['{Mate} am Kai von Distrikt 4! Riecht ihr das Meer?', 'Das ist Finnicks Mittagessen.']],
  [at.WESTMINSTER]: [
    ['{Mate} am Justizgebäude! Um zwölf spricht der Präsident!', 'Er verspätet sich womöglich. Er wird gerade gejagt.'],
  ],
  [at.TOWER_BRIDGE]: [
    [
      '{Mate} am Flusstor! Alles einsteigen in Richtung Distrikte!',
      'Anleger drei. Vorsicht beim Einsteigen: Die Lücke misst zwei Meter.',
    ],
  ],
  [at.TOWER_HILL]: [
    [
      '{Mate} an der Kaserne der Friedenswächter! So ordentlich!',
      'Es ist Zapfenstreich. Die liegen alle im Bett, Caesar.',
    ],
  ],
  [at.ST_PAULS]: [
    ['{Mate} unter der Großen Kuppel! Ist sie nicht nahtlos?', 'Eine Naht gibt es. Wir haben ein Schild drangehängt.'],
  ],
  [at.BANK]: [
    ['{Mate} an der Sponsorenbörse! Ist das Glück mit uns?', 'Eher nicht. Die Quoten stehen schon auf einer Tasse.'],
  ],
  [at.LIVERPOOL_STREET]: [
    [
      '{Mate} am Tributbahnhof! Züge aus allen Distrikten!',
      'Alle verspätet. Das Einzige, was die Distrikte gemeinsam haben.',
    ],
  ],
  [at.WATERLOO]: [['{Mate} an der großen Uhr! Tick, tack!', 'Um zwölf Blitze. Um vier Nebel. Tee gibt es nie.']],
  [at.BOND_STREET]: [
    ['{Mate} bei Asche & Seide! Kleider, auf Wunsch angezündet!', 'Bitte Abstand halten. Das war die Umkleidekabine.'],
  ],
  [at.BATTERSEA]: [
    ['{Mate} am Kraftwerk von Distrikt 5! Welche Kraft!', 'Ein Mann auf einem Fahrrad, Caesar. Wink ihm mal.'],
  ],
  [at.HOLBORN]: [['{Mate} in der Spielzentrale! So viele Knöpfe!', 'Wer war am Wetter? In meinem Büro hagelt es.']],
};

const sofa: readonly Exchange[] = [
  ['{Mate}! Du hast den Präsidenten gefasst! Wie fühlt sich das an?', 'Wie ein Dienstag. Ein langer.'],
  ['Und da stand er, {where}! Was hat er gesagt?', 'Er hat gefragt, ob ich einen Termin habe.'],
  ['Hattest du zwischendurch Angst?', 'Vor den Perücken.'],
  ['Er ist so schön gerannt! Ist er nicht schön gerannt?', 'Er ist gegangen. Zügig. Gerannt sind wir.'],
  ['Ein paar Worte an den Präsidenten?', 'Vorsicht mit den Rosen, wenn Sie wieder reingehen.'],
  ['Würdest du das alles noch einmal machen?', 'Angeblich geht es in einer Minute wieder los.'],
  ['Ein Lächeln für die Zuschauer zu Hause?', 'Das war es schon.'],
  ['Was machst du mit dem Preisgeld?', 'Brot.'],
  ['Was war am schwersten?', 'An deinem Kamerateam vorbeizukommen.'],
  ['Eine Botschaft an die Nation?', 'Kriege ich jetzt meinen Mantel zurück?'],
];

const standBy = {
  title: 'Wir bitten um etwas Geduld',
  notes: [
    'Der Präsident ist uns abhandengekommen. Kamera vier ebenfalls.',
    'Es ist alles in Ordnung. Er ist genau dort, wo er sein möchte.',
    'Im Anschluss sehen Sie: neunzig Minuten eine Rose.',
    'Erstattungen sind möglich. In Suppe.',
    'Dem Präsidenten geht es gut. Es geht ihm gut. Fragen Sie nicht weiter.',
    'Caesar weint. Es ist Glitzer. Es ist kompliziert.',
  ],
};

export const show: Show = {
  live: 'LIVE',
  host: 'Caesar Flickerman',
  foil: 'Claudius Templesmith',
  channel: 'Kapitol-Fernsehen, live',
  sofaTitle: 'Bei Caesar auf dem Sofa',
  sofa,
  standBy,
  script,
  places,
};

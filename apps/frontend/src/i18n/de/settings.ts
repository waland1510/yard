import type { Reader } from '../facts';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { allOf, oneDecimal, stops } from './numbers';
import { cityOf } from './places';
import { rideForms, ticketCount } from './rides';
import { table } from './table';
import { themes } from './themes';

type Settings = Wording['settings'];

const PICTURES = { low: 'Flüssig', high: 'Schön' };

const rules: Settings['rules'] = {
  title: 'Spielregeln',
  close: 'Regeln schließen',
  lesson: 'Lieber gleich in den Einsatz? Spiel deinen ersten Fall',
  sections: (theme, game, other) => {
    const x = themes[theme].culprit;
    const t = themes[theme].transportation;
    const { detective, culprit } = game.tickets;
    const button = (reader: Reader) => table.map.whereIs({ role: 'culprit', theme, name: x, typed: false }, reader);
    const secret = rideForms(theme, 'secret');
    const held = ({ taxiTickets, busTickets, undergroundTickets }: typeof detective | typeof culprit) => [
      ticketCount(theme, 'taxi', taxiTickets),
      ticketCount(theme, 'bus', busTickets),
      ticketCount(theme, 'underground', undergroundTickets),
    ];
    const extras = [
      ticketCount(theme, 'secret', culprit.secretTickets ?? 0),
      ticketCount(theme, 'double', culprit.doubleTickets ?? 0),
    ];
    const quick = other.length === 'quick';
    return [
      {
        title: 'Ziel',
        items: [
          `${x} versteckt sich irgendwo in ${cityOf(theme)}, und bis zu fünf Detektive suchen.`,
          `Die Detektive gewinnen, wenn einer von ihnen auf der Haltestelle von ${x} landet. Oder wenn ${x} in der Falle sitzt, also am Zug ist und nicht mehr wegkommt.`,
          `${x} gewinnt nach ${game.rounds} Runden auf freiem Fuß, oder sobald kein Detektiv mehr ziehen kann.`,
        ],
      },
      {
        title: 'Ablauf',
        items: [
          'Alle starten an verschiedenen Haltestellen. Welche das sind, entscheidet das Los.',
          `In jeder Runde zieht zuerst ${x}, dann ein Detektiv nach dem anderen. Auch in der letzten.`,
          `Ein Zug bringt dich auf einer Linie zur nächsten Haltestelle und kostet ein passendes Ticket: ${t.taxi} (gelb), ${t.bus} (grün) oder ${t.underground} (rot).`,
          'Zwei Detektive dürfen nie an derselben Haltestelle stehen. Wer sich keinen Zug mehr leisten kann, setzt aus.',
        ],
      },
      {
        title: 'Tickets',
        items: [
          `Jeder Detektiv hat am Anfang ${allOf(held(detective))}. Weg ist weg.`,
          `${x} hat am Anfang ${allOf([...held(culprit), ...extras])}.`,
        ],
      },
      {
        title: `Die Tricks von ${x}`,
        items: [
          `Niemand sieht ${x}, außer in den Runden ${allOf(game.reveals.map(String))}. Dann sehen es alle.`,
          `${capital(secret.ein)} verbirgt, womit ${x} unterwegs ist.`,
          `${capital(rideForms(theme, 'double').ein)} erlaubt ${x} zwei Züge hintereinander.`,
          `${capital(rideForms(theme, 'river').der)} (blau, gestrichelt) gehört ${x} allein und kostet immer ${secret.einen}.`,
        ],
      },
      {
        title: 'Die Karte lesen',
        items: [
          `Als Detektiv drückst du „${button('squad')}“, und jede Haltestelle leuchtet, an der ${x} sein könnte.`,
          `Als ${x} drückst du „${button('fugitive')}“. Dann siehst du dieselben Laternen und dazu, wie viele Haltestellen die Detektive nach jedem deiner Tickets absuchen müssten.`,
          'Zeig auf der Nachtkarte auf eine Haltestelle, um zu sehen, wohin es von dort weitergeht. Auf dem Touchscreen hältst du sie gedrückt.',
        ],
      },
      {
        title: table.length.names[other.length],
        items: [
          `Ein ${quick ? 'kurzes' : 'langes'} Spiel dauert ${other.rounds} Runden, mit ${quick ? 'weniger' : 'mehr'} Tickets und mit Sichtungen in den Runden ${allOf(other.reveals.map(String))}.`,
        ],
      },
      {
        title: 'Steuerung',
        items: [
          'Auf der Straße: Sieh dich um und geh mit den Pfeiltasten, WASD oder am Touchscreen mit dem Stick umher. Klick auf ein Fahrzeug oder eine Station oder drück E, um loszufahren. H zeigt alle Tasten.',
          'Auf der Karte: Klick auf eine leuchtende Haltestelle, um zu ziehen. Auf der Google-Karte öffnet ein Rechtsklick Street View.',
          'Oben auf dem Bildschirm wechselst du zwischen beiden, von der Straße aus auch mit Tab. M listet deine Züge auf.',
        ],
      },
    ];
  },
};

export const settings: Settings = {
  title: 'Einstellungen',
  back: 'Zurück zu den Einstellungen',
  close: 'Einstellungen schließen',
  sound: {
    title: 'Ton',
    allMuted: 'Es ist alles stummgeschaltet.',
    unmute: 'Ton an',
    music: { name: 'Musik', says: 'Die Jazzband hinter der Verfolgungsjagd', volume: 'Lautstärke der Musik' },
    effects: {
      name: 'Geräusche',
      says: 'Straßen, Sehenswürdigkeiten, Tickets und Alarm',
      volume: 'Lautstärke der Geräusche',
    },
    voices: { name: 'Stimmen', says: 'Die Zentrale und das Team', volume: 'Lautstärke der Stimmen' },
    percent: (amount) => `${amount} Prozent`,
    off: 'Aus',
  },
  journeys: {
    title: 'Fahrten',
    cinematic: { name: 'Großes Kino', says: 'Genieß die ganze Fahrt. Überspringen geht jederzeit.' },
    quick: { name: 'Zügig', says: 'Eine kurze Blende zwischen den Haltestellen.' },
    instant: { name: 'Sofort', says: 'Direkt zur nächsten Haltestelle. Ohne Trödeln.' },
  },
  pictures: {
    title: 'Straßenansicht',
    auto: { name: 'Automatisch', says: (picked) => `Sucht für dich aus. Auf diesem Gerät: ${PICTURES[picked]}.` },
    low: { name: PICTURES.low, says: 'Einfacheres Licht. Hilft, wenn die Straße ruckelt oder der Akku schwächelt.' },
    high: {
      name: PICTURES.high,
      says: 'Leuchtende Laternen, weiche Schatten und Regen. Verlangt deinem Gerät mehr ab.',
    },
  },
  season: {
    title: 'Jahreszeit',
    auto: 'Nach dem Kalender',
    none: 'Straßen wie immer',
    says: 'Nur das Aussehen ändert sich. Die Aufträge richten sich nach dem Kalender.',
  },
  maps: {
    title: 'Karte',
    night: { name: 'Nachtkarte', says: 'Die Stadt bei Nacht, fürs Spiel gezeichnet' },
    google: { name: 'Google-Karte', says: 'Echte Straßen, mit Fotos zum Umsehen' },
    googleFailed: 'Google Maps lädt gerade nicht',
    wrongCity: 'Zeigt London, gejagt wird aber in Toronto',
  },
  walking: {
    title: 'Zu Fuß',
    sensitivity: { name: 'Blicktempo', says: 'Wie schnell sich die Sicht dreht' },
    view: { name: 'Sichtfeld', says: 'Weiter gestellt zeigt es mehr Straße auf einmal' },
    inverted: { name: 'Umgekehrte Sicht', says: 'Nach oben heißt nach unten, wie im Flugzeug' },
    bobbing: { name: 'Kopfwippen', says: 'Die Sicht schwankt ein wenig bei jedem Schritt' },
    degrees: (amount) => `${amount} Grad`,
    factor: (amount) => `${oneDecimal.format(amount)}×`,
  },
  atTheTable: {
    broadcast: {
      gap: (n: number) => `${stops(n)} vom letzten Sichtungsort entfernt`,
      lost: (name: string) => `Ein Geheimticket. Die Spur von ${name} verliert sich.`,
      create: 'Zuschauerlink erstellen',
      about: 'Nur zuschauen · 24 Stunden · Verdeckte Züge bleiben geheim',
      share: 'Zuschauerlink teilen',
      watch: 'Jagd verfolgen',
      connecting: 'Verbindung läuft…',
      failed: 'Kein Link erstellt. Erneut versuchen.',
      expired: 'Übertragung vorbei oder Link ungültig.',
      retry: 'Verbinde erneut…',
      live: 'Live',
      replay: 'Wiederholung',
      back: 'Zurück zu Live',
      final: 'Endstand',
      result: 'Zum Ergebnis',
      round: 'Runde',
      waiting: 'Warten auf den ersten Zug',
      hidden: 'Abgetaucht',
      sighting: 'Gesichtet',
      near: 'Eine Station vom letzten Sichtungsort entfernt',
      trail: 'Zurück am letzten Sichtungsort',
      squad: 'Die Ermittler gewinnen',
      escaped: 'Die Flucht ist gelungen',
      overhead: 'Vogelperspektive',
      voice: 'Audiokommentar',
      home: 'Startseite',
      history: 'Zug wiederholen',
    },
    title: 'Am Tisch',
    invite: 'Jemanden einladen',
    copied: 'Link kopiert',
    game: (code) => `Spiel ${code}`,
    call: 'Im Anruf mitreden',
    callAbout: 'Ton und Video mit deinen Freunden',
    talking: (count) => `${count === 1 ? '1 redet' : `${count} reden`} schon`,
    pair: 'Handy koppeln',
    pairAbout: 'Straße auf dem Handy, Karte hier',
    chatter: { name: 'Funkgeplauder', says: 'Bemerkungen der KI im Polizeifunk' },
    commentaries: {
      'hunger-games': { name: 'Livekommentar', says: 'Caesar und Claudius reden die ganze Jagd über dazwischen' },
      toronto: {
        name: 'Bahnsteigdurchsagen',
        says: 'Der Lautsprecher erklärt die Verspätung. Gord glaubt kein Wort.',
      },
    },
  },
  help: {
    title: 'Hilfe',
    rules: 'Spielregeln',
    tour: 'Rundgang machen',
    tourAbout: 'Ein kurzer geführter Rundgang, in einem neuen Tab',
    keysTitle: 'Tasten',
    keys: {
      walk: ['WASD', 'Gehen. Die Pfeiltasten gehen auch und drehen dich'],
      run: ['Umschalt', 'Halten, um zu rennen'],
      jump: ['Leertaste', 'Springen oder eine Fahrt überspringen'],
      crouch: ['C', 'Halten, um dich zu ducken'],
      use: ['E', 'In das einsteigen, was du gerade ansiehst, und drinnen losfahren'],
      closer: ['Y', 'Halten, um genauer hinzusehen. Die rechte Maustaste tut es auch'],
      torch: ['F', 'Taschenlampe an oder aus'],
      h: ['H', 'Diese Tasten zeigen oder verstecken'],
      tab: ['Tab', 'Von der Straße zur Karte'],
      m: ['M', 'Deine Züge auflisten'],
      space: ['Leertaste', 'Diese Fahrt überspringen'],
      s: ['S', 'Ton an oder aus'],
      o: ['O', 'Einstellungen'],
      esc: ['Esc', 'Maus loslassen'],
    },
  },
  leaving: {
    open: 'Spiel verlassen',
    title: 'Dieses Spiel verlassen?',
    about:
      'Die KI hält deinen Platz warm, solange du weg bist. „Spiel fortsetzen“ auf der Startseite bringt dich zurück.',
    aboutDemo: 'Das ist eine Demo, darum endet das Spiel hier.',
    stay: 'Weiterspielen',
    leave: 'Verlassen',
  },
  pairing: {
    needsServer: 'Steig erst in ein laufendes Spiel ein. Zum Koppeln braucht es den Server.',
    asking: 'Code wird angefordert…',
    picture: 'QR-Code zum Koppeln',
    about: 'Halte die Handykamera auf diesen Code oder öffne den Link auf dem Handy.',
    link: 'Link zum Koppeln',
    copy: 'Kopieren',
    copied: 'Kopiert',
    waiting: 'Warten auf dein Handy…',
    offline: 'Der Computer hat die Verbindung verloren. Versuch es noch mal, sobald sie wieder steht.',
    paired: 'Handy gekoppelt',
    lost: 'Handy getrennt',
    unpair: 'Trennen',
    unpairHint: 'Nicht mehr auf zwei Bildschirmen spielen',
  },
  rules,
};

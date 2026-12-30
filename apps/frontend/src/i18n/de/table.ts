import type { Person } from '../facts';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { rounds, roundsDative, stops } from './numbers';
import { cityOf, labelOf, placeForms } from './places';
import { nameOfRide, noTicket, rideForms, ticketCount } from './rides';

type Table = Wording['table'];
type Ride = Parameters<Table['rides']['row']>[0];

const LENGTHS: Table['length']['names'] = { quick: 'Kurzes Spiel', full: 'Langes Spiel' };
const lasts: Table['length']['lasts'] = (total, minutes) => `${rounds(total)}, etwa ${minutes} Minuten`;

const isStanding = (guard: Person) => `${guard.name} steht schon da`;
const noTicketFor = ({ paying, to }: Ride) => capital(noTicket(to.theme, paying));
const leftAfter = ({ left }: Ride) => (left > 1 ? `danach noch ${left - 1}` : 'danach Schluss');
const way = ({ by, to }: Ride) => `${nameOfRide(to.theme, by)} ${placeForms(to).zu}, Haltestelle ${to.node}`;

const rides: Table['rides'] = {
  row: (ride) => {
    if (ride.guard) return `${way(ride)}. Blockiert: ${isStanding(ride.guard)}`;
    return `${way(ride)}. ${ride.left > 0 ? `Noch ${ticketCount(ride.to.theme, ride.paying, ride.left)}` : noTicketFor(ride)}`;
  },
  refusal: (ride) => (ride.guard ? isStanding(ride.guard) : noTicketFor(ride)),
  cost: ({ paying, to }) => ticketCount(to.theme, paying, 1),
  leftAfter,
  setOff: { click: 'oder klicken, und los', tap: 'Tippen, und los' },
  walkOut: 'Geh raus und schau dich um',
  sign: (ride) => {
    if (ride.guard) return `${way(ride)}. ${isStanding(ride.guard)}`;
    if (ride.left <= 0) return `${way(ride)}. ${noTicketFor(ride)}`;
    return `${way(ride)}. ${ticketCount(ride.to.theme, ride.paying, 1)}, ${leftAfter(ride)}`;
  },
  tooltip: (to, ways) => {
    const guard = ways.find((ride) => ride.guard)?.guard;
    if (guard) return `${labelOf(to)}\n${isStanding(guard)}`;
    const lines = ways.map((ride) => {
      const by = nameOfRide(to.theme, ride.by);
      if (ride.left <= 0) return `${by}, ${noTicket(to.theme, ride.paying)}`;
      const paidWith = ride.paying === ride.by ? '' : `${nameOfRide(to.theme, ride.paying)}, `;
      return `${by}, ${paidWith}${leftAfter(ride)}`;
    });
    return [labelOf(to), ...lines].join('\n');
  },
};

const wait: Table['briefing']['wait'] = ({ rounds: away, nextMove }) => {
  if (away === 0) return 'diese Runde';
  if (nextMove) return 'im nächsten Zug';
  return away === 1 ? 'nächste Runde' : `in ${roundsDative(away)}`;
};

const paid: Table['trail']['paid'] = (theme, by, double) =>
  `${nameOfRide(theme, by)}${double ? `, ${nameOfRide(theme, 'double')}` : ''}`;

const lastSeen: Table['map']['lastSeen'] = (roundsAgo) =>
  roundsAgo === 0 ? 'Gerade eben hier gesehen' : `Vor ${roundsDative(roundsAgo)} hier gesehen`;

export const table: Table = {
  anonymous: 'Unbekannt',
  length: {
    names: LENGTHS,
    lasts,
    line: (game, total, minutes) => `${LENGTHS[game]}: ${lasts(total, minutes)}`,
  },
  rides,
  moves: {
    label: 'Mögliche Züge',
    title: 'Züge',
    count: (count) => `Züge: ${count}`,
    notYet: 'Du bist noch nicht dran. Sobald du es bist, stehen hier deine Züge.',
    guarded: (guard) => `${guard.name} steht da`,
    noTicket: 'kein Ticket',
    left: (count) => `×${count}`,
  },
  dock: {
    label: 'Spielleiste',
    collapse: 'Leiste einklappen',
    expand: 'Leiste ausklappen',
    caseName: (code) => `Fall ${code}`,
    title: (name, round, of) => `${name} · Runde ${round} von ${of}`,
    squad: 'Team',
    trail: 'Spur',
    trailRound: (round) => `R${round}`,
    rail: (round, of) => `R ${round} / ${of}`,
    waiting: 'Warten auf das Spiel…',
  },
  briefing: {
    label: 'Lage in diesem Zug',
    nextReveal: 'Zeigt sich',
    wait,
    noneLeft: 'nicht mehr',
    lastSeen: 'Gesichtet',
    round: (round) => `Runde ${round}`,
    notYet: 'noch nirgends',
    since: 'Seitdem',
    soFar: 'Züge bisher',
    none: 'keine',
    tickets: 'Deine Tickets',
  },
  seats: {
    ai: 'KI',
    you: 'DU',
    turn: 'DRAN',
    backToYours: 'Zurück auf deinen Platz',
    viewAs: (who) => `Das Brett mit den Augen von ${who.name} sehen`,
    lastTicket: 'Letztes Ticket',
    tickets: (theme, kind, count) => `${nameOfRide(theme, kind)}: ${count}`,
  },
  trail: {
    title: (fugitive) => `Spur: ${fugitive.name}`,
    reveals: (on) => `Sichtung: ${on.join(', ')}`,
    paid,
    paidIn: (round, theme, by, double) => `Runde ${round}: ${paid(theme, by, double)}`,
    paidAt: (at, by, double) => `${paid(at.theme, by, double)}, ${labelOf(at)}`,
    played: 'gespielt',
    reveal: 'Sichtung',
    current: 'aktuell',
  },
  turn: {
    yours: 'Du bist dran',
    of: (who) => `${who.name} ist dran`,
  },
  pills: {
    round: 'Runde',
    roundOf: (round, of) => `Runde ${round} von ${of}`,
    over: 'Spiel vorbei',
    map: 'Karte',
    street: 'Straße',
    toMap: 'Karte öffnen',
    toStreet: 'Zur Straßenansicht wechseln',
    tabKey: 'Tab',
    spaceKey: 'Leertaste',
    skip: 'Weiter',
    skipRide: 'Fahrt überspringen',
    seenNow: (fugitive, round) => `${fugitive.name} gesichtet · Runde ${round}`,
    seenNext: (fugitive, when) => `${fugitive.name} zeigt sich ${wait(when)}`,
    demo: 'Demo',
    demoHint: 'Hier spielt niemand mit, weder Server noch KI',
  },
  specials: {
    secretHint: 'Verbirg, womit du in diesem Zug unterwegs bist',
    doubleHint: 'Mach diesmal zwei Züge hintereinander',
    secondMove: 'Jetzt dein zweiter Zug',
    gifts: {
      classic: [
        { note: 'Ein Ersatzschnurrbart. Bitte nicht beide tragen.', from: 'Ihr Schneider' },
        { note: 'Belegte Brote. Die mit Käse sind Attrappen.', from: 'Mutti' },
        { note: 'Nach dem Lesen verbrennen. Vorsicht, Gardinen.', from: 'Ein Freund beim Yard' },
        { note: 'Ein Schirm, seit 1887 nicht abgeholt. Steht Ihnen.', from: 'Das Fundbüro' },
        { note: 'Freitag ist Miete fällig. Bleiben Sie bitte flüchtig.', from: 'Ihre Vermieterin' },
      ],
      'harry-potter': [
        { note: 'Umhang an, Bella. Lachen aus.', from: 'Narzissa' },
        { note: 'Unsichtbar heißt nicht unhörbar.', from: 'Lucius' },
        { note: 'Umhang nur geliehen. Brandflecken werden berechnet.', from: 'Borgin und Burkes' },
        { note: 'Deine Stiefel gucken raus. Unverkennbar deine.', from: 'Narzissa' },
        { note: 'Verhex die Eule nicht. Sie bringt nur die Post.', from: 'Das Eulenpostamt' },
      ],
      barbie: [
        { note: 'Sonnenbrille, auch drinnen. Da fragt keiner.', from: 'Deine Stylistin' },
        { note: 'Der Schnurrbart gehört unter die Nase, Süße.', from: 'Die Perückenbar' },
        { note: 'Neue Haare, neuer Name, gleiches Funkeln.', from: 'Deine Stylistin' },
        { note: 'Falls jemand fragt: Du bist eine Lampe.', from: 'Deine beste Freundin' },
        { note: 'Glitzer ist keine Verkleidung. Trag ihn trotzdem.', from: 'Deine beste Freundin' },
      ],
      'hunger-games': [
        { note: 'Eine frische Rose. Die alte wirkte nervös.', from: 'Ihr Gärtner' },
        { note: 'Stilvoll verschwinden, Herr Präsident. Kinn hoch!', from: 'Effie' },
        { note: 'Es ist Suppe. Sie wurde vorgekostet. Zweimal.', from: 'Die Küche' },
        { note: 'Weiße Handschuhe. Bitte das Kapitol nicht anfassen.', from: 'Ihr Schneider' },
        { note: 'Bitte lächeln! Sie sind live in zwölf Distrikten.', from: 'Caesar' },
      ],
      toronto: [
        { note: 'Der Mantel ist für drei. Ich habe nachgemessen.', from: 'Ihr Schneider' },
        { note: 'Nimm den Ersatzbus. Den findet kein Mensch.', from: 'Ein Stammfahrgast' },
        { note: 'Ein halber Donut. Die andere Hälfte war gut.', from: 'Dein Cousin' },
        { note: 'Ein Umsteigeticket von 1987. Versuch’s trotzdem.', from: 'Gord' },
        { note: 'Neuer Deckel auf der Biotonne. Viel Glück.', from: 'Ihre Stadtverwaltung' },
      ],
    },
  },
  cards: {
    button: 'Grußkarte',
    ready: 'Gruß bereit',
    hint: 'Lass hier eine kleine Frechheit für die Detektive liegen',
    leaving: (taunt) => `Hier bleibt liegen: „${taunt}“ Klick, um sie zurückzunehmen.`,
    label: 'Grußkarte hinterlassen',
    title: 'Eine Grußkarte an dieser Haltestelle',
    about: 'Wer sie findet, erfährt auch, in welcher Runde du hier warst.',
    own: 'Selbst schreiben',
    ownLabel: 'Eigene Grußkarte schreiben',
    use: 'Nehmen',
    putAway: 'Grußkarte wegstecken',
    postmark: 'Runde',
    postmarkAtStart: 'Start',
  },
  map: {
    city: cityOf,
    mottoes: {
      classic: 'bei Nacht',
      'harry-potter': 'nur für Zauberer',
      barbie: 'im Traumlicht',
      'hunger-games': 'im Namen Panems',
      toronto: 'mit Verspätung',
    },
    river: (theme) => (theme === 'toronto' ? 'Der mächtige Don' : 'Themse'),
    label: (theme) => `Karte von ${cityOf(theme)} bei Nacht`,
    piece: (who, at) => `${who.name}, ${labelOf(at)}`,
    youAreHere: (at) => `Du bist hier: ${labelOf(at)}`,
    tag: (round) => `Runde ${round}`,
    lastSeen,
    lastSeenAt: (roundsAgo, at) => `${lastSeen(roundsAgo)}: ${labelOf(at)}`,
    whereIs: (fugitive, reader) => (reader === 'fugitive' ? 'Was sie wissen' : `Wo ist ${fugitive.name}?`),
    whereIsHint: (fugitive, reader) =>
      reader === 'fugitive'
        ? 'Jede Haltestelle beleuchten, an der dich die Detektive suchen könnten'
        : `Jede Haltestelle beleuchten, an der ${fugitive.name} sein könnte`,
    dispatch: { closing: 'Der Kreis wird enger!', lock: 'Nur ein möglicher Halt!', near: 'Ein Halt bis zur Sichtung!' },
    couldBeAt: (count) => stops(count),
    afterMove: 'Nach deinem Zug',
    afterMoveHint: 'So viele Haltestellen müssten sie absuchen, je nach Ticket',
    afterRide: (theme, paying, count) => `${nameOfRide(theme, paying)}: ${stops(count)}`,
    pin: 'Nadel setzen',
    pinning: 'Wähl einen Ort',
    pinHint: 'Zeig deinem Team deinen besten Tipp. Tippe auf deine Nadel, um sie wieder herauszuziehen.',
    key: 'Legende',
    roadsOn: 'Zeig auf eine Haltestelle, um zu sehen, wohin es von dort weitergeht',
    roadsOnTouch: 'Halte eine Haltestelle gedrückt, um zu sehen, wohin es von dort weitergeht',
    googleFailed: 'Google Maps lädt nicht, darum siehst du hier die Nachtkarte',
    lookAround: 'Umsehen',
    lookAroundHint: 'Rechtsklick auf eine Haltestelle, um dich dort umzusehen',
    streetViewHint: 'Rechtsklick auf eine Haltestelle öffnet Street View',
    streetView: 'Straßenansicht',
    close: 'Schließen',
    tours: {
      stops: 'Stopps',
      stopsHint: (count) => `Alle ${count} Haltestellen besuchen, Foto für Foto`,
      pubs: 'Pubs',
      pubsHint: '815 Londoner Pubs besuchen. Rein dienstlich.',
      place: (name, number, of) => `${name} (${number}/${of})`,
      previous: 'Zurück',
      next: 'Weiter',
    },
    coin: (detective) => (detective === null ? 'X' : `D${detective}`),
  },
  street: {
    preparing: (theme) =>
      theme === 'toronto' ? 'Die nächste Straße kommt in zwei Minuten …' : 'Der Nebel lichtet sich …',
    preparingLong: 'Beim ersten Besuch dauert es einen Moment. Danach sind die Straßen sofort da.',
    here: 'Du bist hier',
    tickets: 'Deine Tickets',
    lookHint: 'Klick auf die Straße, um dich umzusehen',
    thumb: { walk: 'Gehen', jump: 'Springen', crouch: 'Ducken', torch: 'Taschenlampe' },
  },
  intro: {
    kicker: 'Scotland Yard · Ego-Perspektive',
    title: 'Mitten in die Jagd',
    text: (theme) =>
      theme === 'toronto'
        ? 'Toronto wartet. Toronto ist das gewohnt.'
        : 'London wartet. Sieh dich um, bevor es dich bemerkt.',
    controls: 'Steuerung der Straßenansicht',
    mouse: [
      ['Maus', 'Umsehen'],
      ['↑ ← ↓ →', 'Gehen und drehen, mit Umschalt rennen. W A S D gehen auch'],
      ['E', 'In das einsteigen, was du gerade ansiehst. Ein Klick geht auch'],
      ['H', 'Alle Tasten zeigen'],
      ['Esc', 'Maus loslassen'],
    ],
    touch: [
      ['Wischen', 'Umsehen'],
      ['Stick', 'Gehen, und ganz am Rand rennen'],
      ['Tippen', 'Fahrzeug wählen'],
    ],
    enter: 'Ab auf die Straße',
    outside: 'Oder klick einfach daneben, dann geht’s los',
  },
  sighting: {
    label: 'Sichtung',
    band: 'Polizeifunk',
    bandForFugitive: 'Polizeifunk, abgehört',
    corner: (round) => `Runde ${round}`,
    kicker: (fugitive) => `${fugitive.name} gesichtet`,
    kickerForFugitive: 'Man hat dich gesehen',
    at: (stop, near) => `Haltestelle ${stop.node}, nahe ${placeForms(near).dem}`,
    arrived: (theme, by) => (by ? `Ankunft ${rideForms(theme, by).by}` : 'Ankunft mit verdecktem Ticket'),
    nearest: (hunter, away) => `${hunter.name} ist ${stops(Math.max(1, away))} entfernt`,
    next: (away) => `Nächste Sichtung in ${roundsDative(away)}`,
    suspect: 'Gesucht',
    live: 'Live',
    still: 'Standbild',
    camera: (number) => `Kamera ${number}`,
    searching: 'Suche läuft…',
    skip: 'Weiter',
    portrait: {
      classic: 'Vom Yard gesucht',
      'harry-potter': 'Vom Ministerium gesucht',
      barbie: 'Erwischt!',
      'hunger-games': 'Präsident von Panem',
      toronto: 'Bitte nicht füttern',
    },
  },
  toasts: {
    dismiss: 'Schließen',
    confirmed: 'Zentrale · Sichtung bestätigt',
    escaped: (fugitive) => `${fugitive.name} ist aus der Stadt entkommen`,
    captured: (fugitive) => `${fugitive.name} geschnappt!`,
    over: 'Spiel vorbei',
    connection: (theme) =>
      theme === 'toronto' ? 'Wir halten wegen einer Signalstörung…' : 'Die Leitung zum Yard knackt. Bleib dran…',
    notYourTurn: (who) => `Immer mit der Ruhe. ${who.name} ist dran.`,
  },
  refusals: {
    'no-ticket': 'Dafür hast du kein Ticket mehr',
    'detective-collision': 'Da steht schon ein Detektiv',
    'node-occupied': 'Da steht schon ein Detektiv',
    'invalid-connection': 'Von hier fährt nichts dorthin',
    'not-your-turn': 'Du bist noch nicht dran',
    'no-secret-tickets': 'Du hast kein Geheimticket mehr',
    'no-double-tickets': 'Du hast keinen Doppelzug mehr',
    'no-second-half': 'Von dort gäbe es keinen zweiten Zug. Heb dir den Doppelzug auf.',
    'river-not-allowed': 'Der Fluss ist für Detektive tabu',
    'secret-not-allowed': 'Detektive haben keine Geheimtickets. Offiziell.',
    'double-not-allowed': 'Detektive dürfen nicht zweimal hintereinander ziehen',
    'no-such-node': 'Diese Haltestelle steht auf keiner unserer Karten',
  },
  phone: {
    lost: 'Dein anderer Bildschirm ist verstummt. Du kannst hier weitermachen.',
    moveThere: 'Mach den Zug auf deinem Handy',
    connecting: 'Verbindung zum Computer wird aufgebaut…',
    pairAgain: 'Wähle am Computer „Trennen“, falls es da steht, und dann in den Einstellungen „Handy koppeln“.',
  },
  lobby: {
    title: 'Wer kommt mit?',
    about:
      'Schick den Link an deine Freunde. Freie Plätze spielt die KI, und wer später kommt, kriegt seinen Platz trotzdem.',
    you: 'Du',
    ready: 'Bereit',
    ai: 'KI',
    empty: 'Freier Platz',
    invite: 'Freunde einladen',
    copied: 'Link kopiert',
    start: 'Jetzt starten',
    starting: 'Es geht los…',
    aiPlays: (empty) => (empty === 1 ? 'KI spielt den freien Platz' : `KI spielt die ${empty} freien Plätze`),
  },
  join: {
    invited: 'Du bist eingeladen zum Spiel',
    pick: 'Such dir einen freien Platz. Sitzt da die KI, steht sie für dich auf.',
    full: 'Alle Plätze sind besetzt. Sobald jemand geht, wird hier einer frei.',
    aiPlays: 'Hier spielt die KI',
    takenBy: (player) => (player ? `Besetzt von ${player}` : 'Schon besetzt'),
    taken: (player) => (player ? `besetzt · ${player}` : 'besetzt'),
    name: 'Dein Name',
    enter: 'Mitspielen',
  },
  invite: {
    message: 'Hilf mir, Mister X zu fangen. Dein Platz ist schon angewärmt:',
    label: 'Jemanden einladen',
    hint: 'Jemanden in dieses Spiel einladen',
    copied: 'Einladungslink kopiert',
    failed: 'Der Link ließ sich nicht kopieren',
  },
  call: {
    label: 'Wer im Anruf ist',
    join: 'Mitreden',
    joining: 'Verbinde…',
    others: (count) => `${count} dabei`,
    you: 'Du',
    mute: 'Mikrofon ausschalten',
    unmute: 'Mikrofon einschalten',
    muted: 'Stumm',
    cameraOn: 'Kamera einschalten',
    cameraOff: 'Kamera ausschalten',
    show: 'Anruf zeigen',
    collapse: 'Anruf einklappen',
    leave: 'Auflegen',
    connecting: 'verbinde…',
    errors: {
      audioOnly: 'Keine Kamera, du bist nur mit Ton dabei',
      insecure: 'Kamera und Mikrofon brauchen HTTPS oder localhost',
      neither: 'Weder Kamera noch Mikrofon, aber zusehen und zuhören kannst du',
      camera: 'Kamera nicht verfügbar',
      microphone: 'Mikrofon nicht verfügbar',
    },
  },
  impersonation: {
    kicker: 'DU SPIELST ALS',
    back: 'Zurück auf deinen Platz',
  },
  serverWait: {
    title: 'Scotland Yard wird geweckt…',
    slow: 'Wenn nichts los ist, nickt der Nachtdienst ein. Das kann bis zu einer Minute dauern.',
    verySlow: 'Der Nachtdienst schläft heute besonders fest. Dein Spiel beginnt, sobald jemand abhebt.',
    cancel: 'Zurück zum Menü',
  },
  cabin: {
    licence: 'Zugelassen für vier Fahrgäste und ein Geheimnis',
    hired: 'BESETZT',
    offDuty: 'PAUSE',
    notInService: 'Betriebsfahrt',
    stopping: 'WAGEN HÄLT',
    brace: 'FESTHALTEN',
    doors: 'Hüte bitte von den Türen fernhalten',
    boat: 'STILLE POST',
    pinkBoat: 'PINKE PERLE',
    capitolBoat: 'RINGELBLUME',
    headline: 'WEITER FLÜCHTIG',
    story: 'Polizei ratlos. Hüte unter Verdacht.',
  },
  system: {
    soundOn: 'Ton einschalten (S)',
    soundOff: 'Ton ausschalten (S)',
    mute: 'Alles stummschalten',
    settings: 'Einstellungen',
    settingsHint: 'Einstellungen (O)',
  },
  crash: {
    title: 'Die Spur ist kalt',
    text: 'Da ist etwas kaputtgegangen, und du warst es nicht. Lade das Spiel neu, dann sollte die Jagd da weitergehen, wo sie aufgehört hat.',
    reload: 'Spiel neu laden',
    leave: 'Zurück zur Startseite',
  },
};

import { capital, uncapital } from '../grammar';
import type { Wording } from '../wording';
import { genitive } from './cases';
import { allOf, kilometres, rounds, roundsDative } from './numbers';
import { boardForms, cityOf, labelOf, nameOf, whereIs } from './places';
import { nameOfRide, rideForms } from './rides';

type Endgame = Wording['endgame'];

const figures = new Intl.NumberFormat('de-DE');
const onDay = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
const distance = (miles: number) => `${kilometres(miles)}\u00a0km`;
const points = (amount: number) => `${figures.format(amount)}\u00a0${amount === 1 ? 'Punkt' : 'Punkte'}`;

const ENDED = { cornered: 'Umzingelt', caught: 'Gefasst', escaped: 'Entwischt' };

const page: Endgame['page'] = {
  cornered: 'Umzingelt!',
  victory: 'Sieg',
  wins: (winner) => `${winner.name} gewinnt`,
  share: 'Titelseite teilen',
  challenge: 'Jemanden herausfordern',
  watch: 'Flucht ansehen',
  next: 'Neue Jagd gegen KI',
  play: 'Nochmal spielen',
  switchSides: 'Seite wechseln',
  raise: 'Einsatz erhöhen',
  highest: 'Höchste Stufe',
  rookie: 'Einsteiger',
  again: 'Neues Spiel',
  medals: 'Verdiente Medaillen',
  saved: 'Titelseite gespeichert',
  notPrinted: 'Papierstau in der Druckerei. Diesmal keine Titelseite.',
  challengeCopied: 'Herausforderung kopiert. Schick sie jemandem, der sie verdient.',
  challengeFailed: 'Die Herausforderung ließ sich nicht teilen',
};

const verdict: Endgame['verdict'] = {
  won: 'Gewonnen',
  lost: 'Verloren',
  title: ({ kind }) => `${ENDED[kind]}!`,
  story: ({ ending, fugitive, at, round, by }) => {
    if (ending.kind === 'escaped')
      return `Nach ${roundsDative(round)} ist ${fugitive.name} immer noch auf freiem Fuß. Letzter Halt: ${labelOf(at)}.`;
    if (ending.kind === 'cornered')
      return `Runde ${round}. ${fugitive.name} sitzt ${whereIs(at)} fest: ${allOf(ending.wall.map(({ name }) => name))} ${ending.wall.length === 1 ? 'versperrt' : 'versperren'} jeden Ausweg.`;
    const ride = by ? ` ${rideForms(fugitive.theme, by).by}` : '';
    return `Runde ${round}. ${ending.captor.name} kommt${ride} und schnappt sich ${fugitive.name} ${whereIs(at)}.`;
  },
  film: 'Ein kurzer Film der ganzen Jagd, geheime Züge inklusive.',
};

const film: Endgame['film'] = {
  label: 'Der Film zur Flucht',
  skip: 'Direkt zur Titelseite',
  suspect: 'Gesucht',
  opening: {
    kicker: (ending, fugitive) => `${verdict.title(ending, fugitive)} Und so ist es passiert.`,
    title: 'Die Flucht',
    route: (fugitive) => `Die wahre Route von ${fugitive.name}, nie zuvor gezeigt`,
  },
  finale: {
    facts: ({ rounds: lasted, miles, ending }) => {
      const end =
        ending.kind === 'cornered'
          ? `kein Ausweg mehr, dank ${allOf(ending.wall.map(({ name }) => name))}`
          : ending.kind === 'caught'
            ? `gefasst von ${ending.captor.name}`
            : 'nie gefasst';
      return `${rounds(lasted)} · ${distance(miles)} · ${end}`;
    },
  },
  recording: 'Rec',
  camera: (number, at) => `Kamera ${number} · ${nameOf(at)}`,
  round: (round) => `Runde ${round}`,
  ride: (theme, by, secretly) =>
    secretly
      ? `${nameOfRide(theme, 'secret')} · in Wahrheit ${rideForms(theme, by).by}`
      : capital(rideForms(theme, by).by),
  close: (gap) => (gap === 1 ? 'Nur 1 Haltestelle' : 'Nur 2 Haltestellen'),
  unaware: (hunter) => `${hunter.name} hat nichts gemerkt`,
};

const keepsake: Endgame['keepsake'] = {
  chart: { open: 'Sternkarte ansehen', title: 'Sternkarte' },
  album: { open: 'Stickeralbum öffnen', title: 'Stickeralbum' },
  score: { open: 'Wertung der Spielmacher ansehen', title: 'Wertung der Spielmacher' },
  save: 'Bild speichern',
  saved: 'Bild gespeichert',
  failed: 'Das Bild ließ sich nicht speichern',
  close: 'Schließen',
  stars: {
    kicker: 'EIN NEUES STERNBILD',
    drawnBy: (fugitive) => `Über ${cityOf(fugitive.theme)} gezeichnet von ${fugitive.name}`,
    star: (seen, ended) =>
      [...(seen.length ? [`Runde ${seen.join(', ')}`] : []), ...(ended ? [ENDED[ended]] : [])].join(' · '),
    facts: ({ rounds: lasted, miles, sightings, ending }, date) =>
      [
        rounds(lasted),
        distance(miles),
        `${sightings} ${sightings === 1 ? 'Sichtung' : 'Sichtungen'}`,
        ending.kind === 'escaped'
          ? 'nie gefasst'
          : ending.kind === 'caught'
            ? `gefasst von ${ending.captor.name}`
            : `umzingelt von ${ending.wall[0].name}`,
        onDay.format(date),
      ].join('  ·  '),
    label: (name, fugitive, facts) =>
      `${name}: das Sternbild, das ${fugitive.name} über ${cityOf(fugitive.theme)} gezeichnet hat. ${facts}.`,
  },
  stickers: {
    title: (fugitive) => `${genitive(fugitive.name)} große Flucht`,
    tally: (earned, of, lasted, date) => `${earned} von ${of} Stickern  ·  ${rounds(lasted)}  ·  ${onDay.format(date)}`,
    label: (fugitive, of, earned) =>
      `Stickeralbum von ${fugitive.name}, ${earned.length} von ${of}: ${earned.map(({ title, note }) => `${title}, ${note}`).join('; ')}.`,
  },
  scorecard: {
    kicker: 'DIE WERTUNG DER SPIELMACHER',
    title: 'Präsident von Panem, auf der Flucht',
    outOf: (top) => `von ${top}`,
    spot: (seen, ended) =>
      [...(seen.length ? [`Runde ${seen.join(', ')}`] : []), ...(ended ? [ENDED[ended]] : [])].join(' · '),
    judge: (name) => `${name}:`,
    facts: ({ rounds: lasted, miles, ending }, date) =>
      [
        rounds(lasted),
        distance(miles),
        ending.kind === 'escaped' ? 'nie gefasst' : ending.kind === 'caught' ? 'gefasst' : 'umzingelt',
        onDay.format(date),
      ].join('  ·  '),
    label: (fugitive, score, top, facts) =>
      `Die Spielmacher geben ${fugitive.name} ${score} von ${top} Punkten. ${facts}.`,
  },
};

export const endgame: Endgame = {
  page,
  verdict,
  film,
  keepsake,
  medal: {
    fresh: 'Neu',
    label: (name, how, fresh) => `${name}, ${fresh ? 'neue Medaille' : 'verdient'}. ${how}`,
    locked: 'Noch nicht verdient:',
    how: 'Dafür gab es sie',
    close: 'Medaille schließen',
  },
  career: {
    label: 'Deine Laufbahn',
    promotion: 'Beförderung',
    points,
    gained: (amount) => `+${points(amount)}`,
    top: 'Höher geht es nicht',
    toNext: (amount, title) => `Noch ${points(amount)} bis „${title}“`,
    warrantCard: 'Dienstausweis',
    promoted: 'Befördert',
    wanted: 'Gesucht',
    alias: (fugitive) => `${fugitive.name}, alias`,
    reward: 'Belohnung',
  },
  orders: {
    label: 'Versiegelte Befehle',
    done: 'Befehl erledigt',
    allDone: 'Alles erledigt',
    tally: (count, of) => `${count} von ${of} Befehlen erledigt`,
    earned: (seal) => `Dein neues Siegel: ${uncapital(seal)}. Es liegt in deiner Akte.`,
    share: 'Siegel herzeigen',
    copied: 'Kopiert. Füg es ein, wo du willst.',
  },
  wardrobe: {
    label: 'Neu in deinem Schrank',
    newOutfit: 'Neue Verkleidung',
    newVehicle: 'Neues Fahrzeug',
    wear: 'Anziehen',
    use: 'Nehmen',
    worn: 'Sitzt',
    outfitOn: 'Und jetzt sieh dir die Flucht noch mal an.',
    vehicleOn: 'Fährt für dich, sobald du wieder Mister X bist.',
  },
  reviewMap: {
    motto: 'nach der Jagd',
    piece: (who, at) => `${who.name}, ${labelOf(at)}`,
    setOut: (who, from) => `${who.name}, losgezogen ${boardForms(from).in}`,
  },
};

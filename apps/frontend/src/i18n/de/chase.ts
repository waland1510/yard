import { KINGS_CROSS } from '../../core/landmark-nodes';
import type { ThemeName } from '../../core/theme-registry';
import type { Wording } from '../wording';
import { rounds, stopsInWords } from './numbers';
import { boardForms, placeForms, whereIs, whereOnTheBoard } from './places';
import { took } from './rides';
import { themes } from './themes';

type Chase = Wording['chase'];

const orders = [
  'Zugreifen!',
  'Ausgänge im Blick behalten.',
  'Menschenmenge beobachten.',
  'Kreis schließen.',
  'Dranbleiben.',
];

const hails: Record<ThemeName, readonly string[]> = {
  classic: [
    'An alle Einheiten, an alle Einheiten.',
    'Zentrale an alle Wagen.',
    'Sichtkontakt.',
    'Funkkanal frei halten.',
    'Augen auf, London.',
  ],
  'harry-potter': [
    'An alle Auroren, an alle Auroren.',
    'Nachricht vom Ministerium.',
    'Zauberstäbe bereit.',
    'Auroren, Funkstille aufheben.',
    'Die Spur ist wieder da.',
  ],
  barbie: [
    'An das ganze Team: alle mal herhören!',
    'Team, ihr seid dran!',
    'Alarmstufe Rosa!',
    'Sonnenbrillen runter!',
    'Kameras bereit?',
  ],
  'hunger-games': [
    'An alle Distrikte, an alle Distrikte.',
    'Wir unterbrechen die Parade.',
    'Panem, schaut genau hin.',
    'Zurück zur Liveübertragung.',
    'Meldung aus dem Kapitol.',
  ],
  toronto: [
    'Achtung, an alle Fahrgäste.',
    'Hier ist die Leitstelle.',
    'Aktuelle Verkehrsmeldung.',
    'An alle Stationsteams.',
    'Toronto, Vorsicht an der Kante.',
  ],
};

const feed: Chase['feed'] = {
  moved: (who, by, to) => `${who.name} ${took(who.theme, by)} ${boardForms(to).zu}`,
  spottedAtKingsCross: (who, round) =>
    `${who.name} ${whereIs({ node: KINGS_CROSS, theme: who.theme })} gesichtet · Runde ${round}`,
  surfaced: (who, at, round) => `${who.name} ist ${whereOnTheBoard(at)} aufgetaucht (Runde ${round})`,
  used: (who, by, double) => `${who.name} ${took(who.theme, by)}${double ? ` und ${took(who.theme, 'double')}` : ''}`,
  joined: (character, player) => (player ? `${player} ist als ${character.name} dabei` : `${character.name} ist dabei`),
  covered: (character, player) => `${player} ist kurz weg, die KI übernimmt ${character.name}`,
  renamed: (who, name) => `${who.name} hört jetzt auf den Namen ${name}`,
  pinned: (who, fugitive, at) => `${who.name} tippt: ${fugitive.name} ist ${whereOnTheBoard(at)}`,
};

const callingCard: Chase['callingCard'] = {
  kicker: (finder, suspect, reader) =>
    reader === 'fugitive'
      ? `${finder.name} hat deine Grußkarte gefunden`
      : reader === 'finder'
        ? `${suspect.name} hat dir eine Grußkarte dagelassen`
        : `${finder.name} hat eine Grußkarte gefunden`,
  clue: (suspect, round, reader) => {
    if (reader === 'fugitive')
      return round === 0
        ? 'Jetzt wissen sie, dass du hier losgezogen bist.'
        : `Jetzt wissen sie, dass du in Runde ${round} hier warst.`;
    return round === 0 ? `Hier ist ${suspect.name} losgezogen.` : `Hier war ${suspect.name} in Runde ${round}.`;
  },
};

const sightings: Chase['sightings'] = ({ name }, at, near) => {
  const location = `${whereIs(at)}${near ? `, nahe ${placeForms(near).dem}` : ''}`;
  return [
    `${name} gesichtet, ${location}.`,
    `Wir sehen ${name} ${location}.`,
    `Da ist ${name}, ${location}.`,
    `${name} ist wieder im Bild, ${location}.`,
    `Bestätigt. ${name} ist ${location}.`,
  ];
};

const distances: Chase['distances'] = (stopsAway) => {
  const gap = stopsAway === 1 ? 'eine Haltestelle' : stopsInWords(stopsAway);
  return [
    `Die nächste Einheit ist ${gap} entfernt.`,
    `Unser nächstes Team ist ${gap} weg.`,
    `Nur ${gap} bis zur nächsten Streife.`,
    `Nächste Einheit, ihr seid ${gap} entfernt.`,
    `Wir haben eine Streife ${gap} entfernt.`,
  ];
};

const closeCall: Chase['closeCall'] = {
  narrow: (hunter) => ({
    kicker: 'Das war knapp',
    headline: `${hunter.name} war eine Haltestelle entfernt`,
    line: 'Du bist gerade noch rechtzeitig weg.',
  }),
  behind: (hunter, at) => ({
    kicker: 'Dicht hinter dir',
    headline: `${hunter.name} ist ${whereIs(at)}`,
    line: 'Da warst du vor einem Zug noch.',
  }),
};

const net: Chase['net'] = {
  cornered: (suspect, at, reader) => ({
    title: 'Kein Versteck mehr übrig',
    detail:
      reader === 'fugitive'
        ? `Sie wissen, dass du ${whereOnTheBoard(at)} bist`
        : `${suspect.name} muss ${whereOnTheBoard(at)} sein`,
  }),
  tight: (from, to) => ({
    title: `Nur noch ${to} Verstecke übrig`,
    detail: `Das Netz zieht sich zu: von ${from} auf ${to}`,
  }),
  closing: (from, to) => `Das Netz zieht sich zu: von ${from} auf ${to}`,
};

const lasted = (name: string, at: number, free: boolean) =>
  free ? `${name} weiter auf freiem Fuß` : `${name} in Runde ${at} gefasst`;

const duel: Chase['duel'] = {
  dare: (lastedFor, theme, free) =>
    free
      ? `Ich bin als ${themes[theme].culprit} spurlos entkommen. Schaffst du das auch?`
      : `Ich habe als ${themes[theme].culprit} ${rounds(lastedFor)} durchgehalten. Schaffst du mehr?`,
  won: (rival, by) => `Du hast ${rounds(by)} länger durchgehalten als ${rival}`,
  lost: (rival, by) => `${rival} hat ${rounds(by)} länger durchgehalten als du`,
  bothFree: (rival) => `${rival} und du, ihr seid beide entkommen`,
  level: (rival) => `Unentschieden gegen ${rival}`,
  headline: (rival, player) => {
    const other = rival.name === player.name ? `${rival.name} Nr.\u00a02` : rival.name;
    return `${lasted(other, rival.rounds, rival.free)}. ${lasted(player.name, player.rounds, player.free)}.`;
  },
};

export const chase: Chase = { feed, callingCard, hails, orders, sightings, distances, closeCall, net, duel };

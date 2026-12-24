import type { NetSummary, ReviewFacts, RoundFacts } from '../../core/case-review-copy';
import type { ThemeName } from '../../core/theme-registry';
import type { Stop, Words } from '../facts';
import type { Wording } from '../wording';
import { career } from './career';
import { slots } from './cases';
import {
  allOf,
  burningLamps,
  lamps,
  lampsDative,
  rounds,
  roundsDative,
  stops,
  stopsDativeInWords,
  stopsInWords,
  times,
} from './numbers';
import { pronouns } from './people';
import { boardForms, labelOf, whereOnTheBoard } from './places';
import { choiceOfRides, nameOfRide, rideForms, took } from './rides';
import { themes } from './themes';

/**
 * {lamps}, {was}, {gap} and {rounds} may be "eine Laterne" or "14 Laternen", so no verb may agree
 * with them. After "aus", "bei", "mit", "nach" and "von" they need `.dem`. {detective} may be
 * several people, but only in "cornered", where {hatte} and {stand} agree with them. {count} is
 * never one.
 */
const moments: Wording['review']['moments'] = {
  'closest-call': {
    title: 'Um Haaresbreite',
    lines: [
      'Ende von Runde {round}: {fugitive} war {where}, {detective} nur {gap} entfernt. Näher war am Rundenende niemand dran, jedenfalls nicht ohne Handschellen.',
      'Am Ende von Runde {round} hatte das Team {lamps} brennen. {fugitive} war {where}, {detective} {gap} entfernt. Dichter dran geht nur mit Festnahme.',
      '{detective} stand am Ende von Runde {round} {gap} von {fugitive} entfernt und hatte {lamps} zur Auswahl. Die richtige brannte {where}.',
      'Knapper wurde es auf der ganzen Karte nicht. {detective} kam in Runde {round} bis auf {gap} an {stop.den} heran, bei {lit.dem}.',
    ],
  },
  'closest-passing': {
    title: 'Um Haaresbreite',
    lines: [
      'Halbzeit beim {ticket} in Runde {round}: {fugitive} war {where}, {detective} nur {gap} entfernt. Der zweite Zug kam, bevor jemand zugreifen konnte.',
      'Dieses war der erste Streich: {fugitive} {where}, in Runde {round} nur {gap} von {detective} entfernt. Doch der zweite folgte sogleich, {ticket} sei Dank.',
      'Mitten im {ticket} verschnaufte {fugitive} in Runde {round} {where}, {gap} von {detective} entfernt. Knapper ging ohne Festnahme keine Runde aus.',
    ],
  },
  'net-held': {
    title: 'Das Netz hielt',
    lines: [
      'In Runde {round} hatte das Team die Suche auf {lamps} eingegrenzt. {fugitive} war {where} und kam danach nicht mehr davon.',
      'Ab Runde {round} blieb die Suche klein: {lamps} an, {fugitive} {where}. Der Rest war Beinarbeit.',
      'Runde {round}: {lamps} an, {fugitive} {where}. Das Team hielt das Netz eng, bis es zu war.',
    ],
  },
  'net-best': {
    title: 'Durch die Maschen',
    lines: [
      'Von den Sichtungen abgesehen war das Netz nie enger als in Runde {round}: {lamps} an, {fugitive} {where}. Nur vorbeigekommen ist keiner.',
      'Runde {round} war die beste des Teams ohne Sichtung: {lamps} an, {fugitive} {where}. Der Moment verging, und {fugitive} ging mit.',
      'Keine Runde ohne Sichtung endete enger als Runde {round}: {lamps} an, und {fugitive} tatsächlich {where}. Näher kam das Licht nicht.',
    ],
  },
  'net-slipped': {
    title: 'Durch die Maschen',
    lines: [
      'In Runde {round} hatte das Team es auf {lamps} eingegrenzt. {fugitive} war {where}, genau wie auf der Karte, und war weg, ehe jemand klingelte.',
      'Runde {round} endete mit {lamps.dem}, und {fugitive} war {where}. Vorbeigeschaut hat niemand.',
      'Das Team beendete Runde {round} mit {lamps.dem}. {fugitive} war {where} und einen Zug später woanders.',
    ],
  },
  'blown-secret': {
    title: 'Festbeleuchtung',
    lines: [
      'Vor Runde {round} hatte das Team noch {was} brennen. {Ticket.ein} später waren es {count}.',
      '{fugitive} zeigte in Runde {round} {ticket.den} und sonst nichts. Aus {was.dem} wurden {count}.',
      'Runde {round}: kein Wort darüber, womit {fugitive} unterwegs war. Also musste alles in Reichweite beleuchtet werden. Aus {was.dem} wurden {count}.',
      'Mit {ticket.einem} machte {fugitive} aus {was.dem} {count}. Die richtige brannte {where}, jetzt eine unter vielen.',
    ],
  },
  'blown-double': {
    title: 'Doppelt hält besser',
    lines: [
      '{fugitive} spielte {ticket.den} aus und zog in {span.dem} zweimal, bevor das Team einmal dran war. Aus {was.dem} wurden {count}.',
      'Zwei Züge, eine Antwort. Vor {span.dem} hatte das Team {was} brennen, danach {count}.',
      '{Ticket.der} ging über {span}. Als das Team wieder dran war, war {fugitive} {where}, und aus {was.dem} waren {count} geworden.',
    ],
  },
  'blown-river': {
    title: 'Auf und davon',
    lines: [
      'Mit {ticket.dem} kommt kein Detektiv hinterher. {fugitive} verschwand so in Runde {round}, und aus {was.dem} wurden {count}.',
      '{Ticket.der} gehört {fugitive} allein. In Runde {round} ging es damit {stop.zu}, und aus {was.dem} wurden {count}.',
      'Runde {round}: eine Reise, die niemand sah, auf einem Weg, den sonst niemand nehmen kann. {fugitive} kam {where} an, und das Team zündete {lamps} an und hoffte.',
    ],
  },
  'blown-ride': {
    title: 'Ein Zug, {count} Laternen',
    lines: [
      'Vor Runde {round} hatte das Team noch {was} brennen. Ein {ticket.card} später waren es {count}.',
      'Ganz ohne Trick: {fugitive} reiste in Runde {round} {ticket.by}, vor aller Augen. Trotzdem wurden aus {was.dem} {count}.',
      'Runde {round}: ein {ticket.card} und viel zu viele Möglichkeiten. Aus {was.dem} wurden {count}, und {fugitive} war {where}.',
    ],
  },
  'missed-few': {
    title: 'Zum Greifen nah',
    lines: [
      'Runde {round}, {detective} am Zug: {lamps} an, {fugitive} {where}, nur ein {ticket.card} entfernt. {detective} ging {elsewhere.zu}.',
      'Ein {ticket.card} hätte {detective} in Runde {round} {stop.zu} gebracht. Bei {lit.dem} wäre das einen Blick wert gewesen. Den Blick bekam {elsewhere.der}.',
      'Als {detective} in Runde {round} am Zug war, hatte das Team {lamps} brennen, {fugitive} war {where}, und das {ticket.card} dorthin war griffbereit. Dann ging es {elsewhere.zu}.',
      'Die Festnahme lag in Runde {round} ein {ticket.card} von {detective} entfernt, und bei {lit.dem} war der Weg fast ausgeschildert. Besuch bekam dann {elsewhere.der}.',
    ],
  },
  'missed-many': {
    title: 'Vor lauter Laternen',
    lines: [
      '{detective} war in Runde {round} ein {ticket.card} von {fugitive} entfernt und ging {elsewhere.zu}. Bei {lit.dem} kann man da niemandem einen Vorwurf machen.',
      'Die Festnahme war in Runde {round} nur ein {ticket.card} von {detective} entfernt. Bei {lit.dem} stand das leider nirgends dran.',
      'Runde {round}, {detective} am Zug: {fugitive} {where}, ein {ticket.card} entfernt, dazu {lamps} an. {detective} versuchte es {elsewhere.in}.',
    ],
  },
  'no-ticket': {
    title: 'Das falsche Ticket',
    lines: [
      '{detective} stand in Runde {round} eine Haltestelle von {fugitive} entfernt. Hinüber ging es nur {ticket.by}, und dafür war kein Ticket mehr da.',
      'Runde {round}: {fugitive} {where}, {detective} eine Haltestelle daneben, und kein {ticket.card} mehr in der Tasche.',
      'Ein {ticket.card} hätte die Sache in Runde {round} beendet. {fugitive} war {where}, das Team hatte {lamps} brennen, und {detective} hatte keins mehr.',
    ],
  },
  'widest-search': {
    title: 'Stochern im Nebel',
    lines: [
      'In Runde {round} hatte das Team {lamps} brennen, bevor es an der Reihe war. {fugitive} war {where}.',
      'Runde {round}, noch vor der Antwort des Teams: {lamps} an, und die richtige brannte {where}.',
      'Als {fugitive} in Runde {round} gezogen hatte, gab es für das Team {lamps} zur Auswahl. Die richtige brannte {where}.',
    ],
  },
  caught: {
    title: 'Die Festnahme',
    lines: [
      '{detective} kam in Runde {round} {where} an. {fugitive} war schon da.',
      'Schluss war {where}, in Runde {round}. {detective} hatte {lamps} zur Auswahl und nahm die richtige.',
      'Runde {round}, {stop}. {detective} griff zu, und die Akte wurde geschlossen.',
      '{fugitive} war {where}, als {detective} in Runde {round} dort ankam. Damit war die Jagd vorbei.',
    ],
  },
  cornered: {
    title: 'In der Falle',
    lines: [
      'Festnehmen musste niemand mehr. In Runde {round} {stand} {detective} auf jedem Weg, der {stop.von} wegführt, und {fugitive} saß fest.',
      '{fugitive} kam in Runde {round} {where} an, und am Ende der Runde war jeder Ausweg besetzt. Den letzten {hatte} {detective} dichtgemacht.',
      'Runde {round}: {fugitive} {where}, mit Ticket in der Hand und ohne ein Ziel dafür. Das {hatte} {detective} so eingerichtet.',
    ],
  },
  escaped: {
    title: 'Über alle Berge',
    lines: [
      '{fugitive} hielt alle {rounds} durch. Die letzte Sichtung war {where}. Am nächsten kam {detective}, mit {gap.dem} Abstand.',
      'Nach {rounds.dem} war {fugitive} immer noch auf freiem Fuß, und zwar {where}. Am nächsten dran: {detective}, {gap} entfernt.',
      'Der letzte Zug endete {where}, vor aller Augen. {detective} war am nächsten dran, {gap} entfernt, aber da waren die Runden alle.',
    ],
  },
  stranded: {
    title: 'Das Team sitzt fest',
    lines: [
      'In Runde {round} konnte kein Detektiv mehr ziehen. {fugitive} war {where} und musste es auch nicht.',
      'In Runde {round} war Schluss, weil das Team nicht mehr konnte. {fugitive}, {where}, konnte noch.',
      'Runde {round}: Alle Detektive saßen fest. {fugitive} gewann {where}, ohne einen weiteren Schritt zu tun.',
    ],
  },
};

const credits: Wording['review']['credits'] = {
  arrest: {
    title: 'Zugriff',
    lines: [
      'Festnahme in Runde {round}, {where}.',
      'Klingelte in Runde {round} {where}, und {fugitive} war zu Hause.',
      'War in Runde {round} {where}, als es drauf ankam. {fugitive} auch.',
    ],
  },
  door: {
    title: 'Tür zugehalten',
    lines: [
      'Stand in Runde {round} auf einem Weg, der {stop.von} wegführt. Das genügte.',
      'Machte {where} einen Ausweg dicht und überließ {fugitive} das Nachdenken.',
      'Nahm niemanden fest und musste auch nicht. Stand in Runde {round} einfach im Weg.',
      'Hielt in Runde {round} einen der Auswege {where} besetzt, und damit hatte es sich.',
      'War einer der Gründe, warum {fugitive} {stop.von} nicht mehr wegkam.',
    ],
  },
  'lamps-out': {
    title: 'Die meisten Lichter aus',
    lines: [
      'Hat {lamps} ausgeschlossen, mehr als sonst jemand im Team.',
      'Strich {lamps} von der Karte. Niemand strich mehr.',
      'Machte {lamps} aus. Irgendwer muss ja dort sein, wo {fugitive} nicht ist.',
    ],
  },
  'lamps-dark': {
    title: 'Licht aus',
    lines: [
      'Schloss {lamps} auf die mühsame Art aus: durch Hingehen.',
      'Strich {lamps} persönlich von der Karte.',
      'Löschte {lamps}. {fugitive} war anderswo.',
      'Sah nach und knipste {lamps} aus.',
      'Überprüfte {lamps}. Auch nichts.',
    ],
  },
  lead: {
    title: 'Immer vorneweg',
    lines: [
      'War am Ende von {rounds.dem} am nächsten dran.',
      'War am Ende von {rounds.dem} näher an {fugitive} als der Rest des Teams.',
      'War {rounds} lang am dichtesten dran. {fugitive} drehte sich ständig um.',
      'Lag am Ende von {rounds.dem} vorn.',
      'Machte {fugitive} am Ende von {rounds.dem} die größten Sorgen.',
    ],
  },
  nearest: {
    title: 'Am nächsten dran',
    lines: [
      'Kam näher heran als alle anderen: {gap} entfernt, in Runde {round}.',
      'War am Ende von Runde {round} nur {gap} von {fugitive} entfernt. Näher kam niemand.',
      'Kam in Runde {round} bis auf {gap} heran, Bestwert im Team.',
    ],
  },
  heels: {
    title: 'Dicht auf den Fersen',
    lines: [
      'War am Ende von {rounds.dem} eine Haltestelle von {fugitive} entfernt.',
      'Beendete {rounds} eine Haltestelle hinter {fugitive}. Die letzte ist immer die längste.',
      'Wohnte {rounds} lang praktisch nebenan. Das nennt man Ausdauer.',
      'Stand am Ende von {rounds.dem} gleich neben {fugitive}. Die Tür blieb zu.',
      'Am Ende von {rounds.dem} fehlte genau eine Haltestelle. Knapp vorbei ist auch ein Indiz.',
    ],
  },
  'best-approach': {
    title: 'Bester Anlauf',
    lines: [
      'Am nächsten dran in Runde {round}, {gap} entfernt.',
      'Kam in Runde {round} bis auf {gap} heran, und dabei blieb es.',
      'Persönliche Bestweite in Runde {round}: {gap} entfernt.',
      'War in Runde {round} noch {gap} entfernt. Das war der Höhepunkt.',
      'Näher als {gap} wurde es nicht. Das war in Runde {round}.',
    ],
  },
  'far-side': {
    title: 'Am anderen Ende',
    lines: [
      'Nie näher als {gap}. Irgendwer muss ja auf den Rest von London aufpassen.',
      'Hielt die ganze Nacht mindestens {gap} Abstand zu {fugitive}. Der Stadtrand war nie sicherer.',
      'Bester Anlauf: {gap}. Die falschen Straßen wurden dafür sehr gründlich durchsucht.',
      'Kam bis auf {gap} an {fugitive} heran und nicht näher. Die Aussicht von dort war ausgezeichnet.',
      'War nie weniger als {gap} vom Geschehen entfernt. Jedes Team braucht eine Absperrung.',
    ],
  },
  'next-door': {
    title: 'Direkt vor der Nase',
    lines: [
      'War am Ende von {rounds.dem} eine Haltestelle von einem Detektiv entfernt und wurde nicht gestört.',
      'Verbrachte {rounds} gleich neben einem Detektiv. Geklingelt hat niemand.',
      'Saß am Ende von {rounds.dem} eine Haltestelle von einem Detektiv entfernt. Der Detektiv hatte andere Pläne.',
    ],
  },
  pinned: {
    title: 'Ein Licht, kein Zugriff',
    lines: [
      'War {times} auf eine einzige Laterne eingegrenzt und weg, ehe jemand da war.',
      'Schlüpfte {times} durch ein Netz mit nur einer Laterne.',
      'Stand {times} unter der einzigen brennenden Laterne. Es kam keiner.',
    ],
  },
  'out-of-reach': {
    title: 'Außer Reichweite',
    lines: [
      'Näher als {gap} kam kein Detektiv.',
      'Hielt sich das ganze Team die ganze Nacht mindestens {gap} vom Leib.',
      'Weiter als bis auf {gap} kam niemand heran. Die Farbe des Mantels bleibt ungeklärt.',
    ],
  },
  'widest-net': {
    title: 'Lichtermeer',
    lines: [
      'Ließ das Team {lamps} auf einmal anzünden, und zwar in Runde {round}.',
      'In Runde {round} hatte das Team {lamps} brennen. Eine davon war richtig.',
      'Dehnte die Suche in Runde {round} auf {lamps} aus.',
    ],
  },
  'on-the-run': {
    title: 'Auf der Flucht',
    lines: [
      'War {rounds} lang auf freiem Fuß.',
      'Hielt {rounds} durch, und das ganze Team suchte.',
      'Blieb {rounds} lang draußen. Manche Nächte sind kürzer als andere.',
    ],
  },
};

const labels: Wording['review']['labels'] = {
  name: 'Die Rekonstruktion',
  open: 'Jagd rekonstruieren',
  back: 'Zurück zur Titelseite',
  page: 'Titelseite',
  map: 'Karte der Jagd',
  reach: 'Wie nah das Team war',
  recentre: 'Karte zentrieren',
  moments: 'Wendepunkte',
  credits: 'Fürs Protokoll',
  round: 'Runde',
  lineUp: 'Die Aufstellung',
  previous: 'Vorige Runde',
  next: 'Nächste Runde',
  play: 'Abspielen',
  pause: 'Pause',
  ticket: 'Ticket',
  sighting: 'Sichtung',
  moment: 'Wendepunkt',
  arrest: 'Festnahme',
};

const chart: Wording['review']['chart'] = {
  title: 'Das Netz',
  lamps: 'Laternen an',
  gap: 'Kürzester Abstand',
};

const counted = (word: string, amount: number | undefined, plain: (n: number) => string, dem: (n: number) => string) =>
  amount === undefined ? {} : { [word]: plain(amount), [`${word}.dem`]: dem(amount) };

function words(facts: ReviewFacts): Words {
  const { theme, round, detectives, tickets, stop, elsewhere } = facts;
  const several = (detectives?.length ?? 0) > 1;
  return {
    ...pronouns(theme),
    fugitive: themes[theme].culprit,
    detective: detectives && allOf(detectives.map(({ name }) => name)),
    hatte: several ? 'hatten' : 'hatte',
    stand: several ? 'standen' : 'stand',
    stop: stop && labelOf(stop),
    ...slots('stop', stop && boardForms(stop)),
    where: stop && whereOnTheBoard(stop),
    ...slots('elsewhere', elsewhere && boardForms(elsewhere)),
    round: round === undefined ? undefined : String(round),
    span: round === undefined ? undefined : `die Runden ${round - 1} und ${round}`,
    'span.dem': round === undefined ? undefined : `den Runden ${round - 1} und ${round}`,
    times: facts.times === undefined ? undefined : times(facts.times),
    count: facts.lamps === undefined ? undefined : String(facts.lamps),
    'lit.dem': facts.lamps === undefined ? undefined : burningLamps(facts.lamps),
    ...counted('rounds', facts.rounds, rounds, roundsDative),
    ...counted('lamps', facts.lamps, lamps, lampsDative),
    ...counted('was', facts.was, lamps, lampsDative),
    ...counted('gap', facts.gap, stopsInWords, stopsDativeInWords),
    ticket: tickets?.length === 1 ? nameOfRide(theme, tickets[0]) : undefined,
    ...slots('ticket', tickets && choiceOfRides(theme, tickets)),
  };
}

const header = (theme: ThemeName, free: boolean) => {
  const fugitive = themes[theme].culprit;
  return {
    kicker: `${career.issuers[theme]} · ${free ? 'Weiter auf freiem Fuß' : 'Akte geschlossen'}`,
    standfirst: `Wo ${fugitive} wirklich war und was das Team glaubte.`,
    truth: `Wo ${fugitive} wirklich war`,
    belief: `Laternen: wo ${fugitive} hätte sein können`,
  };
};

const lineUp = (stop: Stop, amount: number) =>
  `Noch hatte sich niemand bewegt. ${themes[stop.theme].culprit} war ${whereOnTheBoard(stop)}, und das Team hatte ${lamps(amount)} brennen.`;

function round({ theme, round: number, of, sighting, by, hidden, stop, double, lit: burning, end }: RoundFacts) {
  const fugitive = themes[theme].culprit;
  const ride = `${took(theme, by)} ${boardForms(stop).zu}`;
  const twice = nameOfRide(theme, 'double');
  return {
    name: `Runde ${number} von ${of}${sighting ? ', eine Sichtung' : ''}`,
    text: [
      hidden ? `${fugitive} zeigte ${rideForms(theme, 'secret').den} und ${ride}.` : `${fugitive} ${ride}.`,
      double === 'first' ? `Dank ${twice} war das erst der erste von zwei Zügen.` : '',
      double === 'second' ? `Dank ${twice} war das schon der zweite Zug.` : '',
      sighting ? 'Alle haben es gesehen.' : '',
      burning === null ? '' : `Am Ende der Runde hatte das Team ${lamps(burning)} brennen.`,
      end?.gap === 'arrest' ? `${end.hunter.name} griff zu.` : '',
      end && end.gap !== 'arrest' ? `Am nächsten dran: ${end.hunter.name}, ${stopsInWords(end.gap)} entfernt.` : '',
    ]
      .filter(Boolean)
      .join(' '),
  };
}

const hook = (at: number, title: string) => `Runde ${at}: ${title}`;

const inRounds = (what: string, at: readonly number[]) => {
  if (at.length === 0) return '';
  if (at.length === 1) return ` ${what} in Runde ${at[0]}.`;
  return ` ${what}${what.endsWith('t') ? 'e' : 'en'} in den Runden ${allOf(at.map(String))}.`;
};

const timeline = (of: number, sightings: readonly number[], turningPoints: readonly number[]) =>
  `Eine Jagd über ${rounds(of)}.${inRounds('Sichtung', sightings)}${inRounds('Wendepunkt', turningPoints)}`;

function net({ sightingsAside, widest, tightest, nearest }: NetSummary): string {
  const range =
    widest.round === tightest.round
      ? `${lamps(widest.lamps)} in Runde ${widest.round}`
      : `am meisten in Runde ${widest.round}, mit ${lampsDative(widest.lamps)}, am wenigsten in Runde ${tightest.round}, mit ${lampsDative(tightest.lamps)}`;
  const reach = nearest
    ? ` Am nächsten dran ohne Festnahme: ${stopsInWords(nearest.gap)}, am Ende von Runde ${nearest.round}.`
    : '';
  return `Brennende Laternen am Ende jeder Runde${sightingsAside ? ', Sichtungen nicht mitgezählt' : ''}: ${range}.${reach}`;
}

export const review: Wording['review'] = {
  moments,
  credits,
  labels,
  chart,
  words,
  header,
  lineUp,
  round,
  hook,
  timeline,
  net,
  stops,
};

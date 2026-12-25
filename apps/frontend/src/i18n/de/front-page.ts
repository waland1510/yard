import type { ThemeName } from '../../core/theme-registry';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { allOf, kilometres, roundsDative, stopsInWords } from './numbers';
import { placeForms, whereIs } from './places';
import { manyTickets } from './rides';

type FrontPage = Wording['frontPage'];

const MASTHEADS: Record<ThemeName, { masthead: string; strapline: string }> = {
  classic: { masthead: 'Londoner Abendlaterne', strapline: 'Nachtausgabe · Ein Penny' },
  'harry-potter': { masthead: 'Der Mitternachtskauz', strapline: 'Per Eule zugestellt · Zwei Knuts' },
  barbie: { masthead: 'Die Traumpost', strapline: 'Glitzerausgabe · Gratis zu jedem Lächeln' },
  'hunger-games': { masthead: 'Der Kapitol-Kurier', strapline: 'Pflichtlektüre · Ein Tesserastein' },
  toronto: { masthead: 'Verspätungs-Anzeiger', strapline: 'News von gestern, in Kürze · Zwei Dollar' },
};

const YARD = {
  force: 'Scotland Yard',
  humiliated: 'Blamage für Scotland Yard',
  town: 'die Hauptstadt',
  appeal: 'Die Polizei bittet um Hinweise auf Personen im langen Mantel, die auffällig zufrieden wirken.',
};
const RACCOON_CONTROL: typeof YARD = {
  force: 'das Waschbärenamt',
  humiliated: 'Blamage für die Stadt',
  town: 'die Stadt',
  appeal: 'Alle Haushalte werden gebeten, ihre Biotonne abzuschließen und nachzusehen, wer den Schlüssel hat.',
};

const write: FrontPage['write'] = (story) => {
  const { fugitive, alias, ending, closeCall, duel } = story;
  const who = fugitive.name;
  const { force, humiliated, town, appeal } = fugitive.theme === 'toronto' ? RACCOON_CONTROL : YARD;
  const byline = alias ? `${who}, im Freundeskreis als ${alias.name} bekannt,` : who;
  const where = whereIs(story.stop);
  const whereabouts = story.near ? `${where}, nahe ${placeForms(story.near).dem},` : where;
  const distance = kilometres(story.miles);
  const closest = closeCall
    ? `Am knappsten wurde es in Runde ${closeCall.round} ${whereIs(closeCall.stop)}: ${closeCall.hunter.name} war nur noch ${stopsInWords(closeCall.gap)} entfernt.`
    : 'Kein Detektiv kam nah genug heran, um auch nur die Farbe des Mantels zu Protokoll zu geben.';
  const page = {
    ...MASTHEADS[fugitive.theme],
    facts: [
      { label: 'Runden auf der Flucht', value: String(story.rounds) },
      { label: 'Kilometer', value: distance },
      { label: 'Knappster Moment', value: closeCall ? capital(stopsInWords(closeCall.gap)) : 'Keiner' },
      { label: manyTickets(fugitive.theme, 'secret'), value: String(story.secretTickets) },
    ],
  };

  if (ending.kind === 'cornered') {
    const [last] = ending.wall;
    const alone = ending.wall.length === 1;
    return {
      ...page,
      headline: `Endstation! ${who} sitzt fest`,
      standfirst:
        duel ??
        `${allOf(ending.wall.map(({ name }) => name))} ${alone ? 'versperrt' : 'versperren'} ${where} jeden Ausweg`,
      photoCaption: `Ende Gelände, ${where}.`,
      article: [
        `${byline} wurde vergangene Nacht ${where} eingekesselt. Damit endete eine Jagd über ${distance} Kilometer quer durch ${town}.`,
        alone
          ? `${last.name} stand im einzigen Ausweg und rührte sich nicht. „Ich habe einfach gewartet“, hieß es auf Nachfrage.`
          : `${last.name} machte den letzten Ausweg dicht. „Wir mussten nicht mal rennen“, so das Team.`,
        closest,
      ],
    };
  }

  if (ending.kind === 'caught') {
    const captor = ending.captor.name;
    return {
      ...page,
      headline: `Geschnappt! ${who} ${where} gefasst`,
      standfirst: duel ?? `Verfolgungsjagd endet nach ${roundsDative(story.rounds)}: ${captor} greift zu`,
      photoCaption: `Zuletzt gesehen ${where}, Sekunden vor den Handschellen.`,
      article: [
        `${byline} wurde vergangene Nacht ${whereabouts} gefasst. Damit endete eine Jagd über ${distance} Kilometer quer durch ${town}.`,
        `Die letzten Meter ging ${captor} allein. „Ich bin bloß den Tickets gefolgt“, hieß es danach bescheiden.`,
        closest,
      ],
    };
  }

  return {
    ...page,
    headline: `${who} ${where} spurlos verschwunden!`,
    standfirst: duel ?? `${humiliated}: Nach ${roundsDative(story.rounds)} ist das Netz leer`,
    photoCaption: `Die letzte bekannte Sichtung, ${where}.`,
    article: [
      `${byline} ist vergangene Nacht ${whereabouts} untergetaucht. Zuvor ging es ${distance} Kilometer quer durch ${town}, ${force} immer schön hinterher.`,
      closest,
      appeal,
    ],
  };
};

export const frontPage: FrontPage = {
  write,
  date: (date) => date.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  mapCaption: 'Die Fluchtroute, von den Detektiven in mühevoller Kleinarbeit rekonstruiert.',
};

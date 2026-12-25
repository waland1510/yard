import type { ThemeName } from '../../core/theme-registry';
import type { FrontPageCopy, FrontPageFacts } from '../en/front-page';
import type { Wording } from '../wording';
import { allOf, kilometres, rounds, stops } from './numbers';
import { agree } from './people';
import { placeForms } from './places';

interface Paper {
  masthead: string;
  strapline: string;
  disgraced: string;
  secretTickets: string;
}

const PAPERS: Record<ThemeName, Paper> = {
  classic: {
    masthead: 'Wieczorny Latarnik',
    strapline: 'Wydanie nocne · Cena: jeden pens',
    disgraced: 'Scotland Yardu',
    secretTickets: 'Tajne bilety',
  },
  'harry-potter': {
    masthead: 'Nocna Sowa',
    strapline: 'Dostawa sową · Dwa knuty',
    disgraced: 'aurorów',
    secretTickets: 'Peleryny-niewidki',
  },
  barbie: {
    masthead: 'Gazeta Marzeń',
    strapline: 'Wydanie z brokatem · Gratis do każdego uśmiechu',
    disgraced: 'Domu Marzeń',
    secretTickets: 'Przebrania',
  },
  'hunger-games': {
    masthead: 'Kurier Kapitolu',
    strapline: 'Lektura obowiązkowa · Jeden astragal',
    disgraced: 'rebeliantów',
    secretTickets: 'Srebrne spadochrony',
  },
  toronto: {
    masthead: 'Dziennik Opóźniony',
    strapline: 'Wczorajsze wiadomości, już wkrótce · Dwa dolary',
    disgraced: 'Straży Szopiej',
    secretTickets: 'Autobusy zastępcze',
  },
};

const CAPITAL = {
  acc: 'stolicę',
  gen: 'stolicy',
  appeal: 'Detektywi proszą o zgłaszanie osób w długich płaszczach, zwłaszcza podejrzanie zadowolonych.',
};
const TORONTO: typeof CAPITAL = {
  acc: 'miasto',
  gen: 'miasta',
  appeal: 'Mieszkańcy proszeni są o zamykanie zielonych kubłów i o sprawdzenie, kto trzyma klucz.',
};

/** Nothing a detective does is in the past tense: it may be a player whose gender nobody knows. */
function write(story: FrontPageFacts): FrontPageCopy {
  const { fugitive, alias, ending, closeCall, duel } = story;
  const { masthead, strapline, disgraced, secretTickets } = PAPERS[fugitive.theme];
  const town = fugitive.theme === 'toronto' ? TORONTO : CAPITAL;
  const who = fugitive.name;
  const by = (he: string, she: string) => agree(fugitive, he, she);
  const byline = alias ? `${who}, ${by('znany', 'znana')} przyjaciołom jako ${alias.name},` : who;
  const { where, from } = placeForms(story.stop);
  const whereabouts = story.near ? `${where}, niedaleko ${placeForms(story.near).gen}` : where;
  const covered = kilometres(story.miles);
  const chased = `Pościg przez ${town.acc} liczył ${covered} kilometra.`;
  const closest = closeCall
    ? `Najgoręcej było w rundzie ${closeCall.round}, niedaleko ${placeForms(closeCall.stop).gen}: ${who}, ${closeCall.hunter.name}, a między nimi ${stops(closeCall.gap)}.`
    : 'Żaden detektyw nie podszedł dość blisko, by zapamiętać choćby kolor płaszcza.';
  const page = {
    masthead,
    strapline,
    facts: [
      { label: 'Rundy ucieczki', value: String(story.rounds) },
      { label: 'Przebyte kilometry', value: covered },
      { label: 'Najbliżej wpadki', value: closeCall ? stops(closeCall.gap) : 'Ani razu' },
      { label: secretTickets, value: String(story.secretTickets) },
    ],
  };

  if (ending.kind === 'cornered') {
    const [last] = ending.wall;
    const alone = ending.wall.length === 1;
    return {
      ...page,
      headline: `${by('Osaczony', 'Osaczona')}! ${who} nie ma dokąd uciec`,
      standfirst:
        duel ??
        (alone
          ? `${last.name} blokuje jedyną drogę ${from}`
          : `${allOf(ending.wall.map(({ name }) => name))} blokują wszystkie drogi ${from}`),
      photoCaption: `Koniec trasy ${where}.`,
      article: [
        `${byline} ${by('wpadł', 'wpadła')} ubiegłej nocy w potrzask ${where}. ${chased}`,
        alone
          ? `Jedynego wyjścia pilnuje ${last.name}. „Nigdzie mi się nie spieszyło” – mówi detektyw.`
          : `Ostatnie wyjście zamyka ${last.name}. „Nawet nie trzeba było biec” – komentuje ekipa.`,
        closest,
      ],
    };
  }

  if (ending.kind === 'caught') {
    const captor = ending.captor.name;
    return {
      ...page,
      headline: `Mamy ${by('go', 'ją')}! ${who} w kajdankach ${where}`,
      standfirst: duel ?? `${captor} dokonuje aresztowania po ${rounds(story.rounds, 'loc')} pościgu`,
      photoCaption: `Ostatnie chwile wolności ${where}. Kajdanki są tuż za kadrem.`,
      article: [
        `${byline} ${by('dał', 'dała')} się złapać ubiegłej nocy ${whereabouts}. ${chased}`,
        `Ostatnie metry ${captor} pokonuje w pojedynkę. „Wystarczyło iść po biletach” – wyjaśnia detektyw.`,
        closest,
      ],
    };
  }

  return {
    ...page,
    headline: `${who} znika ${where}!`,
    standfirst: duel ?? `Kompromitacja ${disgraced}: ${rounds(story.rounds)} pościgu i puste kajdanki`,
    photoCaption: `Tu widziano ${by('go', 'ją')} po raz ostatni: ${where}.`,
    article: [
      `${byline} ${by('zniknął', 'zniknęła')} ubiegłej nocy ${whereabouts}. Wcześniej ${by('przegonił', 'przegoniła')} detektywów przez ${covered} kilometra ${town.gen}.`,
      closest,
      town.appeal,
    ],
  };
}

export const frontPage: Wording['frontPage'] = {
  write,
  date: (date) => date.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  mapCaption: 'Trasa ucieczki według ustaleń detektywów.',
};

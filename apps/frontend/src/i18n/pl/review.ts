import type { MomentKey, NetSummary, ReviewFacts, RoundFacts } from '../../core/case-review-copy';
import type { Stop, Words } from '../facts';
import { uncapital } from '../grammar';
import type { Wording } from '../wording';
import { career } from './career';
import { allOf, eitherOf, form, lamps, rounds, stops, times } from './numbers';
import { agree, declined, fugitiveOf } from './people';
import { boardForms } from './places';
import { ticket } from './tickets';

/**
 * Written in the present tense: a detective may be a player whose gender nobody knows. A detective
 * may also be a whole wall of them, so in `cornered` the name never governs a verb. {lamps} and
 * {gap} stand where nothing has to agree with them; {lit} brings its own verb.
 */
const moments: Record<MomentKey, Wording['review']['moments'][MomentKey]> = {
  'closest-call': {
    title: 'O włos od wpadki',
    lines: [
      'Koniec rundy {round}: {fugitive} {where}, {detective} o {gap} dalej. Nie licząc aresztowania, bliżej nie kończy się żadna runda.',
      'Runda {round} kończy się tak: {fugitive} {where}, {detective} o {gap} dalej, na mapie {lamps}. Bliżej będą już tylko kajdanki.',
      'Koniec rundy {round}: {detective} staje o {gap} od {fugitive.gen}. Do wyboru {lamps}. Ta właściwa to {stop}.',
      'Runda {round} to najbardziej bolesne pudło tej sprawy. {detective} zatrzymuje się o {gap} od {stop.gen}, a na mapie {lit}.',
    ],
  },
  'closest-passing': {
    title: 'O włos od wpadki',
    lines: [
      'Runda {round}, w grze {ticket}. Między pierwszym a drugim ruchem {fugitive} jest {where}, a {detective} o {gap} dalej. Drugi ruch pada, zanim ktokolwiek zdąży podejść.',
      'Runda {round} to pierwszy z dwóch ruchów: w grze {ticket}. {fugitive} ląduje {where}, o {gap} od {detective.gen}, i ma w zapasie drugi skok.',
      'W rundzie {round} {fugitive} łapie oddech {where}, o {gap} od {detective.gen}. To dopiero połowa, bo w grze jest {ticket}. Bliżej bez aresztowania nie kończy się żadna runda.',
    ],
  },
  'net-held': {
    title: 'Sieć wytrzymała',
    lines: [
      'W rundzie {round} ekipa zawęża poszukiwania do {lamps.gen}. {fugitive} jest {where} i z tej sieci już się nie wyplącze.',
      'Od rundy {round} poszukiwania są już kameralne: na mapie {lamps}, a {fugitive} {where}. Reszta to robota dla nóg.',
      'Runda {round}: na mapie {lamps}, {fugitive} {where}. Ekipa trzyma sieć napiętą, aż będzie co wyciągnąć.',
    ],
  },
  'net-best': {
    title: 'Przez dziurę w sieci',
    lines: [
      'Pomijając ujawnienia, nigdy nie jest ciaśniej niż w rundzie {round}: na mapie {lamps}, {fugitive} {where}. Nikt nie dociera na miejsce.',
      'Runda {round} to najlepsza robota ekipy bez pomocy ujawnienia: na mapie {lamps}, {fugitive} {where}. I na tym się kończy.',
      'Runda {round}: na mapie {lamps}, a {fugitive} {where}, więc mapa mówi prawdę. Ciaśniejszej sieci bez ujawnienia ta noc nie zobaczy.',
    ],
  },
  'net-slipped': {
    title: 'Przez dziurę w sieci',
    lines: [
      'W rundzie {round} ekipa schodzi do {lamps.gen}. {fugitive} jest {where}, jak wół na mapie, i wychodzi, zanim ktokolwiek zapuka.',
      'Koniec rundy {round}: na mapie {lamps}, {fugitive} {where}. Nikt tam nie zagląda.',
      'Ekipa zamyka rundę {round} z takim wynikiem: {lamps}. {fugitive} jest {where}, a ruch później już {fugitive:go|jej} tam nie ma.',
    ],
  },
  'blown-secret': {
    title: 'I znów zrobiło się jasno',
    lines: [
      'Przed rundą {round} ekipa ma na mapie {was.acc}. W grze {ticket} i latarni jest już {count}.',
      'W rundzie {round} {fugitive} pokazuje {ticket.acc} i nic poza tym. Z {was.gen} robi się {count}.',
      'Runda {round}: nie wiadomo, czym jedzie {fugitive}, więc trzeba zapalić wszystko w zasięgu. Z {was.gen} robi się {count}.',
      '{Ticket} i po ptakach: z {was.gen} robi się {count}. {fugitive} czeka {where}, pod jedną z wielu latarni.',
    ],
  },
  'blown-double': {
    title: 'Dwa kroki naraz',
    lines: [
      'W grze {ticket}: {fugitive} rusza się dwa razy, w {span.loc}, a ekipa ani razu. Z {was.gen} robi się {count}.',
      'Dwa ruchy, jedna kolejka. Przed {span.ins} ekipa ma na mapie {was.acc}. Zanim zdąży odpowiedzieć, latarni jest {count}.',
      '{Ticket} zajmuje {span}. Zanim ktokolwiek zdąży odpowiedzieć, {fugitive} jest już {where}, a z {was.gen} robi się {count}.',
    ],
  },
  'blown-river': {
    title: 'W siną dal: {ticket}',
    lines: [
      'Żaden detektyw nie ma biletu na {ticket.acc}. {fugitive} ma. W rundzie {round} z {was.gen} robi się {count}.',
      '{Ticket} kursuje wyłącznie dla {fugitive.gen}. W rundzie {round} trasa prowadzi {stop.to}, a z {was.gen} robi się {count}.',
      'Runda {round}: kurs widmo, trasą zamkniętą dla reszty świata. {fugitive} wysiada {where}, a ekipa zapala {lamps.acc} i liczy na cud.',
    ],
  },
  'blown-ride': {
    title: 'Jeden kurs, {lamps}',
    lines: [
      'Przed rundą {round} ekipa ma na mapie {was.acc}. {fugitive} {ticket.goes} i latarni jest już {count}.',
      'Żadnych sztuczek. W rundzie {round} {fugitive} {ticket.goes} na oczach wszystkich, a z {was.gen} robi się {count}.',
      'Runda {round}: jeden bilet na {ticket.acc} i stanowczo za dużo kierunków. Z {was.gen} robi się {count}, a {fugitive} siedzi {where}.',
    ],
  },
  'missed-few': {
    title: 'Na wyciągnięcie ręki',
    lines: [
      'Runda {round}, rusza się {detective}. Na mapie {lamps}, a {fugitive} {where}, o jeden bilet na {ticket.acc} stąd. {detective} wybiera się {elsewhere.to}.',
      'W rundzie {round} od {fugitive.gen} dzieli {detective.acc} jeden bilet na {ticket.acc}. Na mapie {lamps}, więc warto by zajrzeć {stop.to}. {detective} zagląda {elsewhere.to}.',
      'Runda {round}: na mapie {lamps}, {fugitive} {where}, a {detective} trzyma w ręku bilet na {ticket.acc}, który mógłby to zakończyć. I rusza {elsewhere.to}.',
      'W rundzie {round} od aresztowania dzieli {detective.acc} jeden bilet na {ticket.acc}. Na mapie {lamps}, czyli jest nawet podpowiedź. Wizytę dostaje jednak {elsewhere}.',
    ],
  },
  'missed-many': {
    title: 'W morzu latarni',
    lines: [
      'W rundzie {round} {detective} jest o jeden bilet na {ticket.acc} od {fugitive.gen} i rusza {elsewhere.to}. Na mapie {lamps}, więc trudno to nazwać błędem.',
      'W rundzie {round} od aresztowania dzieli {detective.acc} jeden bilet na {ticket.acc}. Tylko skąd to wiedzieć, skoro na mapie {lamps}?',
      'Runda {round}, rusza się {detective}. {fugitive} jest {where}, o jeden bilet na {ticket.acc} stąd, ale na mapie {lamps}. {detective} próbuje szczęścia {elsewhere.where}.',
    ],
  },
  'no-ticket': {
    title: 'Nie ten bilet',
    lines: [
      'W rundzie {round} {detective} stoi o przystanek od {fugitive.gen}. Potrzebny jest tylko bilet na {ticket.acc}. {detective} takiego już nie ma.',
      'Runda {round}: {fugitive} {where}, {detective} o przystanek dalej i ani jednego biletu na {ticket.acc}, żeby tam dotrzeć.',
      'Jeden bilet na {ticket.acc} i w rundzie {round} byłoby po wszystkim. {detective} szuka po kieszeniach. Na mapie {lamps}, {fugitive} {where}, biletu brak.',
    ],
  },
  'widest-search': {
    title: 'Szukaj wiatru w polu',
    lines: [
      'W rundzie {round}, zanim ruszy się choć jeden detektyw, ekipa ma na mapie {lamps.acc}. {fugitive} jest {where}.',
      'Runda {round}, ekipa jeszcze stoi. Na mapie {lamps}, a ta właściwa to {stop}.',
      'Gdy w rundzie {round} {fugitive} kończy ruch, ekipa ma do wyboru {lamps.acc}. Wystarczyło pójść {stop.to}.',
    ],
  },
  caught: {
    title: 'Aresztowanie',
    lines: [
      'W rundzie {round} {detective} zjawia się {where}. {fugitive} już tam jest.',
      'Koniec następuje {where}, w rundzie {round}. {detective} ma do wyboru {lamps.acc} i wybiera tę właściwą.',
      'Runda {round}, {stop}. {detective} zakłada kajdanki, a teczka wraca na półkę.',
      '{fugitive} jest {where}. W rundzie {round} jest tam też {detective}. I na tym pościg się kończy.',
    ],
  },
  cornered: {
    title: 'W potrzasku',
    lines: [
      'Nikogo nie trzeba łapać. W rundzie {round} na każdej drodze {stop.from} ktoś już stoi ({detective}), a {fugitive} nie ma dokąd pójść.',
      'W rundzie {round} {fugitive} dociera {stop.to}, a pod koniec rundy wszystkie wyjścia są już zajęte. Robota na medal: {detective}.',
      'Runda {round}: {fugitive} {where}, z biletem w ręku, którego nie ma gdzie wykorzystać. Podziękowania: {detective}.',
    ],
  },
  escaped: {
    title: 'Tyle {fugitive:go|ją} widzieli',
    lines: [
      '{fugitive} wytrzymuje {rounds.acc}. Ostatnie ujawnienie: {where}. Najbliżej jest {detective}, ale o {gap} za daleko.',
      'Po {rounds.loc} {fugitive} dalej spaceruje na wolności, konkretnie {where}. Najbliżej jest {detective}, o {gap} stamtąd.',
      'Ostatni ruch kończy się {where}, na oczach wszystkich. Najbliżej jest {detective}, ale brakuje {gap.gen} i czasu.',
    ],
  },
  stranded: {
    title: 'Ekipa bez biletu',
    lines: [
      'W rundzie {round} żaden detektyw nie ma już ruchu. {fugitive} jest {where} i żadnego nie potrzebuje.',
      'Pościg staje w rundzie {round}, bo ekipa nie ma jak jechać dalej. {fugitive} ma, ale woli postać {where} i popatrzeć.',
      'Runda {round}: wszyscy detektywi utknęli. {fugitive} wygrywa {where}, nie robiąc ani kroku więcej.',
    ],
  },
};

const credits: Wording['review']['credits'] = {
  arrest: {
    title: 'Kajdanki na koncie',
    lines: [
      'Dokonuje aresztowania {where} w rundzie {round}.',
      'W rundzie {round} zagląda {stop.to} i zastaje {fugitive.acc} w domu.',
      'W rundzie {round} jest {where}, czyli tam, gdzie trzeba. {fugitive} też.',
    ],
  },
  door: {
    title: 'Stoi w przejściu',
    lines: [
      'W rundzie {round} staje na jednej z dróg {stop.from}. Tyle wystarczy.',
      'Zastawia drogę {stop.from}. Resztę {fugitive} musi wydedukować bez pomocy.',
      'Kajdanki zbędne. W rundzie {round} wystarczy po prostu stać na drodze.',
      'W rundzie {round} obstawia jedno z wyjść {stop.from} i jest po zabawie.',
      'Jeden z powodów, dla których {fugitive} nie może ruszyć się {stop.from}.',
    ],
  },
  'lamps-out': {
    title: 'Gasi najwięcej latarni',
    lines: [
      'Na koncie {lamps}. Nikt w ekipie nie ma więcej.',
      'Wyklucza {lamps.acc}. Więcej nie wyklucza nikt.',
      'Gasi {lamps.acc}. Ktoś musi bywać tam, gdzie {fugitive.gen} nie ma.',
    ],
  },
  'lamps-dark': {
    title: 'Gasi światło',
    lines: [
      'Wyklucza {lamps.acc} metodą tradycyjną: idzie i patrzy.',
      'Osobiście wykreśla z mapy {lamps.acc}.',
      'Sprawdza {lamps.acc}. {fugitive} jest akurat gdzie indziej.',
      'Zgaszone własnoręcznie: {lamps}.',
      'Do wykreślenia: {lamps}. Tam też nikogo nie ma.',
    ],
  },
  lead: {
    title: 'Na czele peletonu',
    lines: [
      'Najbliżej celu na koniec {rounds.gen}.',
      'Przez {rounds.acc} jedzie w żółtej koszulce lidera.',
      'Przez {rounds.acc} prowadzi w pościgu. {fugitive} co chwila ogląda się za siebie.',
      'Przez {rounds.acc} nikt z ekipy nie jest bliżej.',
      'Przez {rounds.acc} to właśnie te kroki {fugitive} słyszy za plecami najwyraźniej.',
    ],
  },
  nearest: {
    title: 'Najbliżej ze wszystkich',
    lines: [
      'Nikt nie podchodzi bliżej: runda {round}, do celu {gap}.',
      'Kończy rundę {round} o {gap} od {fugitive.gen}. Bliżej nie ma nikogo.',
      'W rundzie {round} brakuje tylko {gap.gen}. Rekord ekipy.',
    ],
  },
  heels: {
    title: 'Depcze po piętach',
    lines: [
      'Kończy {rounds.acc} o jeden przystanek od {fugitive.gen}.',
      'W {rounds.loc} tylko o przystanek za {fugitive.ins}. Ten ostatni zawsze jest najdłuższy.',
      'Kończy {rounds.acc} tuż obok {fugitive.gen}. To się nazywa upór.',
      'W {rounds.loc} stoi pod samymi drzwiami {fugitive.gen}. Nikt nie otwiera.',
      'W {rounds.loc} do {fugitive.gen} brakuje jednego przystanku. Prawie robi wielką różnicę.',
    ],
  },
  'best-approach': {
    title: 'Najlepsze podejście',
    lines: [
      'Najbliżej w rundzie {round}. Do celu {gap}.',
      'W rundzie {round} podchodzi na {gap} i na tym koniec.',
      'Runda {round}: do celu {gap}. Potem już tylko dalej.',
      'W rundzie {round} do celu {gap}. To jest szczyt formy.',
      'Życiówka z rundy {round}: {gap} od celu.',
    ],
  },
  'far-side': {
    title: 'Drugi koniec mapy',
    lines: [
      'Nigdy bliżej niż {gap}. Ktoś musi pilnować drugiego końca mapy.',
      'Całą noc co najmniej {gap} od {fugitive.gen}. Na drugim końcu miasta jeszcze nigdy nie było tak bezpiecznie.',
      'Najlepsze podejście: {gap}. Za to sprawdzone ulice są sprawdzone porządnie.',
      'Do {fugitive.gen} w najlepszym razie {gap}. Ale jaki stamtąd widok!',
      'Od pościgu zawsze co najmniej {gap}. Każda ekipa potrzebuje odwodów.',
    ],
  },
  'next-door': {
    title: 'Najciemniej pod latarnią',
    lines: [
      'Kończy {rounds.acc} o przystanek od detektywa. Nikt nie przeszkadza.',
      'Przez {rounds.acc} detektyw jest tuż za ścianą. Ani razu nie puka.',
      'W {rounds.loc} detektyw stoi o przystanek dalej. Ma jednak inne plany.',
    ],
  },
  pinned: {
    title: 'Jedna latarnia, zero kajdanek',
    lines: [
      '{Times} na mapie świeci się tylko jedna latarnia. Zanim ktoś do niej dotrze, jest już pusto.',
      '{Times} wymyka się spod jedynej latarni na mapie.',
      '{Times} siedzi pod jedyną zapaloną latarnią. Nikt nie przychodzi.',
    ],
  },
  'out-of-reach': {
    title: 'Poza zasięgiem',
    lines: [
      'Żaden detektyw nie podchodzi bliżej niż na {gap}.',
      'Przez całą noc trzyma ekipę na dystans: co najmniej {gap}.',
      'Najbliższy detektyw? {Gap} stąd. Koloru płaszcza nikt nie zna.',
    ],
  },
  'widest-net': {
    title: 'Latarnie po horyzont',
    lines: [
      'W rundzie {round} każe ekipie zapalić {lamps.acc} naraz.',
      'W rundzie {round} ekipa ma na mapie {lamps.acc}. Jedna z nich jest właściwa.',
      'W rundzie {round} rozciąga poszukiwania do {lamps.gen}. Rachunek za prąd płaci ekipa.',
    ],
  },
  'on-the-run': {
    title: 'Na gigancie',
    lines: [
      'Na wolności przez {rounds.acc}.',
      'Wytrzymuje {rounds.acc}, choć szuka cała ekipa.',
      'Wolność trwa {rounds.acc}. Noce bywają krótsze i dłuższe.',
    ],
  },
};

const labels: Wording['review']['labels'] = {
  name: 'Wizja lokalna',
  open: 'Odtwórz pościg',
  back: 'Wróć na pierwszą stronę',
  page: 'Pierwsza strona',
  map: 'Mapa pościgu',
  reach: 'Jak blisko jest ekipa',
  recentre: 'Wyśrodkuj mapę',
  moments: 'Punkty zwrotne',
  credits: 'Do protokołu',
  round: 'Runda',
  lineUp: 'Na starcie',
  previous: 'Poprzednia runda',
  next: 'Następna runda',
  play: 'Odtwórz',
  pause: 'Pauza',
  ticket: 'Bilet',
  sighting: 'Ujawnienie',
  moment: 'Punkt zwrotny',
  arrest: 'areszt',
};

const chart: Wording['review']['chart'] = {
  title: 'Sieć',
  lamps: 'Zapalone latarnie',
  gap: 'Najbliższy detektyw',
};

const lit = (count: number) =>
  `${form(count, { one: 'świeci się', few: 'świecą się', many: 'świeci się', other: 'świeci się' })} ${lamps(count)}`;

const given = (value: number | undefined, say: (known: number) => string) =>
  value === undefined ? undefined : say(value);

function words(facts: ReviewFacts): Words {
  const { theme, round, detectives, tickets } = facts;
  const fugitive = fugitiveOf(theme);
  const stop = facts.stop && boardForms(facts.stop);
  const elsewhere = facts.elsewhere && boardForms(facts.elsewhere);
  const hunters = detectives?.map(declined);
  const rides = tickets?.map((kind) => ticket(theme, kind));
  const span = given(round, (last) => `${last - 1} i ${last}`);
  return {
    fugitive: fugitive.nom,
    'fugitive.gen': fugitive.gen,
    'fugitive.acc': fugitive.acc,
    'fugitive.ins': fugitive.ins,
    detective: hunters && allOf(hunters.map(({ nom }) => nom)),
    'detective.gen': hunters && allOf(hunters.map(({ gen }) => gen)),
    'detective.acc': hunters && allOf(hunters.map(({ acc }) => acc)),
    stop: stop?.name,
    where: stop?.where,
    'stop.to': stop?.to,
    'stop.from': stop?.from,
    'stop.gen': stop?.gen,
    elsewhere: elsewhere?.name,
    'elsewhere.to': elsewhere?.to,
    'elsewhere.where': elsewhere?.where,
    round: given(round, String),
    span: span && `rundy ${span}`,
    'span.loc': span && `rundach ${span}`,
    'span.ins': span && `rundami ${span}`,
    rounds: given(facts.rounds, rounds),
    'rounds.gen': given(facts.rounds, (count) => rounds(count, 'gen')),
    'rounds.acc': given(facts.rounds, (count) => rounds(count, 'acc')),
    'rounds.loc': given(facts.rounds, (count) => rounds(count, 'loc')),
    times: given(facts.times, times),
    lamps: given(facts.lamps, lamps),
    'lamps.gen': given(facts.lamps, (count) => lamps(count, 'gen')),
    'lamps.acc': given(facts.lamps, (count) => lamps(count, 'acc')),
    lit: given(facts.lamps, lit),
    count: given(facts.lamps, String),
    'was.gen': given(facts.was, (count) => lamps(count, 'gen')),
    'was.acc': given(facts.was, (count) => lamps(count, 'acc')),
    gap: given(facts.gap, stops),
    'gap.gen': given(facts.gap, (count) => stops(count, 'gen')),
    ticket: rides && eitherOf(rides.map(({ nom }) => nom)),
    'ticket.acc': rides && eitherOf(rides.map(({ acc }) => acc)),
    'ticket.goes': rides && eitherOf(rides.map(({ goes }) => goes)),
  };
}

const header: Wording['review']['header'] = (theme, free) => {
  const fugitive = fugitiveOf(theme).nom;
  const part = { role: 'culprit', theme } as const;
  const was = agree(part, 'był', 'była');
  return {
    kicker: `${career.issuers[theme]} · ${free ? 'Wciąż na wolności' : 'Sprawa zamknięta'}`,
    standfirst: `Gdzie naprawdę ${was} ${fugitive}, a gdzie szukała ekipa.`,
    truth: `Tu naprawdę ${was} ${fugitive}`,
    belief: `Latarnie: tu ${agree(part, 'mógł', 'mogła')} być ${fugitive}`,
  };
};

const lineUp = (stop: Stop, count: number) =>
  `Nikt się jeszcze nie rusza. ${fugitiveOf(stop.theme).nom} jest ${boardForms(stop).where}, a ekipa ma na mapie ${lamps(count, 'acc')}.`;

function round({ theme, round: number, of, sighting, by, hidden, stop, double, lit: count, end }: RoundFacts) {
  const { nom: fugitive } = fugitiveOf(theme);
  const ride = `${ticket(theme, by).goes} ${boardForms(stop).to}`;
  return {
    name: `Runda ${number} z ${of}${sighting ? ', ujawnienie' : ''}`,
    text: [
      hidden ? `${fugitive} pokazuje ${ticket(theme, 'secret').acc}, a tak naprawdę ${ride}.` : `${fugitive} ${ride}.`,
      double === 'first' ? `To pierwszy z dwóch ruchów, bo w grze jest ${ticket(theme, 'double').nom}.` : '',
      double === 'second' ? `To drugi z dwóch ruchów, bo w grze jest ${ticket(theme, 'double').nom}.` : '',
      sighting ? 'Widzą to wszyscy.' : '',
      count === null ? '' : `Na koniec rundy ekipa ma na mapie ${lamps(count, 'acc')}.`,
      end?.gap === 'arrest' ? `Aresztowania dokonuje ${end.hunter.name}.` : '',
      end && end.gap !== 'arrest' ? `Najbliższy detektyw: ${end.hunter.name}, ${stops(end.gap)} dalej.` : '',
    ]
      .filter(Boolean)
      .join(' '),
  };
}

const hook = (at: number, title: string) => `Runda ${at}: ${uncapital(title)}`;

const inRounds = (one: string, many: string, at: readonly number[]) => {
  if (at.length === 0) return '';
  return at.length === 1 ? ` ${one} w rundzie ${at[0]}.` : ` ${many} w rundach ${allOf(at.map(String))}.`;
};

const timeline: Wording['review']['timeline'] = (of, sightings, turningPoints) =>
  `Pościg trwa ${rounds(of, 'acc')}.${inRounds('Ujawnienie', 'Ujawnienia', sightings)}${inRounds('Punkt zwrotny', 'Punkty zwrotne', turningPoints)}`;

function net({ sightingsAside, widest, tightest, nearest }: NetSummary): string {
  const range =
    widest.round === tightest.round
      ? `${lamps(widest.lamps)} w rundzie ${widest.round}`
      : `najwięcej w rundzie ${widest.round} (${lamps(widest.lamps)}), najmniej w rundzie ${tightest.round} (${lamps(tightest.lamps)})`;
  const reach = nearest
    ? ` Nie licząc aresztowania, na koniec rundy żaden detektyw nie jest bliżej niż o ${stops(nearest.gap)}. Tak blisko kończy się runda ${nearest.round}.`
    : '';
  return `${chart.lamps} na koniec rundy${sightingsAside ? ', nie licząc ujawnień' : ''}: ${range}.${reach}`;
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
  stops: (count) => stops(count),
};

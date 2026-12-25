import type { MomentKey, NetSummary, ReviewEntry, ReviewFacts, RoundFacts } from '../../core/case-review-copy';
import type { ThemeName } from '../../core/theme-registry';
import type { Stop, Words } from '../facts';
import { uncapital } from '../grammar';
import type { Wording } from '../wording';
import { career } from './career';
import { allOf, slots } from './cases';
import {
  lamps,
  lampsGen,
  nth,
  numeral,
  numeralGen,
  rounds,
  roundsGen,
  stops,
  stopsGen,
  stopsShort,
  times,
} from './numbers';
import { byFugitive, casesOf, casesOfAll, fugitiveOf } from './people';
import { afterVowel, labelledCases, placeSlots, together, whereOnTheBoard } from './places';
import { anyRideOf, rideOf } from './rides';

/**
 * Historic present throughout, because nobody knows whether a player is a man or a woman.
 * `{round}` is "9-й" and has cases of its own, `{lamps.gen}` follows "до", `{was.gen}` follows "з",
 * `{gap}` is the accusative after "за". `{blocks}` and `{closes}` agree with however many
 * `{detective}` turns out to be.
 */
const moments: Record<MomentKey, ReviewEntry> = {
  'closest-call': {
    title: 'За крок від арешту',
    lines: [
      'Кінець {round.gen} раунду: {fugitive.where}, а {detective} за {gap} звідти. Ближче без арешту не підходив ніхто.',
      '{Round} раунд: {fugitive.where}, {detective} за {gap}, на мапі {lamps}. Ближче буває тільки з кайданками.',
      '{Detective} завершує {round} раунд за {gap} від {fugitive.gen}. На вибір {lamps}. Правильна відповідь: {stop}.',
      'Найприкріший промах на графіку — {round} раунд. {Detective} зупиняється за {gap} від {stop.gen}, на мапі {lamps}.',
    ],
  },
  'closest-passing': {
    title: 'За крок від арешту',
    lines: [
      'У {round.loc} раунді {fugitive} вдається до {ticket.gen} й на мить завмирає {where.v}, за {gap} від {detective.gen}. Другий хід настає раніше, ніж хтось устигає підійти.',
      '{Round} раунд — лише половина справи: {fugitive} вдається до {ticket.gen}. Проміжна зупинка {where.v}, за {gap} від {detective.gen}. Другий хід іще в кишені.',
      'У {round.loc} раунді {fugitive} переводить подих між двома ходами: {where}, за {gap} від {detective.gen}. Ближче без арешту не було.',
    ],
  },
  'net-held': {
    title: 'Сітка витримала',
    lines: [
      'До {round.gen} раунду загін звужує пошук до {lamps.gen}. {Fugitive.where}, і звідси вже не вирватися.',
      'Від {round.gen} раунду пошук більше не розростається: на мапі {lamps}, {fugitive.where}. Далі працювали ноги.',
      '{Round} раунд: на мапі {lamps}, {fugitive.where}. Загін тримає сітку натягнутою до самого кінця.',
    ],
  },
  'net-best': {
    title: 'Крізь сітку',
    lines: [
      'Якщо не рахувати появ, тіснішої сітки не було: {round} раунд, на мапі {lamps}, {fugitive.where}. Ніхто туди не дійшов.',
      'Найкращий раунд загону без підказок — {round}: на мапі {lamps}, {fugitive.where}. Мить була чудова. І минула.',
      'Точніше без появ мапа не показувала: {round} раунд, {lamps}, {fugitive.where}. Лишалося тільки прийти.',
    ],
  },
  'net-slipped': {
    title: 'Крізь сітку',
    lines: [
      'До {round.gen} раунду загін звужує пошук до {lamps.gen}. {Fugitive.where}, точно за мапою, і йде, не дочекавшись гостей.',
      'Кінець {round.gen} раунду: на мапі {lamps}, {fugitive.where}. Ніхто так і не завітав.',
      'Загін завершує {round} раунд, маючи на мапі {lamps}. {Fugitive.where}. За хід там уже порожньо.',
    ],
  },
  'blown-secret': {
    title: 'І знову ілюмінація',
    lines: [
      'Перед {round.ins} раундом у загону на мапі {was}. Потім {fugitive} дістає {ticket.acc}, і там уже {lamps}.',
      'У {round.loc} раунді {fugitive} показує {ticket.acc}, і більше нічого. Пошук розростається з {was.gen} до {count.gen}.',
      '{Round} раунд: чим {fugitive} {fugitive:їхав|їхала}, невідомо, тож довелося засвітити все, що поруч. З {was.gen} до {count.gen}.',
      'Діє {ticket}, і з {was.gen} стає {count}. {Fugitive} прямує {stop.to}, і тепер це лише один ліхтар у юрбі.',
    ],
  },
  'blown-double': {
    title: 'Двічі за один хід',
    lines: [
      '{Fugitive} вдається до {ticket.gen} і ходить двічі, {span}, поки загін не зробив ані кроку. З {was.gen} до {count.gen}.',
      'Два ходи за одну чергу. {Span} загін лише дивиться: на початку {was}, наприкінці {lamps}.',
      'Діє {ticket}: два ходи поспіль, {span}. Коли загін нарешті може відповісти, {fugitive} давно {where.v}, а на мапі не {was}, а {lamps}.',
    ],
  },
  'blown-river': {
    title: 'Утеча {ticket.by}',
    lines: [
      'Детективів {ticket.by} не возять. {Fugitive} користується цим у {round.loc} раунді, і пошук розростається з {was.gen} до {count.gen}.',
      '{Ticket} — розкіш лише для {fugitive.gen}. У {round.loc} раунді дорога веде {stop.to}, і з {was.gen} стає {count}.',
      '{Round} раунд: ніхто не бачив як, і ніхто не може слідом. {Fugitive} давно {where.v}, а загін засвічує {lamps} і сподівається.',
    ],
  },
  'blown-ride': {
    title: 'Одна поїздка, {lamps}',
    lines: [
      'Перед {round.ins} раундом у загону на мапі {was}. Одна поїздка {ticket.by}, і вже {lamps}.',
      'Жодних фокусів. У {round.loc} раунді {fugitive} вирушає {ticket.by}, ні від кого не ховаючись, а пошук розростається з {was.gen} до {count.gen}.',
      '{Round} раунд: квиток {ticket.for} один, а доріг забагато. З {was.gen} до {count.gen}. {Fugitive} тим часом {where}.',
    ],
  },
  'missed-few': {
    title: 'Лікоть був близько',
    lines: [
      '{Round} раунд, ходить {detective}. На мапі {lamps}, {fugitive.where}, вистачить одного квитка {ticket.for}. {Detective} вирушає {elsewhere.to}.',
      'У {round.loc} раунді {detective} за один квиток {ticket.for} від {stop.gen}. На мапі {lamps}, гріх не зазирнути. {Detective} зазирає {elsewhere.to}.',
      'У {round.loc} раунді {detective} має все: на мапі {lamps}, у руці квиток {ticket.for}, {fugitive.where}. І вирушає {elsewhere.to}.',
      'У {round.loc} раунді до арешту один квиток {ticket.for}, на мапі {lamps}, ходить {detective}. Арешт чемно чекає. {Detective} прямує {elsewhere.to}.',
    ],
  },
  'missed-many': {
    title: 'Забагато світла',
    lines: [
      'У {round.loc} раунді {detective} за один квиток {ticket.for} від {fugitive.gen}, а вирушає {elsewhere.to}. На мапі {lamps}, тож ніхто й не дорікне.',
      'У {round.loc} раунді до арешту один квиток {ticket.for}, і ходить саме {detective}. Але на мапі {lamps}. Спробуй угадай.',
      '{Round} раунд, ходить {detective}. {Fugitive.where}, за один квиток {ticket.for}, але на мапі {lamps}. {Detective} пробує щастя {elsewhere.where}.',
    ],
  },
  'no-ticket': {
    title: 'Не ті квитки',
    lines: [
      'У {round.loc} раунді {detective} за одну зупинку від {fugitive.gen}. Потрібен квиток {ticket.for}. Саме такого й немає.',
      '{Round} раунд: {fugitive.where}, {detective} за зупинку звідти, а в кишені жодного квитка {ticket.for}.',
      'Один квиток {ticket.for}, і {round} раунд став би останнім. На мапі {lamps}, {fugitive.where}, ходить {detective}. Квитка немає.',
    ],
  },
  'widest-search': {
    title: 'Ворожіння на ліхтарях',
    lines: [
      'У {round.loc} раунді, ще до ходу детективів, на мапі {lamps}. {Fugitive.where}.',
      '{Round} раунд, загін іще думає. На мапі {lamps}, а правильна відповідь одна: {stop}.',
      '{Fugitive} ходить у {round.loc} раунді, і загін має на вибір {lamps}. Правильна відповідь: {stop}.',
    ],
  },
  caught: {
    title: 'Арешт',
    lines: [
      'У {round.loc} раунді {detective} прибуває {stop.to}. Там уже {fugitive}.',
      'Усе закінчується {where.v}, у {round.loc} раунді. На вибір {lamps}, і {detective} обирає правильний.',
      '{Round} раунд, {stop}. {Detective} дістає кайданки. Справу закрито.',
      '{Fugitive} стоїть {where}, коли в {round.loc} раунді туди заходить {detective}. На цьому погоню завершено.',
    ],
  },
  cornered: {
    title: 'Глухий кут',
    lines: [
      'Арешт не знадобився. У {round.loc} раунді {detective} {blocks} виходи довкола {stop.gen}, і {fugitive.dat} нікуди подітися.',
      'У {round.loc} раунді {fugitive} прибуває {stop.to}, а до кінця раунду всі виходи вже зайнято. Двері {closes} {detective}.',
      '{Round} раунд: {fugitive.where}, у руці квиток, а їхати нікуди. Вітання від {detective.gen}.',
    ],
  },
  escaped: {
    title: 'Шукай вітру в полі',
    lines: [
      '{Fugitive} {fugitive:витримав усі|витримала всі} {rounds}. Остання поява {where.v}. Найближче {detective}, за {gap} звідти.',
      'Після {rounds.gen} погоні {fugitive} досі на волі, {where}. {Detective.dat} до арешту забракло {gap.gen}.',
      'Останній хід, {where}, в усіх на очах. Найближче {detective}, за {gap}. Але раунди скінчилися.',
    ],
  },
  stranded: {
    title: 'Приїхали',
    lines: [
      'До {round.gen} раунду жоден детектив уже не може зробити й кроку. {Fugitive.where}, і крокувати далі нема потреби.',
      'Погоня обривається в {round.loc} раунді: загін далі не їде. {Fugitive}, {where}, {fugitive:міг би|могла б}.',
      '{Round} раунд: детективи застрягли всі до одного. {Fugitive} перемагає {where.v}, не зробивши більше ні кроку.',
    ],
  },
};

const credits: Wording['review']['credits'] = {
  arrest: {
    title: 'Рука правосуддя',
    lines: [
      'Проводить арешт у {round.loc} раунді, {where}.',
      'У {round.loc} раунді навідується {stop.to} і застає вдома {fugitive.acc}.',
      'У {round.loc} раунді опиняється {where.v} саме тоді, коли треба. {Fugitive} теж.',
    ],
  },
  door: {
    title: 'Тримає двері',
    lines: [
      'У {round.loc} раунді перекриває один із виходів біля {stop.gen}. Цього досить.',
      'Стає на шляху від {stop.gen}. Решту {fugitive} розуміє без слів.',
      'Нікого не арештовує, та й не треба. У {round.loc} раунді просто стоїть на дорозі.',
      'У {round.loc} раунді тримає вихід біля {stop.gen}. От і вся наука.',
      'Одна з причин, чому для {fugitive.gen} усе скінчилося {where.v}.',
    ],
  },
  'lamps-out': {
    title: 'Гроза ліхтарів',
    lines: [
      'На рахунку {lamps}. Більше в загоні ні в кого.',
      'Викреслює з мапи {lamps}. Рекорд загону.',
      'Гасить {lamps}. Хтось же має бувати там, де {fugitive.gen} немає.',
    ],
  },
  'lamps-dark': {
    title: 'Гасить світло',
    lines: [
      'Перевіряє {lamps} дідівським способом: приходить і дивиться.',
      'Особисто викреслює з мапи {lamps}.',
      'Перевіряє {lamps}. {Fugitive} саме деінде.',
      'Приходить, гасить {lamps} і йде далі.',
      'Зазирає під {lamps}. І там теж нікого.',
    ],
  },
  lead: {
    title: 'На чолі погоні',
    lines: [
      'Найближче до {fugitive.gen} наприкінці {rounds.gen}.',
      '{Times} завершує раунд ближче до {fugitive.gen}, ніж решта загону.',
      'Попереду загону протягом {rounds.gen}. {Fugitive} раз у раз озирається.',
      'Перше місце в загоні за підсумками {rounds.gen}.',
      '{Times} змушує {fugitive.acc} нервувати найбільше.',
    ],
  },
  nearest: {
    title: 'Ближче нікого',
    lines: [
      'Ближче за всіх: {round} раунд, за {gap} від цілі.',
      'Наприкінці {round.gen} раунду стоїть за {gap} від {fugitive.gen}. Ближче не підійшов ніхто.',
      'За {gap} від арешту в {round.loc} раунді. Найкращий результат загону.',
    ],
  },
  heels: {
    title: 'Наступає на п’яти',
    lines: [
      '{Times} завершує раунд за одну зупинку від {fugitive.gen}.',
      '{Times} відстає від {fugitive.gen} рівно на одну зупинку. І ця зупинка завжди найдовша.',
      '{Times} опиняється по сусідству з {fugitive.ins}. Це вже наполегливість.',
      '{Times} стоїть у {fugitive.gen} під дверима. Ніхто не відчиняє.',
      '{Times} до {fugitive.gen} лишається одна зупинка. Слово «майже» до справи не пришиєш.',
    ],
  },
  'best-approach': {
    title: 'Найкраща спроба',
    lines: [
      'Найближче в {round.loc} раунді: за {gap}.',
      'За {gap} від {fugitive.gen} у {round.loc} раунді. Ближче не склалося.',
      '{Round} раунд, за {gap} від цілі. Майже вийшло.',
      'Зоряний час: {round} раунд, за {gap} від арешту.',
      'Найтепліше було в {round.loc} раунді: за {gap}. Далі холодніше.',
    ],
  },
  'far-side': {
    title: 'Глибокий тил',
    lines: [
      'Жодного разу не ближче, ніж за {gap}. Хтось же має стерегти інший край мапи.',
      'Усю ніч за {gap} від {fugitive.gen}, а то й далі. Зате околиці ще не були такі безпечні.',
      'Найкращий результат: за {gap}. Зате свої вулиці обшукано на совість.',
      'До {fugitive.gen} щонайменше {gap}. Краєвид звідти чудовий.',
      'Увесь час за {gap} від погоні, не ближче. Кожному загонові потрібен периметр.',
    ],
  },
  'next-door': {
    title: 'Під самим носом',
    lines: [
      '{Times} завершує раунд за зупинку від детектива. Ніхто не потурбував.',
      '{Times} опиняється по сусідству з детективом. Ніхто не постукав.',
      '{Times} сидить за зупинку від детектива. У детектива інші плани.',
    ],
  },
  pinned: {
    title: 'Ліхтар один, арештів нуль',
    lines: [
      '{Times} на мапі горить один-єдиний ліхтар. А під ним уже нікого.',
      '{Times} вислизає із сітки завбільшки з один ліхтар.',
      '{Times} сидить під єдиним ліхтарем на мапі. Ніхто не прийшов.',
    ],
  },
  'out-of-reach': {
    title: 'Руки короткі',
    lines: [
      'Жоден детектив не підходить ближче, ніж на {gap}.',
      'Усю ніч тримає загін на відстані: {gap}, не менше.',
      'Найближче загін був за {gap}. Якого кольору пальто, ніхто й не знає.',
    ],
  },
  'widest-net': {
    title: 'Світла не шкодували',
    lines: [
      'У {round.loc} раунді змушує загін світити {lamps} водночас.',
      'У {round.loc} раунді на мапі {lamps}. Правильний — один.',
      'У {round.loc} раунді розтягує пошук до {lamps.gen}. Рахунок за світло прийде загонові.',
    ],
  },
  'on-the-run': {
    title: 'У бігах',
    lines: [
      'На волі {rounds}.',
      'Тримається {rounds}, хоч шукає цілий загін.',
      'Гуляє на волі {rounds}. Ночі бувають коротші, ніж здається.',
    ],
  },
};

const labels: Wording['review']['labels'] = {
  name: 'Слідчий експеримент',
  open: 'Відтворити погоню',
  back: 'Назад до першої шпальти',
  page: 'Газета',
  map: 'Мапа погоні',
  reach: 'Як близько підійшов загін',
  recentre: 'Відцентрувати мапу',
  moments: 'Переломні моменти',
  credits: 'Для протоколу',
  round: 'Раунд',
  lineUp: 'Вихідні позиції',
  previous: 'Попередній раунд',
  next: 'Наступний раунд',
  play: 'Відтворити',
  pause: 'Пауза',
  ticket: 'Квиток',
  sighting: 'Поява',
  moment: 'Переломний момент',
  arrest: 'арешт',
};

const chart: Wording['review']['chart'] = {
  title: 'Сітка',
  lamps: 'Горить ліхтарів',
  gap: 'Найближчий детектив',
};

/** Every line that sends somebody somewhere has a verb ending in a vowel in front of it. */
function reached(stop: Stop) {
  const cases = labelledCases(stop);
  return { ...cases, where: afterVowel(cases.where), to: afterVowel(cases.to) };
}

function words(facts: ReviewFacts): Words {
  const { theme, round, detectives, tickets, stop, elsewhere, was, gap } = facts;
  const repeated = facts.times ?? facts.rounds;
  const alone = detectives?.length === 1;
  const fugitive = fugitiveOf(theme);
  const where = stop && whereOnTheBoard(stop);
  return {
    ...slots('fugitive', { ...fugitive, where: where && together(fugitive.nom, where) }),
    ...(detectives && slots('detective', { ...casesOfAll(detectives) })),
    ...(stop && placeSlots('stop', reached(stop))),
    ...(elsewhere && placeSlots('elsewhere', reached(elsewhere))),
    ...(tickets && slots('ticket', { ...anyRideOf(theme, tickets) })),
    ...(round !== undefined && slots('round', nth(round))),
    ...(facts.rounds !== undefined && slots('rounds', { nom: rounds(facts.rounds), gen: roundsGen(facts.rounds) })),
    ...(facts.lamps !== undefined && slots('lamps', { nom: lamps(facts.lamps), gen: lampsGen(facts.lamps) })),
    ...(facts.lamps !== undefined && slots('count', { nom: numeral(facts.lamps), gen: numeralGen(facts.lamps) })),
    ...(was !== undefined && slots('was', { nom: lamps(was), gen: lampsGen(was) })),
    ...(gap !== undefined && slots('gap', { nom: stops(gap), gen: stopsGen(gap) })),
    ...(where && slots('where', { nom: where, v: afterVowel(where) })),
    span: round === undefined ? undefined : `у ${nth(round - 1).loc} і ${nth(round).loc} раундах`,
    times: repeated === undefined ? undefined : times(repeated),
    blocks: alone ? 'перекриває всі' : 'перекривають усі',
    closes: alone ? 'зачиняє' : 'зачиняють',
  };
}

function header(theme: ThemeName, free: boolean) {
  const { nom } = fugitiveOf(theme);
  const was = byFugitive(theme, 'був', 'була');
  return {
    kicker: `${career.issuers[theme]} · ${free ? 'Досі на волі' : 'Справу закрито'}`,
    standfirst: `Де насправді ${was} ${nom} і що про це думав загін.`,
    truth: `Де насправді ${was} ${nom}`,
    belief: `Ліхтарі: де ${byFugitive(theme, 'міг', 'могла')} бути ${nom}`,
  };
}

const lineUp = (stop: Stop, lit: number) =>
  `Ще ніхто не ходив. ${together(fugitiveOf(stop.theme).nom, whereOnTheBoard(stop))}, у загону на мапі ${lamps(lit)}.`;

function round({ theme, round: number, of, sighting, by, hidden, stop, double, lit, end }: RoundFacts) {
  const { nom, acc } = fugitiveOf(theme);
  const arrival = `${rideOf(theme, by).by} дістається ${labelledCases(stop).gen}`;
  const secret = rideOf(theme, 'secret').acc;
  const twice = rideOf(theme, 'double').nom;
  return {
    name: `Раунд ${number} з ${of}${sighting ? ', поява' : ''}`,
    text: [
      hidden ? `${nom} показує лише ${secret}, а насправді ${arrival}.` : `${nom} ${arrival}.`,
      double === 'first' ? `Діє ${twice}: це перший із двох ходів.` : '',
      double === 'second' ? `Діє ${twice}: це вже другий хід.` : '',
      sighting ? 'Це бачать усі.' : '',
      lit === null ? '' : `Наприкінці раунду в загону на мапі ${lamps(lit)}.`,
      end?.gap === 'arrest' ? `${casesOf(end.hunter).nom} арештовує ${acc}.` : '',
      end && end.gap !== 'arrest' ? `Найближчий детектив: ${casesOf(end.hunter).nom}, за ${stops(end.gap)}.` : '',
    ]
      .filter(Boolean)
      .join(' '),
  };
}

const hook = (at: number, title: string) => `Раунд ${at}: ${uncapital(title)}`;

const inRounds = (one: string, many: string, at: readonly number[]) => {
  if (at.length === 0) return '';
  return at.length === 1 ? ` ${one}: раунд ${at[0]}.` : ` ${many}: раунди ${allOf(at.map(String))}.`;
};

const timeline = (of: number, sightings: readonly number[], turningPoints: readonly number[]) =>
  `Погоня на ${rounds(of)}.${inRounds('Поява', 'Появи', sightings)}${inRounds('Переломний момент', 'Переломні моменти', turningPoints)}`;

function net({ sightingsAside, widest, tightest, nearest }: NetSummary): string {
  const range =
    widest.round === tightest.round
      ? `${lamps(widest.lamps)} у раунді ${widest.round}`
      : `найбільше в раунді ${widest.round} (${lamps(widest.lamps)}), найменше в раунді ${tightest.round} (${lamps(tightest.lamps)})`;
  const reach = nearest
    ? ` Якщо не рахувати арешту, ближче ніж за ${stops(nearest.gap)} детективи раунд не завершували; так близько було в раунді ${nearest.round}.`
    : '';
  return `Скільки ліхтарів горить наприкінці кожного раунду${sightingsAside ? ', крім появ' : ''}: ${range}.${reach}`;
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
  stops: stopsShort,
};

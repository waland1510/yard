import type { Wording } from '../wording';
import { count } from './numbers';

const famousPlaces = (amount: number) =>
  count(amount, { one: 'słynne miejsce', few: 'słynne miejsca', other: 'słynnych miejsc' });

export const medals: Wording['medals'] = {
  'gone-by-morning': {
    name: 'Zniknąć przed świtem',
    how: 'Zagraj uciekinierem i nie daj się złapać',
    story: 'Słońce wzeszło o 6:42. Obiecało nic nie mówić.',
    drawing: 'Wschodzące słońce unosi brew na widok postaci, która z walizką skrada się po dachach',
  },
  'close-shave': {
    name: 'O włos',
    how: 'Ucieknij, choć detektyw był o jeden przystanek za tobą',
    story: 'Chybili o włos. Włos miał mniej szczęścia.',
    drawing: 'Brzytwa mija twarz i ścina koniuszek wspaniałych wąsów',
  },
  ghost: {
    name: 'Duch',
    how: 'Ucieknij tak, by żaden detektyw ani razu nie był o jeden przystanek za tobą',
    story: 'Świadkowie opisują kapelusz, płaszcz i nienaganne maniery.',
    drawing: 'Kapelusz, okulary i płaszcz kłaniają się uprzejmie, choć nikogo w nich nie ma',
  },
  'double-trouble': {
    name: 'Podwójne kłopoty',
    how: 'Użyj w jednej grze obu podwójnych ruchów albo w szybkiej grze użyj jedynego i ucieknij',
    story: 'Jeden poszedł w lewo, drugi w prawo. I to wszystko ty.',
    drawing: 'Dwóch identycznych uciekinierów mierzy się wzrokiem, jeden zza sztucznych wąsów',
  },
  'river-rat': {
    name: 'Szczur rzeczny',
    how: 'Wymknij się promem',
    story: 'Bez biletu, bez śladu i bez nowego adresu.',
    drawing: 'Szczur w czapce kapitana żegluje przy księżycu i macha chusteczką trzymaną w ogonie',
  },
  'grand-tour': {
    name: 'Wycieczka objazdowa',
    how: ({ full, quick }) => `Odwiedź ${famousPlaces(full)} w jednej grze, a w szybkiej ${quick}`,
    story: 'Widzisz wszystkie zabytki. Żaden nie widzi ciebie.',
    drawing: 'Z walizki całej w naklejkach wygląda para oczu, a walizka jedzie na diabelskim młynie',
  },
  gotcha: {
    name: 'Mam cię!',
    how: 'Aresztuj uciekiniera osobiście',
    story: 'Kapelusz poszedł bez oporu. Reszta narzekała całą drogę.',
    drawing: 'Zaskoczony uciekinier w cylindrze unosi obie ręce w kajdankach',
  },
  'team-effort': {
    name: 'Praca zespołowa',
    how: 'Bądź w ekipie, gdy aresztowania dokonuje ktoś inny albo gdy wspólnie osaczacie uciekiniera',
    story: 'Aresztowania dokonał jeden bardzo wysoki detektyw. Prosimy nie rozpinać płaszcza.',
    drawing: 'Trzech detektywów stoi sobie na ramionach w jednym długim płaszczu',
  },
  'quick-work': {
    name: 'Szybka robota',
    how: ({ full, quick }) => `Złap uciekiniera najpóźniej w rundzie ${full}, a w szybkiej grze w rundzie ${quick}`,
    story: 'Sprawa otwarta, sprawa zamknięta, a herbata wciąż parzy w język.',
    drawing: 'Filiżanka herbaty na stoperze, a para układa się w kształt błyskawicy',
  },
  'eleventh-hour': {
    name: 'Ostatni dzwonek',
    how: ({ full, quick }) => `Złap uciekiniera najwcześniej w rundzie ${full}, a w szybkiej grze w rundzie ${quick}`,
    story: 'Wszyscy już spali. Zegar prawie też.',
    drawing: 'Budzik w szlafmycy ziewa o jedenastej, z jednym okiem wciąż otwartym',
  },
  'hot-on-the-trail': {
    name: 'Gorący trop',
    how: (times) => `W jednej grze ${times} razy bądź o jeden przystanek za uciekinierem`,
    story: 'Ślady były jeszcze ciepłe. Nos już gorący.',
    drawing: 'Ogar w czapce detektywa, z nosem rozgrzanym do czerwoności',
  },
  'picture-postcard': {
    name: 'Jak z pocztówki',
    how: 'Złap uciekiniera w słynnym miejscu',
    story: 'Aresztowanie z idealnym widokiem. Gołąb prosi o odbitki.',
    drawing: 'Znaczek pocztowy z Tower Bridge, który zasłania bardzo duży gołąb',
  },
  'sharp-eye': {
    name: 'Sokole oko',
    how: 'Rozwiąż dzisiejszą sprawę pierwszym nalotem',
    story: 'Jedno spojrzenie, jeden nalot, jeden bardzo zdziwiony uciekinier.',
    drawing: 'Lupa nad ogromnym okiem, które zamiast tęczówki ma tarczę strzelniczą',
  },
  'on-the-case': {
    name: 'Sprawa za sprawą',
    how: 'Rozwiąż sprawę dnia trzy dni z rzędu',
    story: 'Trzy dni z rzędu. Kalendarz chciałby już usiąść.',
    drawing: 'Kalendarz z cyfrą trzy pędzi w czerwonych butach',
  },
};

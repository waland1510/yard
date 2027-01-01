import type { GameLength } from '@yard/shared-utils';
import type { Reader } from '../facts';
import type { Wording } from '../wording';
import { allOf, form, oneDecimal, rounds, stops } from './numbers';
import { agree, fugitiveOf } from './people';
import { table } from './table';
import { ticket, ticketName } from './tickets';

type Settings = Wording['settings'];

const sound: Settings['sound'] = {
  title: 'Dźwięk',
  allMuted: 'Wszystko jest wyciszone.',
  unmute: 'Włącz dźwięk',
  music: { name: 'Muzyka', says: 'Zespół jazzowy, który przygrywa do pościgu', volume: 'Głośność muzyki' },
  effects: { name: 'Efekty', says: 'Ulice, zabytki, bilety i syreny', volume: 'Głośność efektów' },
  voices: { name: 'Głosy', says: 'Dyspozytor i ekipa', volume: 'Głośność głosów' },
  percent: (amount) => `${amount} procent`,
  off: 'Wył.',
};

const journeys: Settings['journeys'] = {
  title: 'Przejazdy',
  cinematic: { name: 'Jak w kinie', says: 'Cały przejazd, od drzwi do drzwi. Pomiń, kiedy chcesz.' },
  quick: { name: 'Szybko', says: 'Krótkie ściemnienie między przystankami.' },
  instant: { name: 'Od razu', says: 'Prosto na następny przystanek. Bez ociągania.' },
};

const PICTURES = { low: 'Płynnie', high: 'Pięknie' };

const pictures: Settings['pictures'] = {
  title: 'Widok ulicy',
  auto: {
    name: 'Automatycznie',
    says: (picked) => `Gra wybiera za ciebie. Na tym urządzeniu: ${PICTURES[picked].toLowerCase()}.`,
  },
  low: {
    name: PICTURES.low,
    says: 'Prostsze światło. Pomaga, gdy ulica się zacina albo bateria ma dość.',
  },
  high: {
    name: PICTURES.high,
    says: 'Blask latarni, miękkie cienie i deszcz. Urządzenie ma co robić.',
  },
};

const maps: Settings['maps'] = {
  title: 'Mapa',
  night: { name: 'Mapa nocna', says: 'Miasto po zmroku, narysowane do gry' },
  google: { name: 'Mapa Google', says: 'Prawdziwe ulice i zdjęcia do spacerów' },
  googleFailed: 'Mapy Google akurat się nie ładują',
  wrongCity: 'Pokazuje Londyn, a ten pościg trwa w Toronto',
};

const season: Settings['season'] = {
  title: 'Pora roku',
  auto: 'Według kalendarza',
  none: 'Zwykłe ulice',
  says: 'Zmienia się tylko wygląd. Misje trzymają się kalendarza.',
};

const walking: Settings['walking'] = {
  title: 'Spacer po ulicy',
  sensitivity: { name: 'Szybkość rozglądania', says: 'Jak szybko obraca się widok' },
  view: { name: 'Pole widzenia', says: 'Szersze pokazuje naraz więcej ulicy' },
  inverted: { name: 'Odwrócone patrzenie', says: 'W górę znaczy w dół, jak w samolocie' },
  bobbing: { name: 'Kołysanie', says: 'Widok lekko się buja przy każdym kroku' },
  degrees: (amount) => `${amount} ${form(amount, { one: 'stopień', few: 'stopnie', other: 'stopni' })}`,
  factor: (amount) => `${oneDecimal.format(amount)}×`,
};

const atTheTable: Settings['atTheTable'] = {
  broadcast: {
    gap: (n: number) => `${stops(n)} od ostatniego tropu`,
    lost: (name: string) => `Tajny bilet. ${name} znika bez śladu.`,
    create: 'Utwórz link dla widzów',
    about: 'Tylko podgląd · 24 godziny · Tajne ruchy pozostają ukryte',
    share: 'Udostępnij link dla widzów',
    watch: 'Oglądaj pościg',
    connecting: 'Łączenie…',
    failed: 'Nie udało się utworzyć linku. Spróbuj ponownie.',
    expired: 'Transmisja zakończona lub link jest nieprawidłowy.',
    retry: 'Ponowne łączenie…',
    live: 'Na żywo',
    replay: 'Powtórka',
    back: 'Wróć na żywo',
    final: 'Koniec',
    result: 'Wróć do wyniku',
    round: 'Runda',
    waiting: 'Czekamy na pierwszy ruch',
    hidden: 'Poza radarem',
    sighting: 'Na widoku',
    near: 'Jeden przystanek od ostatniego tropu',
    trail: 'Powrót na miejsce ostatniego tropu',
    squad: 'Detektywi wygrywają',
    escaped: 'Ucieczka się udała',
    overhead: 'Widok z góry',
    voice: 'Komentarz głosowy',
    home: 'Strona główna',
    history: 'Powtórz ruch',
  },
  title: 'Przy stole',
  invite: 'Zaproś kogoś',
  copied: 'Link skopiowany',
  game: (code) => `Gra ${code}`,
  call: 'Dołącz do rozmowy',
  callAbout: 'Głos i obraz, prosto od znajomych',
  talking: (count) =>
    count === 1
      ? 'Jedna osoba już rozmawia'
      : `${count} ${form(count, { few: 'osoby już rozmawiają', other: 'osób już rozmawia' })}`,
  pair: 'Połącz telefon',
  pairAbout: 'Ulica na telefonie, a mapa zostaje tutaj',
  chatter: { name: 'Pogaduszki ekipy', says: 'Uwagi graczy AI przez policyjne radio' },
  commentaries: {
    'hunger-games': { name: 'Komentarz na żywo', says: 'Caesar i Claudius przegadają cały pościg' },
    toronto: { name: 'Komunikaty na stacji', says: 'Megafon tłumaczy opóźnienie. Gord w to nie wierzy.' },
  },
};

const help: Settings['help'] = {
  title: 'Pomoc',
  rules: 'Jak grać',
  tour: 'Obejrzyj zwiastun',
  tourAbout: 'Krótki spacer z przewodnikiem, w nowej karcie',
  keysTitle: 'Klawisze',
  keys: {
    walk: ['WASD', 'Idziesz. Strzałki też działają i do tego skręcają'],
    run: ['Shift', 'Przytrzymaj, żeby biec'],
    jump: ['Spacja', 'Skok albo pominięcie przejazdu'],
    crouch: ['C', 'Przytrzymaj, żeby kucnąć'],
    use: ['E', 'Wsiadasz do tego, na co patrzysz, a w środku ruszasz'],
    closer: ['Z', 'Przytrzymaj, żeby się przyjrzeć. Prawy przycisk myszy robi to samo'],
    torch: ['F', 'Włącz lub wyłącz latarkę'],
    h: ['H', 'Pokaż lub ukryj te klawisze'],
    tab: ['Tab', 'Otwórz mapę z ulicy'],
    m: ['M', 'Lista twoich ruchów'],
    space: ['Spacja', 'Pomiń ten przejazd'],
    s: ['S', 'Włącz lub wyłącz dźwięk'],
    o: ['O', 'Ustawienia'],
    esc: ['Esc', 'Uwolnij mysz'],
  },
};

const leaving: Settings['leaving'] = {
  open: 'Wyjdź z gry',
  title: 'Wyjść z tej gry?',
  about: 'Pod twoją nieobecność miejsca pilnuje AI. Wrócisz przyciskiem „Kontynuuj grę” na stronie startowej.',
  aboutDemo: 'To tylko demo, więc gra się tu skończy.',
  stay: 'Gram dalej',
  leave: 'Wychodzę',
};

const pairing: Settings['pairing'] = {
  needsServer: 'Najpierw dołącz do gry na żywo. Bez serwera telefonu nie połączymy.',
  asking: 'Proszę o kod…',
  picture: 'Kod QR do połączenia',
  about: 'Skieruj aparat telefonu na ten kod albo otwórz na nim link.',
  link: 'Link do połączenia',
  copy: 'Kopiuj',
  copied: 'Skopiowano',
  waiting: 'Czekam na twój telefon…',
  offline: 'Komputer stracił połączenie. Spróbuj ponownie, gdy je odzyska.',
  paired: 'Telefon połączony',
  lost: 'Telefon rozłączony',
  unpair: 'Rozłącz',
  unpairHint: 'Zakończ grę na dwóch ekranach',
};

const LENGTHS: Record<GameLength, string> = { quick: 'Szybka gra', full: 'Pełna gra' };

const rules: Settings['rules'] = {
  title: 'Jak grać',
  close: 'Zamknij zasady',
  lesson: 'Wolisz uczyć się w akcji? Rozegraj swoją pierwszą sprawę',
  sections: (theme, game, other) => {
    const x = fugitiveOf(theme);
    const by = (he: string, she: string) => agree({ role: 'culprit', theme }, he, she);
    const { detective, culprit } = game.tickets;
    const button = (reader: Reader) => table.map.whereIs({ role: 'culprit', theme, name: x.nom, typed: false }, reader);
    const taxi = ticketName(theme, 'taxi');
    const bus = ticketName(theme, 'bus');
    const underground = ticketName(theme, 'underground');
    return [
      {
        title: 'Cel',
        items: [
          `${x.nom} ukrywa się gdzieś w ${theme === 'toronto' ? 'Toronto' : 'Londynie'}, a szuka ${by('go', 'jej')} najwyżej pięciu detektywów.`,
          `Detektywi wygrywają, gdy któryś stanie na przystanku ${x.gen} albo gdy zapędzą ${by('go', 'ją')} w kozi róg: przychodzi ${by('jego', 'jej')} kolej, a ruchu nie ma żadnego.`,
          `${x.nom} wygrywa, jeśli przetrwa na wolności ${rounds(game.rounds, 'acc')} albo jeśli wszyscy detektywi utkną bez ruchu.`,
        ],
      },
      {
        title: 'Kolejność',
        items: [
          'Każdy zaczyna na innym przystanku, wylosowanym przed grą.',
          `W każdej rundzie najpierw rusza się ${x.nom}, a potem po kolei detektywi. W ostatniej też.`,
          `Ruch to przejazd jedną linią do następnego przystanku, za jeden bilet tego rodzaju: ${taxi} (żółta linia), ${bus} (zielona) albo ${underground} (czerwona).`,
          'Dwóch detektywów nie może stać na jednym przystanku. Kogo nie stać na żaden ruch, ten czeka.',
        ],
      },
      {
        title: 'Bilety',
        items: [
          `Każdy detektyw dostaje na start: ${taxi} ×${detective.taxiTickets}, ${bus} ×${detective.busTickets}, ${underground} ×${detective.undergroundTickets}. Jak się skończą, to koniec.`,
          `${x.nom} dostaje na start: ${taxi} ×${culprit.taxiTickets}, ${bus} ×${culprit.busTickets}, ${underground} ×${culprit.undergroundTickets}, ${ticketName(theme, 'secret')} ×${culprit.secretTickets}, ${ticketName(theme, 'double')} ×${culprit.doubleTickets}.`,
        ],
      },
      {
        title: `Sztuczki ${x.gen}`,
        items: [
          `Nikt nie widzi ${x.gen}, chyba że w rundach ${allOf(game.reveals.map(String))}. Wtedy widzą ${by('go', 'ją')} wszyscy.`,
          `${ticketName(theme, 'secret')} ukrywa, czym jedzie ${x.nom}.`,
          `${ticketName(theme, 'double')} pozwala ruszyć się dwa razy z rzędu.`,
          `${ticketName(theme, 'river')} (niebieska, przerywana linia) jest tylko dla ${x.gen} i zawsze kosztuje ${ticket(theme, 'secret').acc}.`,
        ],
      },
      {
        title: 'Czytanie mapy',
        items: [
          `Jako detektyw naciśnij „${button('squad')}”, a zapalą się wszystkie przystanki, na których może być ${x.nom}.`,
          `Jako ${x.nom} naciśnij „${button('fugitive')}”. Zobaczysz te same latarnie i dowiesz się, ile przystanków detektywi będą mieć do przeszukania po każdym z twoich biletów.`,
          'Na mapie nocnej wskaż dowolny przystanek, żeby zobaczyć, dokąd można z niego pojechać dalej. Na ekranie dotykowym przytrzymaj go palcem.',
        ],
      },
      {
        title: LENGTHS[other.length],
        items: [
          `${LENGTHS[other.length]} trwa ${rounds(other.rounds, 'acc')}. Ujawnienia są w rundach ${allOf(other.reveals.map(String))}, a biletów jest ${other.length === 'quick' ? 'mniej' : 'więcej'}.`,
        ],
      },
      {
        title: 'Sterowanie',
        items: [
          'Na ulicy rozejrzyj się i chodź strzałkami, WASD albo, na ekranie dotykowym, gałką. Kliknij pojazd lub stację albo naciśnij E, żeby pojechać. H pokazuje wszystkie klawisze.',
          'Na mapie kliknij podświetlony przystanek, żeby się ruszyć. Na mapie Google kliknij przystanek prawym przyciskiem, a otworzy się Street View.',
          'Widok zmienisz u góry ekranu albo, stojąc na ulicy, klawiszem Tab. Klawisz M pokazuje listę twoich ruchów.',
        ],
      },
    ];
  },
};

export const settings: Settings = {
  title: 'Ustawienia',
  back: 'Wróć do ustawień',
  close: 'Zamknij ustawienia',
  sound,
  journeys,
  pictures,
  maps,
  season,
  walking,
  atTheTable,
  help,
  leaving,
  pairing,
  rules,
};

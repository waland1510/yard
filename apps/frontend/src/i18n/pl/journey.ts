import type { JourneyScript } from '../../core/journey-lines';
import type { TransportKind } from '../../core/map-data';
import type { Wording } from '../wording';
import { placeForms } from './places';

/** {to} is "na ulicę Kieszonkowców"; {place} is only for a name that stands by itself. */
const classic: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Taksówkarz',
    lines: [
      'W życiu {you:pan|pani} nie zgadnie, kogo ja tu wczoraj wiozłem.',
      '{To}? Znam skrót. Wszyscy tak mówią, wiem.',
      'Korki dziś zabójcze. To taka przenośnia, {you:szefie|szefowo}.',
      '{To}, się robi. Te wycieraczki tak mają.',
      'Ten gołąb lepiej zna to skrzyżowanie niż ja.',
      'To światło? Od wtorku czerwone.',
      'Uwaga na siedzenie. Ktoś tu zostawił wiolonczelę.',
      '{Place}? Tej trasy uczyłem się w śniegu.',
      'W tamtej taksówce mój brat. Lepiej nie machać.',
      'Co tak brzęczy? Drobne z lat osiemdziesiątych.',
    ],
    detective: ['„Za tą taksówką!” Trzydzieści lat na to czekałem.', 'Znowu zwiał? Ja bym sprawdził rzekę.'],
    culprit: ['Pan to podobny do tego z plakatów. Bez urazy.', 'Ładny kapelusz. Taki, jak to się mówi, podejrzany.'],
    hushed: [
      'Światła zgaszone, licznik też. Ja pana nie widziałem.',
      'Gotówka, bez nazwisk, bez paragonu. A pamięć mam fatalną.',
      'Głowa niżej, szefie. Po lewej koguty.',
      'Proszę gazetę. Ma dwie dziurki na oczy.',
      'Wysiądzie pan z tyłu budynku.',
    ],
  },
  bus: {
    speaker: 'Konduktor',
    lines: [
      'Proszę się trzymać! Następny przystanek: {place}.',
      'Na górze, z samego przodu. Lepszego widoku w Londynie nie ma.',
      'Przesuwamy się do środka, proszę państwa! Następny: {place}.',
      'Dzyń, dzyń! Ulubiony przebój kierowcy.',
      'Na piętrze został jeden czerwony kalosz.',
      'Dwa dzwonki i ruszamy. Trzy, jeśli się potknę.',
      'Teraz {place}. Zerknij pod siedzenie.',
      'Piękna gra na trąbce. Już wystarczy.',
      'Pies zajmuje miejsce, więc też płaci.',
      'Na piętrze pierwsi zobaczyli tęczę.',
    ],
    detective: ['Detektywi jeżdżą za darmo. Ale dopiero, jak złapią.'],
    culprit: ['Bileciki do kontroli! Tak, pan za gazetą też.'],
    hushed: [
      'Na tył nikt nigdy nie patrzy. Tam pan siada.',
      'Bilet skasuję. Czytać nie muszę.',
      'Kołnierz do góry. Jedziemy {to} i ani słowa.',
      'Za bliźniakami jest miejsce.',
      'Poczekaj, aż wszyscy wstaną.',
    ],
  },
  underground: {
    speaker: 'Komunikat',
    lines: [
      'Następna stacja: {place}.',
      'Następna stacja: {place}. Prosimy najpierw wypuścić złoczyńców.',
      'Następna stacja: {place}. Płaszcze zapiąć, kołnierze postawić.',
      'Pociąg w kierunku: {place}. Wystawanie na peronie wzbronione.',
      '{Place}. Uwaga na szeroką szczelinę.',
      '{Place}. Tym razem zabierz parasol.',
      'Już {place}. Prosimy zdjąć torby z siedzeń.',
      'Teraz {place}. Odsunąć się od drzwi.',
      '{Place}. Tu wysiadamy.',
      '{Place}. Ten świst to normalna rzecz.',
    ],
    hushed: [
      'Następna stacja: {place}. Kamera jest tam zepsuta.',
      'Ostatni wagon, sam koniec. Następna: {place}.',
      '{Place}. Przesiadka donikąd.',
      '{Place}. Na końcu peronu nikogo nie ma.',
      '{Place}. Wmieszaj się w tłum z teatru.',
    ],
  },
  river: {
    speaker: 'Szyper',
    lines: [
      'Wodą {to}. Tutaj nikt nie szuka odcisków butów.',
      'Na rzece nie ma latarni, proszę pana. Pytań też nie.',
      'Uwaga, mokry stopień. I uwaga na tych na moście.',
      'Odpływ i mgła jak mleko. Nikogo tu dziś nie wiozłem.',
      'Jak się schylę, ty też. Niski most.',
      'Te światła? Londyn ładnie wygląda do góry nogami.',
      'Tu rządzi łabędź. Płacimy groszkiem.',
      'Słyszysz echo? Za to lubię tę pracę.',
      'Lewa ręka na burcie, prawa na kapeluszu.',
    ],
    hushed: [],
  },
};

const harryPotter: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Teleportacja',
    lines: [
      'Głęboki wdech. I postaraj się dotrzeć w jednym kawałku.',
      'Myśl intensywnie: {place}. I nie kichaj.',
      'Obrót w miejscu. Brwi powinny dotrzeć za tobą.',
      'Policz swoje palce. Teraz moje.',
      'Ostatnio mój lewy but dotarł przede mną.',
      'Jeden szybki obrót. Już możesz mrugać.',
      'Wybierz punkt. Najlepiej poza murem.',
    ],
    hushed: [
      'Najpierw peleryna, potem trzask. {To}, po cichutku.',
      'Czekaj na grzmot. Teraz!',
      'Cień możesz zostawić tutaj.',
      'Zostaw za sobą odrobinę mgły.',
    ],
  },
  bus: {
    speaker: 'Bibliotekarka',
    lines: [
      'Uwaga na wózki z książkami, na zakrętach lubią pospacerować.',
      'Następny przystanek: {place}! Palec zostaje na stronie!',
      'Cały Londyn w cztery sekundy. Za hamulce dopłata.',
      'Atlas sam się otwiera tam, gdzie jesteśmy.',
      'Kto nauczył słowniki przeklinać?',
      'Proszę nie karmić działu przygodowego.',
      'Jeśli książka gryzie, już czas ją oddać.',
    ],
    hushed: [
      'Za ostatnim regałem, pod peleryną. Jedziemy {to}, ciii.',
      'Schowaj się wśród powieści. Nikt nie sprawdza faktów.',
      'Cicho. Portrety podsłuchują.',
      'Dziś na karcie bez nazwisk.',
    ],
  },
  underground: {
    speaker: 'Sieć Fiuu',
    lines: [
      'Wyraźnie: {place}! Kto mamrocze, ląduje w Walii.',
      'Łokcie przy sobie, oczy zamknięte. Następny kominek: {place}.',
      '{To}? Czwarty kominek po lewej.',
      'Zielony płomień, ruszaj. Fioletowy, uciekaj.',
      'Szczotki do sadzy są przy wyjściu.',
      'Szalik ma zostać w kominku.',
      'Uwaga na czajnik po drugiej stronie.',
    ],
    hushed: [
      'Szepnij w popiół: {place}.',
      'Szczypta proszku. Ledwie iskra.',
      'Wytrzyj za sobą ruszt.',
      'Schyl się. Komin ma uszy.',
    ],
  },
  river: {
    speaker: 'Świstoklik',
    lines: [
      'Wszyscy łapią za but. Puszczamy, dopiero gdy przestanie wirować.',
      'Stary but {to}, odjazd!',
      'To szarpnięcie w okolicy pępka jest zupełnie normalne.',
      'Ten but częściej bywa za granicą niż ja.',
      'Sznurowadła zawiązane? Zaczynamy obrót.',
      'Tym razem wyląduj na własnych stopach.',
      'Drugi but leci zupełnie gdzie indziej.',
    ],
    hushed: [],
  },
};

const barbie: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Radio w aucie',
    lines: [
      'Dach w dół, muzyka w górę. Jedziemy {to}!',
      '{Where} świeci słońce. Prawie tak jak ty.',
      'Okulary na nos. To bardzo jaskrawy pościg.',
      'Jesteś na antenie! Zaśmiej się jak gwiazda!',
      'Prognoza wiatru. Twoje włosy wyglądają obłędnie.',
      'Kolejne życzenie muzyczne płynie z tylnej kanapy.',
      'Zielone światło i różowe niebo!',
    ],
    hushed: [
      'Duży kapelusz, jeszcze większe okulary. Nikt nic nie wie.',
      'Schodzimy z anteny. Tylko my i wiatr.',
      'Odwróć lusterko, paparazzi patrzą.',
      'Nawet cekiny wiedzą, kiedy się ukryć.',
    ],
  },
  bus: {
    speaker: 'Załoga kampera',
    lines: [
      'Przekąski są z tyłu. Następny postój: {place}!',
      'Śpiewajcie głośniej, koła wybijają rytm!',
      'Najpierw {place}, potem pianki z ogniska.',
      'Kto spakował kulę dyskotekową? Brawo.',
      'Mapa rozkłada się w koc piknikowy!',
      'Kto zaśnie ostatni, nazwie kamper.',
      'Potrzymaj lemoniadę. Widzę fotobudkę!',
    ],
    hushed: [
      'Zasłonki zaciągnięte, brokat wyłączony. Jedziemy {to}, ciii.',
      'Pod koce. Wszyscy śpimy.',
      'Powiedz, że to prywatne piżama party.',
      'Cisza na pokładzie. Nawet lód nie brzęczy.',
    ],
  },
  underground: {
    speaker: 'Ratownik',
    lines: [
      'Ręce w górę, szpilki na nogi! Na dole czeka {place}.',
      'Pojedynczo, proszę. Tak, ty też.',
      'Juhuuu! Następny plusk: {place}.',
      'Różowa pętla z góry wygląda na większą.',
      'Uśmiech na zakręcie. Tam jest aparat!',
      'Dziesięć za styl. Sześć za lądowanie.',
      'Łapcie dmuchanego flaminga!',
    ],
    hushed: [
      'Zjeżdżaj cichutko. {Where} akurat trwa drzemka.',
      'Mały plusk. Jak kostka cukru w herbacie.',
      'Wślizgnij się za wodospad.',
      'Przepłyń na plecach obok kamer.',
    ],
  },
  river: {
    speaker: 'Kapitan',
    lines: [
      'Witamy na pokładzie! Następny port: {place}.',
      'Różowe żagle, gładkie morze. Kurs: {place}!',
      'Delfiny przed dziobem. Ścigają się z nami!',
      'Płyniemy w brzoskwiniowy zachód słońca.',
      'Za pięć minut różowa lemoniada na pokładzie!',
      'Płyniemy malowniczą trasą. Obie takie są.',
    ],
    hushed: [],
  },
};

const hungerGames: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Woźnica',
    lines: [
      'Broda do góry i machamy. {Where} wszyscy patrzą.',
      'Następne owacje: {place}. I mina, jakby to był własny pomysł.',
      'Konie znają drogę. Wytresowano je. Jak nas wszystkich.',
      'Pomachaj tanim sektorom. Płacą najwięcej.',
      'Brawa zaczynają się przy białej linii.',
      'Uśmiech do zbliżenia. Luźno trzymaj lejce.',
      'Te konie kłaniają się lepiej niż ministrowie.',
    ],
    hushed: [
      'Peleryna na kostium. Jedziemy {to} i bez machania.',
      'Pojedziemy drogą dla dostawców kwiatów.',
      'Kamery śledzą złocenia. Schyl się.',
      'Dziś pod kopytami aksamit.',
    ],
  },
  bus: {
    speaker: 'Pilot poduszkowca',
    lines: [
      'Oparcia do pionu, peruki do schowków. Następny przystanek: {place}.',
      'Wisimy dwa metry nad ziemią. {Where} proszę uważać na stopień.',
      'Bez kół, bez wstrząsów, bez zwrotów.',
      'Widok gratis. Okno za dopłatą.',
      'To silnik nuci hymn przed występem.',
      'Lecimy na wysokości apartamentów. Zasłony proszę.',
      'Trasę zatwierdzono dziś rano. Dwa razy.',
    ],
    hushed: [
      'Lecimy bez świateł. Kierunek: {place}. Żadnego poduszkowca nikt nie widział.',
      'Chmury. Mamy dziesięć sekund.',
      'Według listu przewozowego wieziemy pranie.',
      'Lecimy pod reklamami. Trzymaj się.',
    ],
  },
  underground: {
    speaker: 'Steward',
    lines: [
      'Trzysta kilometrów na godzinę. Proszę spróbować potrawki z jagnięciny, zanim mignie {place}.',
      'Następna stacja: {place}. Brody w górę, uśmiechy na twarz!',
      'To mahoń! Łokcie ze stołu. Wolno je oprzeć dopiero {where}.',
      'Zupa przyjedzie przed łyżką.',
      'Wagon restauracyjny ma długość trzech dystryktów.',
      'Ta zielona smuga to była wieś.',
      'Najpierw deser. Podróż jest krótka.',
    ],
    hushed: [
      'Rolety w dół. {Where} nikt nie musi wiedzieć.',
      'Przez spiżarnię. Uważaj na srebra.',
      'Ostatni przedział nie ma lustra.',
      'Dziś o jedno nakrycie mniej.',
    ],
  },
  river: {
    speaker: 'Szyper',
    lines: [
      'Witamy na pokładzie „Nagietka”. Kurs: {place}, o ile przypływ się zgodzi.',
      'Rzeki nikt nie pilnuje. W Kapitolu nikt nie umie pływać.',
      'Chcieli czerwony dywan. Zatonął.',
      'Nawet mewy brzmią dziś jak po próbie.',
      'Tu nie ma kamer. Możesz przestać się uśmiechać.',
      'Rzeka wciąż płynie po swojemu.',
    ],
    hushed: [],
  },
};

const toronto: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Stacja rowerów',
    lines: [
      'Odblokowano. {To} jest z górki. Z powrotem już nie.',
      'Proszę dzwonić. Furgonetka i tak nie odjedzie, ale dzwonić warto.',
      'Dziesięć minut {to}. Tramwaj też tak twierdzi.',
      'Limit koszyka. Plecak lub dwa tuziny bajgli.',
      'Dzwonek sprawny. Gołąb ani drgnął.',
      'Wiatr znad jeziora. Jak zwykle w oczy.',
      'W aplikacji ta górka była znacznie niższa.',
      'Przetnij tory pod kątem prostym.',
    ],
    hushed: [
      'Bez dzwonka i bez świateł. Jedziemy {to}. Uwaga na szyny.',
      'Cichy łańcuch. Świeży smar.',
      'Miń kamery bez pedałowania.',
      'Ekran stacji śpi. Nie budźmy go.',
    ],
  },
  bus: {
    speaker: 'Głośnik w tramwaju',
    lines: [
      'Następny przystanek: {place}. Potem czerwone. Potem to samo czerwone.',
      'Stoimy za kimś, kto skręca w lewo. Proszę się rozgościć.',
      'Za dwie minuty: {place}. Prosimy nie mierzyć czasu.',
      'Mamy zielone. Coś nowego.',
      '{Place}. Wystarczy raz, słyszeliśmy.',
      'Proszę przejść dalej. Tam jest cały tramwaj.',
      'Drugi tramwaj jedzie za nami dla towarzystwa.',
      'Ten pisk oznacza, że skręcamy. Kiedyś.',
    ],
    hushed: [
      'Zjazd do zajezdni. {Where} nikogo to nie zdziwi.',
      'Tylko tylne drzwi. Zniknij wśród plecaków.',
      'Tablica zgasła. W samą porę.',
      'Usiądź za torbami hokeistów.',
    ],
  },
  underground: {
    speaker: 'Głośnik w metrze',
    lines: [
      'Stoimy, żeby pociąg przed nami mógł poczuć się doceniony.',
      'Przyczyną opóźnienia jest wcześniejsze opóźnienie. Następna stacja: {place}.',
      'Następna stacja: {place}. Drzwi otworzą się z jednej strony. Proszę zgadywać.',
      'Za stacją {place} ruch wstrzymany. Kursują autobusy zastępcze.',
      '{Place}. Prosimy wypuścić wysiadających.',
      '{Place}. Trzymaj kawę prosto.',
      'Znów jedziemy. Miło, że ktoś zauważył.',
      'Dalej {place}. Tym razem naprawdę.',
      'Drzwi dzwonią raz. Reszta to czyjś telefon.',
    ],
    hushed: [
      'Ten pociąg nigdzie się nie zatrzymuje. Dopiero {where}. Ciii.',
      'Wyjście za kioskiem.',
      'Ostatni wagon. Wszyscy rozwiązują krzyżówki.',
      'Peron pusty. Teraz masz szansę.',
    ],
  },
  river: {
    speaker: 'Marynarz z promu',
    lines: [
      'Płyniemy {to}. Po lewej wieżowce, po prawej gęsi.',
      'To prom. Nikt nie obiecywał, że będzie szybko.',
      'Miasto za nami, wyspy przed nami. Odetchnij.',
      'Ta mewa na burcie umie otworzyć lodówkę turystyczną.',
      'Widzisz wieżę? Najlepszy widok w cenie biletu.',
      'Pilnuj frytek. Mewy mają plan.',
      'Jezioro Ontario takie spokojne. A twoja fryzura?',
    ],
    hushed: [],
  },
};

const scripts: Wording['journey']['scripts'] = {
  classic,
  'harry-potter': harryPotter,
  barbie,
  'hunger-games': hungerGames,
  toronto,
};

const words: Wording['journey']['words'] = (destination) => {
  const { name, where, to } = placeForms(destination);
  return { place: name, where, to };
};

export const journey: Wording['journey'] = { scripts, words };

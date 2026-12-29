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
    ],
    detective: ['„Za tą taksówką!” Trzydzieści lat na to czekałem.', 'Znowu zwiał? Ja bym sprawdził rzekę.'],
    culprit: ['Pan to podobny do tego z plakatów. Bez urazy.', 'Ładny kapelusz. Taki, jak to się mówi, podejrzany.'],
    hushed: [
      'Światła zgaszone, licznik też. Ja pana nie widziałem.',
      'Gotówka, bez nazwisk, bez paragonu. A pamięć mam fatalną.',
      'Głowa niżej, szefie. Po lewej koguty.',
    ],
  },
  bus: {
    speaker: 'Konduktor',
    lines: [
      'Proszę się trzymać! Następny przystanek: {place}.',
      'Na górze, z samego przodu. Lepszego widoku w Londynie nie ma.',
      'Przesuwamy się do środka, proszę państwa! Następny: {place}.',
      'Dzyń, dzyń! Ulubiony przebój kierowcy.',
    ],
    detective: ['Detektywi jeżdżą za darmo. Ale dopiero, jak złapią.'],
    culprit: ['Bileciki do kontroli! Tak, pan za gazetą też.'],
    hushed: [
      'Na tył nikt nigdy nie patrzy. Tam pan siada.',
      'Bilet skasuję. Czytać nie muszę.',
      'Kołnierz do góry. Jedziemy {to} i ani słowa.',
    ],
  },
  underground: {
    speaker: 'Komunikat',
    lines: [
      'Następna stacja: {place}.',
      'Następna stacja: {place}. Prosimy najpierw wypuścić złoczyńców.',
      'Następna stacja: {place}. Płaszcze zapiąć, kołnierze postawić.',
      'Pociąg w kierunku: {place}. Wystawanie na peronie wzbronione.',
    ],
    hushed: [
      'Następna stacja: {place}. Kamera jest tam zepsuta.',
      'Ostatni wagon, sam koniec. Następna: {place}.',
      '{Place}. Przesiadka donikąd.',
    ],
  },
  river: {
    speaker: 'Szyper',
    lines: [
      'Wodą {to}. Tutaj nikt nie szuka odcisków butów.',
      'Na rzece nie ma latarni, proszę pana. Pytań też nie.',
      'Uwaga, mokry stopień. I uwaga na tych na moście.',
      'Odpływ i mgła jak mleko. Nikogo tu dziś nie wiozłem.',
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
    ],
    hushed: ['Najpierw peleryna, potem trzask. {To}, po cichutku.'],
  },
  bus: {
    speaker: 'Bibliotekarka',
    lines: [
      'Uwaga na wózki z książkami, na zakrętach lubią pospacerować.',
      'Następny przystanek: {place}! Palec zostaje na stronie!',
      'Cały Londyn w cztery sekundy. Za hamulce dopłata.',
    ],
    hushed: ['Za ostatnim regałem, pod peleryną. Jedziemy {to}, ciii.'],
  },
  underground: {
    speaker: 'Sieć Fiuu',
    lines: [
      'Wyraźnie: {place}! Kto mamrocze, ląduje w Walii.',
      'Łokcie przy sobie, oczy zamknięte. Następny kominek: {place}.',
      '{To}? Czwarty kominek po lewej.',
    ],
    hushed: ['Szepnij w popiół: {place}.'],
  },
  river: {
    speaker: 'Świstoklik',
    lines: [
      'Wszyscy łapią za but. Puszczamy, dopiero gdy przestanie wirować.',
      'Stary but {to}, odjazd!',
      'To szarpnięcie w okolicy pępka jest zupełnie normalne.',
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
    ],
    hushed: ['Duży kapelusz, jeszcze większe okulary. Nikt nic nie wie.'],
  },
  bus: {
    speaker: 'Załoga kampera',
    lines: [
      'Przekąski są z tyłu. Następny postój: {place}!',
      'Śpiewajcie głośniej, koła wybijają rytm!',
      'Najpierw {place}, potem pianki z ogniska.',
    ],
    hushed: ['Zasłonki zaciągnięte, brokat wyłączony. Jedziemy {to}, ciii.'],
  },
  underground: {
    speaker: 'Ratownik',
    lines: [
      'Ręce w górę, szpilki na nogi! Na dole czeka {place}.',
      'Pojedynczo, proszę. Tak, ty też.',
      'Juhuuu! Następny plusk: {place}.',
    ],
    hushed: ['Zjeżdżaj cichutko. {Where} akurat trwa drzemka.'],
  },
  river: {
    speaker: 'Kapitan',
    lines: ['Witamy na pokładzie! Następny port: {place}.', 'Różowe żagle, gładkie morze. Kurs: {place}!'],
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
    ],
    hushed: ['Peleryna na kostium. Jedziemy {to} i bez machania.'],
  },
  bus: {
    speaker: 'Pilot poduszkowca',
    lines: [
      'Oparcia do pionu, peruki do schowków. Następny przystanek: {place}.',
      'Wisimy dwa metry nad ziemią. {Where} proszę uważać na stopień.',
      'Bez kół, bez wstrząsów, bez zwrotów.',
    ],
    hushed: ['Lecimy bez świateł. Kierunek: {place}. Żadnego poduszkowca nikt nie widział.'],
  },
  underground: {
    speaker: 'Steward',
    lines: [
      'Trzysta kilometrów na godzinę. Proszę spróbować potrawki z jagnięciny, zanim mignie {place}.',
      'Następna stacja: {place}. Brody w górę, uśmiechy na twarz!',
      'To mahoń! Łokcie ze stołu. Wolno je oprzeć dopiero {where}.',
    ],
    hushed: ['Rolety w dół. {Where} nikt nie musi wiedzieć.'],
  },
  river: {
    speaker: 'Szyper',
    lines: [
      'Witamy na pokładzie „Nagietka”. Kurs: {place}, o ile przypływ się zgodzi.',
      'Rzeki nikt nie pilnuje. W Kapitolu nikt nie umie pływać.',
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
    ],
    hushed: ['Bez dzwonka i bez świateł. Jedziemy {to}. Uwaga na szyny.'],
  },
  bus: {
    speaker: 'Głośnik w tramwaju',
    lines: [
      'Następny przystanek: {place}. Potem czerwone. Potem to samo czerwone.',
      'Stoimy za kimś, kto skręca w lewo. Proszę się rozgościć.',
      'Za dwie minuty: {place}. Prosimy nie mierzyć czasu.',
    ],
    hushed: ['Zjazd do zajezdni. {Where} nikogo to nie zdziwi.'],
  },
  underground: {
    speaker: 'Głośnik w metrze',
    lines: [
      'Stoimy, żeby pociąg przed nami mógł poczuć się doceniony.',
      'Przyczyną opóźnienia jest wcześniejsze opóźnienie. Następna stacja: {place}.',
      'Następna stacja: {place}. Drzwi otworzą się z jednej strony. Proszę zgadywać.',
      'Za stacją {place} ruch wstrzymany. Kursują autobusy zastępcze.',
    ],
    hushed: ['Ten pociąg nigdzie się nie zatrzymuje. Dopiero {where}. Ciii.'],
  },
  river: {
    speaker: 'Marynarz z promu',
    lines: ['Płyniemy {to}. Po lewej wieżowce, po prawej gęsi.', 'To prom. Nikt nie obiecywał, że będzie szybko.'],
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

import type { Wording } from '../wording';
import { count } from './numbers';
import { placeForms, places } from './places';

const sights = count(Object.keys(places.landmarks).length, {
  one: 'słynne miejsce',
  few: 'słynne miejsca',
  other: 'słynnych miejsc',
});

const scenes: Wording['tour']['scenes'] = {
  city: {
    title: 'Londyn po zmroku',
    says: `${sights} do zwiedzania w biegu, od Big Bena o północy po płetwala błękitnego w muzeum.`,
  },
  walk: {
    title: 'Przejdź się po mieście',
    says: 'Pospaceruj ulicami, wskocz do autobusu i chodź po nim w trakcie jazdy albo zjedź do metra.',
  },
  lamps: {
    title: 'Zaciśnij sieć',
    says: 'Zapytaj „Gdzie jest Mister X?”, a zapali się każdy przystanek, na którym może być. Potem patrz, jak latarnie gasną.',
  },
  reveal: {
    title: 'Uśmiech do kamery',
    says: 'Pięć razy na grę Mister X musi się pokazać. Ulica cichnie, radio trzeszczy i proszę, jest.',
  },
  squad: {
    title: 'Postaw na przeczucie',
    says: 'Wbij pinezkę tam, gdzie twoim zdaniem siedzi Mister X. Ekipa ją zobaczy, a AI ma własne teorie.',
  },
  hunted: {
    title: 'Albo niech gonią ciebie',
    says: 'Zagraj Misterem X. Serce wali, sieć się zaciska, a niebieskie światła omiatają ulicę.',
  },
  ahead: {
    title: 'Bądź o krok przed nimi',
    says: 'Zobacz, co detektywi już o tobie wiedzą. Potem sprawdź, dokąd prowadzi każda droga.',
  },
  card: {
    title: 'Zostaw im liścik',
    says: 'Połóż wizytówkę na przystanku, z którego właśnie znikasz. Przy odrobinie szczęścia znajdzie ją detektyw.',
  },
  friends: {
    title: 'Znajomi, AI albo wszyscy',
    says: 'Zaproś jedną osobę albo pięć. Na wolnych miejscach gra AI, a gdy ktoś wchodzi, grzecznie wstaje.',
  },
  paper: {
    title: 'Traf na pierwszą stronę',
    says: 'Po każdym pościgu jest film z ucieczki, a zaraz potem gazeta, w której piszą o tobie.',
  },
  daily: {
    title: 'Codziennie nowa sprawa',
    says: 'Jeden trop i trzy naloty, takie same dla wszystkich. Potem porównaj wynik ze znajomymi.',
  },
  career: {
    title: 'Zrób karierę. Obojętnie którą',
    says: 'Od posterunkowego do szefa Scotland Yardu albo od kieszonkowca do Ducha Londynu.',
  },
};

const walk: Wording['tour']['walk'] = {
  kicker: 'Wycieczka',
  title: 'Chodź na spacer',
  about: 'Trzy przejazdy, cztery słynne miejsca i jeden zbieg. Jakieś dwie minuty.',
  begin: 'Ruszamy',
  pictures: 'Wolę obrazki',
  guide: 'Twój przewodnik',
  touch: {
    look: 'Przesuń palcem, żeby się rozejrzeć. Widzisz Big Bena?',
    walk: 'Przesuń drążek w górę, by iść. Dalej, by biec.',
    taxi: 'Idź za złotym znakiem lub dotknij przycisku taksówki.',
    bus: 'Idź za znakiem lub dotknij przycisku autobusu.',
    underground: 'Idź za znakiem lub dotknij przycisku metra.',
    map: 'Otwórz mapę i znajdź trop Mister X.',
    out: 'Użyj drążka, by wyjść przez oznaczone drzwi.',
  },
  steps: {
    look: {
      title: 'Witaj w Westminsterze',
      says: 'Rusz myszą i rozejrzyj się. Big Ben uwielbia, gdy ktoś go podziwia.',
    },
    walk: { title: 'Rozprostuj nogi', says: 'Chodź strzałkami albo klawiszami W A S D. Przytrzymaj Shift, żeby biec.' },
    taxi: { title: 'Weź taksówkę', says: 'Idź za złotym znacznikiem do swojej taksówki. Spójrz na nią i naciśnij E.' },
    bus: {
      title: 'Pora na autobus',
      says: 'Idź za znacznikiem, wsiądź z tyłu i naciśnij E. Dziś nikt nie sprawdza biletów.',
    },
    underground: {
      title: 'Zjeżdżamy pod ziemię',
      says: 'Idź za znacznikiem na stację i naciśnij E. Na schodach stój po prawej.',
    },
    map: { title: 'Czas pomyśleć', says: 'Każdy przejazd zbliża cię do Mistera X. Naciśnij Tab, żeby otworzyć mapę.' },
    lamps: { title: 'No to gdzie on jest?', says: 'Naciśnij świecący przycisk „Gdzie jest Mister X?”.' },
    end: {
      title: 'Jest pod jedną z nich',
      says: 'Każda latarnia to przystanek, na którym może być. Wiesz już tyle, co cały Yard.',
    },
  },
  riding: {
    taxi: { title: 'Rozsiądź się', says: 'Popatrz przez okno. Spieszysz się? Spacja pomija każdy przejazd.' },
    bus: { title: 'Pospaceruj', says: 'W trakcie jazdy też można. C pozwala kucnąć, a Z lepiej się przyjrzeć.' },
    underground: { title: 'Proszę wsiadać', says: 'Wsiądź do pociągu i pospaceruj po wagonie. F włącza latarkę.' },
  },
  out: { title: 'Jesteśmy na miejscu', says: 'Drzwi są otwarte. Wyjdź, a znacznik pokaże ci drogę.' },
  early: { title: 'To jest mapa', says: 'Dojdziemy i do niej. Przewodnik czeka na ulicy.' },
  skip: 'Pomiń ten krok',
  leave: 'Zakończ',
  wander: 'Spaceruj dalej',
  wrongRide: (to) => `Nie tędy. Ty jedziesz ${placeForms(to).to}.`,
  away: (metres) => `${metres} m`,
};

export const tour: Wording['tour'] = {
  tab: 'Rzut oka na Scotland Yard',
  label: 'Wycieczka po grze',
  scenes,
  walk,
  waking: 'Budzimy Scotland Yard. Zaraz twoja gra…',
  ready: 'Twoja gra jest gotowa',
  over: 'Miasto czeka',
  previous: 'Wstecz',
  next: 'Dalej',
  pause: 'Pauza',
  carryOn: 'Wznów',
  playNow: 'Zagraj teraz',
  close: 'Zamknij',
  toMenu: 'Wróć do menu',
  startPlaying: 'Zacznij grać',
  firstCase: 'Weź swoją pierwszą sprawę',
  today: 'Sprawa dnia',
  onFoot: 'Idź na spacer',
};

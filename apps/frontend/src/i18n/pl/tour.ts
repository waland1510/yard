import type { Wording } from '../wording';
import { count } from './numbers';
import { places } from './places';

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

export const tour: Wording['tour'] = {
  tab: 'Rzut oka na Scotland Yard',
  label: 'Wycieczka po grze',
  scenes,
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
};

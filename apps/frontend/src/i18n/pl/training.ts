import type { Wording } from '../wording';

export const training: Wording['training'] = {
  title: 'Twoja pierwsza sprawa',
  home: 'Scotland Yard',
  sound: {
    on: 'Dźwięk wł.',
    off: 'Dźwięk wył.',
  },
  skip: 'Pomiń szkolenie',
  skipScene: 'Pomiń scenę',
  chief: 'Nadinspektor Mudge',
  you: 'Ty',
  stamp: 'Capnięty',
  chase: {
    title: 'Pościg',
    line: 'Mister X wsiada do czarnej taksówki. Jeden bilet to jeden przystanek. Ruszamy!',
    action: 'Jedź za nim taksówką',
  },
  clue: {
    title: 'Trop',
    line: 'Wsiadł do taksówki przy Westminster. Każda czerwona latarnia to możliwa kryjówka. Sprawdźmy dwie.',
    action: 'Wyślij ekipę',
  },
  searching: 'Dwoje detektywów już w drodze…',
  oneClear: 'Jedna ulica pusta. Zostały dwie latarnie.',
  arrest: {
    title: 'Aresztowanie',
    line: 'Obie ulice puste. Został pałac Buckingham. Tylko jeden przystanek taksówką!',
    action: 'Złap Mistera X',
  },
  ending: {
    title: 'No i go masz!',
    says: 'Tuż przed pałacem. Strażnicy nawet nie mrugnęli.',
    detective: {
      name: 'Zagraj naprawdę',
      about: '12 rund przeciwko mniej sprytnemu Misterowi X',
      busy: 'Wzywamy ekipę…',
    },
    fugitive: {
      name: 'Zagraj Misterem X',
      about: 'Goni cię pięciu detektywów',
      busy: 'Pakujemy przebranie…',
    },
    refused: 'Yard nie może otworzyć twojej sprawy. Spróbuj ponownie.',
    again: 'Zagraj jeszcze raz',
    toTitle: 'Strona startowa',
    back: 'Wstecz',
    tips: 'Pokaż wskazówki w pierwszej grze',
  },
  tips: [
    'Wybierz drogę ze swojego przystanku. Każdy przejazd kosztuje jeden odpowiedni bilet.',
    'Gdy Mister X się pokaże, spróbuj odciąć mu drogę.',
    'Na mapie wybierz „Gdzie jest Mister X?”, żeby zobaczyć możliwe przystanki.',
  ],
  invitation: {
    newcomer: {
      name: 'Pierwszy raz? Weź pierwszą sprawę',
      about: 'Trzy ruchy, jedno aresztowanie',
    },
    again: 'Powtórz sprawę szkoleniową',
  },
};

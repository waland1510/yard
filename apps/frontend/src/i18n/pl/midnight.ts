import type { Wording } from '../wording';
export const midnight: Wording['midnight'] = {
  campaign: 'Kampania',
  title: 'Spisek o północy',
  chapter: 'Rozdział',
  objective: 'Zadanie',
  evidence: 'Dowód',
  start: 'Rozpocznij misję',
  replay: 'Powtórz rozdział',
  next: 'Następny rozdział',
  retry: 'Spróbuj ponownie',
  solved: 'Sprawa zamknięta',
  secured: 'Zdobyto dowód',
  failed: 'Misja nieudana',
  exceeded: 'Przekroczono limit biletów',
  late: 'Czas minął',
  back: 'Wróć do menu',
  locked: 'Zablokowane',
  rewards: 'Nagrody',
  undercover: 'Pod przykrywką',
  pin1: 'Latarnik',
  pin1Goal: 'Ukończ rozdział 2 kampanii Spisek o północy.',
  pin2: 'Nocna straż',
  pin2Goal: 'Ukończ rozdział 5 kampanii Spisek o północy.',
  open: 'Otwórz garderobę',
  detective: 'Twoja drużyna musi złapać Mr. X.',
  escape: 'Ucieknij jako Mr. X.',
  coat: {
    name: 'Zegarmistrz',
    line: 'Granatowy płaszcz i zegarek, który nigdy nie wybija północy.',
    how: 'Ukończ kampanię Spisek o północy.',
  },
  chapters: [
    {
      name: 'Ostatnia przesyłka',
      brief:
        'Konduktor wysiada z pociągu z Edynburga z pustą teczką. W skradzionej kopercie są trasy jutrzejszych patroli. Znajdź kuriera, zanim je sprzeda.',
      limit: '',
      clue: 'Podarty kwit. Ktoś zaznaczył na czerwono skrytkę 13.',
    },
    {
      name: 'Trzynasty klucz',
      brief: 'W skrytce dzwoni telefon. „Voss obserwuje każdy peron”. Odbierz na górze i zostań na powierzchni.',
      limit: 'Nie korzystaj z metra.',
      clue: 'Mosiężny klucz z nazwą kina na Piccadilly.',
    },
    {
      name: 'Twarz w świetle',
      brief:
        'Klucz otwiera kabinę projekcyjną. Na ekranie inspektor Voss kopiuje plan patroli. Jego ludzie przeszukują nocne autobusy.',
      limit: 'Użyj najwyżej dwóch biletów autobusowych.',
      clue: 'Taśma filmowa. Na ostatniej klatce Voss wręcza płaszcz twojemu sobowtórowi.',
    },
    {
      name: 'W cudzej skórze',
      brief:
        'Włóż płaszcz sobowtóra. Tylko łączniczka zna twoją misję. Odciągnij pościg, a ona wyprowadzi kinooperatora z Waterloo.',
      limit: 'Nie wykonuj podwójnego ruchu.',
      clue: 'Zeznania kinooperatora. Voss chce opróżnić bank o północy.',
    },
    {
      name: 'Cichy skarbiec',
      brief: 'Wracasz do drużyny. W skarbcu coś tyka. Ślusarz ma drugą połowę mechanizmu. Schwytaj go na czas.',
      limit: 'Schwytaj go najpóźniej w rundzie 18.',
      clue: 'Tarcza bez wskazówek. Przewody prowadzą do centrali telefonicznej policji.',
    },
    {
      name: 'Cisza w eterze',
      brief:
        'Voss podsłuchuje centralę. Wróć pod przykrywkę i wynieś nagranie z Tower. Każdy tajny bilet naraża informatora.',
      limit: 'Użyj najwyżej jednego tajnego biletu, wliczając prom.',
      clue: 'Woskowy wałek. Twój głos wysyła wszystkie patrole do Westminsteru.',
    },
    {
      name: 'Fałszywy alarm',
      brief:
        'Głos to montaż. Voss wysyła przynętę do parlamentu i ładuje złoto. Twoi taksówkarze znikają jeden po drugim.',
      limit: 'Użyj najwyżej pięciu biletów na taksówkę.',
      clue: 'List przewozowy. Z ostatnim uderzeniem zegara barka odpływa spod Tower Bridge.',
    },
    {
      name: 'Za minutę północ',
      brief:
        'Most się podnosi. Voss ma złoto i fałszywy rozkaz z twoim podpisem. Schwytaj go żywego, zanim odpłynie barka.',
      limit: '',
      clue: 'Podpisane zeznanie. Wybija północ, a złoto wraca do skarbca. O świcie konduktor odzyskuje teczkę.',
    },
  ],
};

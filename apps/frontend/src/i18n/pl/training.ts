import * as at from '../../core/landmark-nodes';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { eitherOf } from './numbers';
import { boardForms, whereOnTheBoard } from './places';
import { ticket } from './tickets';

type Training = Wording['training'];

const briefing: Training['briefing'] = {
  taxi: {
    says: 'Stoisz na Baker Street. Nie, tego pana z fajką nie ma w domu. Mister X jest gdzieś w mieście, a my nie mamy pojęcia gdzie.',
    task: 'Pojedź taksówką na przystanek z zieloną obwódką. To przystanek autobusowy.',
  },
  tip: {
    says: 'Rozrzuca bilety, gdzie popadnie. Bałaganiarz. Najpierw taksówka, potem metro. Czyli jest teraz na stacji metra.',
    task: 'Stacje metra mają czerwoną obwódkę. Który donos może być o nim?',
  },
  bus: {
    says: 'Nigdy nie ufaj jednemu świadkowi. Czerwone latarnie pokazują, gdzie może być. I bez chichotów mi tam.',
    task: 'Pojedź autobusem na przystanek z latarnią.',
  },
  tube: {
    says: 'King’s Cross! Co kilka rund musi pokazać twarz. Za nim!',
    task: 'Pojedź metrem na przystanek tuż obok niego.',
  },
  secret: {
    says: 'Tajny bilet. Taksówka, autobus czy metro? Nie powie. Więc latarnia pali się na końcu każdej drogi z King’s Cross.',
    task: 'Stań na przystanku z latarnią. Albo on tam jest, albo latarnia gaśnie.',
  },
  arrest: {
    says: 'Metro! Tylko dwie latarnie stały przy stacji, a obie linie wracają na King’s Cross. Pewnie zapomniał parasola.',
    task: 'Została jedna latarnia. Bierz go!',
  },
};

const praise: Training['praise'] = {
  taxi: 'Ślicznie. Jeden ruch, jeden bilet. Paragon proszę zachować.',
  tip: 'Możliwe, że to on. Tyle że tu też. I tu. I tu.',
  bus: 'Tu go nie ma, więc latarnia gaśnie. I to się nazywa praca detektywa.',
  tube: 'Uwaga na odstęp. I na gołębie.',
  secret: 'Tu też go nie ma. Dobbs, Pike, zgasić mi parę latarni!',
  arrest: 'Ręce tak, żebym je widział!',
};

const tipOffs: Training['tipOffs'] = {
  [at.CAMDEN_MARKET]: {
    report: 'Facet kłóci się z gołębiem',
    nudge: 'Obwódka zielona, nie czerwona, więc metra tam nie ma. Zostaw pana i gołębia w spokoju.',
  },
  [at.PICCADILLY_CIRCUS]: { report: 'Ciemne okulary. O północy', nudge: '' },
  [at.BUCKINGHAM_PALACE]: {
    report: 'Gwardzista mrugnął',
    nudge: 'Pałac nie ma czerwonej obwódki, więc metra tam nie ma. A gwardzista też człowiek, mrugnąć może.',
  },
};

const ONLY_LAMP = 'Nie w tę stronę! Do zapalonej latarni. Jest tylko jedna.';

const wrongRide: Training['wrongRide'] = {
  taxi: {
    bus: 'To autobus. Na autobusy przyjdzie pora. Teraz cienka żółta droga.',
    underground: 'To metro. Najpierw naucz się chodzić, potem zejdziesz do podziemia. Cienka żółta droga.',
  },
  bus: {
    taxi: 'Znowu taksówka? A kto za to płaci? Ja. Tym razem zielona droga.',
    underground: 'Metra tu nie ma. Zielona droga, proszę.',
  },
  tube: {
    taxi: 'Taksówką? Zanim dojedziesz, on będzie na emeryturze. Gruba czerwona linia.',
    bus: 'Autobusem? On już będzie w Brazylii. Gruba czerwona linia.',
  },
  secret: { underground: 'Spokojnie, to na drugim końcu miasta. Wystarczy taksówka albo autobus.' },
  arrest: { taxi: ONLY_LAMP, underground: ONLY_LAMP },
};

const wrongStop: Training['wrongStop'] = {
  taxi: {
    any: 'Nie ma zielonej obwódki, nie ma autobusu. Postoisz tam do wtorku.',
    at: {
      [at.CAMDEN_MARKET]:
        'Przystanek autobusowy, brawo. Tylko że te autobusy jadą nie w tę stronę. Spróbuj tego drugiego.',
    },
  },
  bus: {
    any: 'Ciemno tam jak w piwnicy. Wybierz przystanek z czerwoną latarnią.',
    at: { [at.BAKER_STREET]: 'Przecież dopiero co stamtąd jedziemy. Wybierz przystanek z czerwoną latarnią.' },
  },
  tube: {
    any: 'Tam tylko się od niego oddalisz. Klasyka u początkujących.',
    at: {
      [at.BAKER_STREET]: 'Dobrze kombinujesz, ale tam jedzie już Pike. Ty zajdź go z drugiej strony.',
      [at.MILE_END]: 'Tam tylko się od niego oddalisz. Wyśle ci pocztówkę.',
    },
  },
  secret: {
    any: 'Tam nie ma latarni. Aresztujesz co najwyżej żywopłot.',
    at: { [at.KINGS_CROSS]: 'Dopiero co wyszedł z King’s Cross. To jedyne miejsce, w którym go nie ma.' },
  },
  arrest: { any: ONLY_LAMP },
};

const hints: Training['hints'] = {
  taxi: 'Zakreśliłem ci przystanek 23.',
  bus: 'Zakreśliłem ci Oxford Circus.',
  tube: 'Zakreśliłem ci Piccadilly Circus.',
  secret: 'Zakreśliłem ci przystanek 78.',
  arrest: 'Zakreśliłem ci King’s Cross.',
};

export const training: Training = {
  title: 'Twoja pierwsza sprawa',
  home: 'Scotland Yard',
  sound: { on: 'Dźwięk wł.', off: 'Dźwięk wył.' },
  radio: 'Policyjne radio',
  step: (number, of) => `Krok ${number} z ${of}`,
  start: 'Melduję się na służbie',
  skip: 'Pomiń szkolenie',
  chief: 'Nadinspektor Mudge',
  colleagues: { detective2: 'Dobbs', detective3: 'Pike' },
  welcome: 'Nowa twarz? Świetnie. Poprzednia wpadła do Tamizy. Mister X grasuje po Londynie, a ty go przymkniesz.',
  briefing,
  praise,
  tipOffs,
  wrongRide,
  wrongStop,
  tooFar: [
    'Jednym ruchem tam nie dojedziesz. Wybierz drogę, która zaczyna się tam, gdzie stoisz.',
    'Ambitnie. Ale jedna droga na ruch, jak u wszystkich.',
    'Stąd żadna droga tam nie prowadzi. Wiem, co mówię. Na każdej już się zgubiłem.',
  ],
  alreadyThere: 'Już tu stoisz. Znakomita robota.',
  taken: 'Jeden detektyw na przystanek. We dwóch zaraz się kłócą.',
  hints,
  sighted: 'Widziano Mistera X',
  hisTickets: 'Bilety Mistera X',
  surfaces: 'Ujawnienie',
  yourTickets: 'Twoje bilety',
  stamp: 'Capnięty',
  map: {
    label: (here, lit) => `Mapa nocnego Londynu, zapalone latarnie: ${lit}. Stoisz ${whereOnTheBoard(here)}`,
    stop: (rides, stop, lit) =>
      `${capital(eitherOf(rides.map((ride) => ticket('classic', ride).nom)))} ${boardForms(stop).to}${lit ? ', latarnia zapalona' : ''}`,
    you: 'Ty',
  },
  ending: {
    title: 'No i go masz!',
    says: 'Aresztowanie na King’s Cross, dojazd autobusem. Nieźle, żółtodziobie. Już wszystkim mówię, kto cię wyszkolił. Ja.',
    detective: {
      name: 'Zagraj naprawdę',
      about: 'Jako detektyw, przeciwko sprytniejszemu Misterowi X',
      busy: 'Wzywamy ekipę…',
    },
    fugitive: { name: 'Zagraj Misterem X', about: 'Goni cię pięciu detektywów', busy: 'Pakujemy przebranie…' },
    refused: 'Yard nie może otworzyć twojej sprawy. Spróbuj ponownie.',
    again: 'Zagraj jeszcze raz',
    toTitle: 'Strona startowa',
    back: 'Wstecz',
  },
  invitation: {
    newcomer: { name: 'Pierwszy raz? Weź pierwszą sprawę', about: 'Dwie minuty, jedno aresztowanie' },
    again: 'Powtórz sprawę szkoleniową',
  },
};

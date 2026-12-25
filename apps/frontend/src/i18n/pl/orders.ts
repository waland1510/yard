import type { OrderSide } from '../../core/weekly-orders';
import type { Wording } from '../wording';
import { form } from './numbers';

const jobs: Wording['orders']['jobs'] = {
  'smile-please': {
    name: 'Uśmiech, proszę',
    task: 'Daj się zobaczyć w Westminsterze i mimo to ucieknij.',
    praise: 'Pod samym parlamentem! Tam oczywiście nikt niczego nie zauważył.',
  },
  'nothing-to-declare': {
    name: 'Nic do oclenia',
    task: 'Ucieknij, nie używając ani jednego tajnego biletu.',
    praise: 'Ani jednego tajnego biletu? Nie sądziłem, że cię na to stać. Martwi mnie to.',
  },
  'now-you-see-me': {
    name: 'Teraz mnie widzisz',
    task: 'Zacznij podwójny ruch w rundzie, w której cię widać, i ucieknij.',
    praise: 'Już cię miałem. Mrugnąłem. Drugi raz nie mrugnę.',
  },
  'yours-sincerely': {
    name: 'Z poważaniem',
    task: 'Zostaw wszystkie trzy wizytówki i niech dwie z nich ktoś znajdzie.',
    praise: 'Dwie wizytówki na moim biurku przed obiadem. Charakter pisma piękny. Charakter gorszy.',
  },
  'one-at-a-time': {
    name: 'Po kolei',
    task: 'Ucieknij, nie używając podwójnego ruchu.',
    praise: 'Krok po kroku, jak dżentelmen. Dżentelmen, którego aresztuję.',
  },
  'scene-of-the-crime': {
    name: 'Miejsce zbrodni',
    task: 'Wróć na przystanek, na którym cię widziano, i mimo to ucieknij.',
    praise: 'Zawsze wracają na miejsce zbrodni. Mówię to od lat. Akurat byłem na obiedzie.',
  },
  'sea-legs': {
    name: 'Wilk morski',
    task: 'W jednej grze dwa razy popłyń promem.',
    praise: 'Dwa razy przez Tamizę. Mnie mdli nawet w wannie.',
  },
  'who-goes-there': {
    name: 'Stój, kto idzie?',
    task: 'W pełnej grze użyj tajnych biletów w trzech ruchach z rzędu i ucieknij.',
    praise: 'Trzy tajne bilety z rzędu. Moja mapa to teraz jeden wielki znak zapytania.',
  },
  'the-full-set': {
    name: 'Komplet',
    task: 'W jednej grze przejedź się taksówką, autobusem, metrem i promem, a potem ucieknij.',
    praise: 'Taksówka, autobus, metro i prom. Zabrakło tylko hulajnogi.',
  },
  'one-for-the-album': {
    name: 'Zdjęcie do albumu',
    task: 'Daj się zobaczyć w dwóch różnych słynnych miejscach i mimo to ucieknij.',
    praise: 'Śliczne zdjęcia z wakacji. Na te z więzienia też czekam.',
  },
  'afternoon-tea': {
    name: 'Popołudniowa herbatka',
    task: 'W jednej grze zatrzymaj się pod Pałacem Buckingham i na Baker Street, a potem ucieknij.',
    praise: 'Herbata w pałacu, ciasteczko pod 221B. Mnie oczywiście nikt nie zaprosił.',
  },
  'no-buses-tonight': {
    name: 'Autobus nie przyjedzie',
    task: 'Wygraj dzięki aresztowaniu na przystanku autobusowym.',
    praise: 'Capnięty na przystanku. Na autobus czekał dwadzieścia minut. Na nas krócej.',
  },
  'the-stakeout': {
    name: 'Zasadzka',
    task: 'Bądź na stacji metra przy każdym ujawnieniu i wygraj.',
    praise: 'Za każdym razem na stacji. To nie szczęście. To termos i ciepłe kalesony.',
  },
  'report-to-the-yard': {
    name: 'Zgłosić się w Yardzie',
    task: 'Zajrzyj podczas pościgu do Westminsteru i wygraj.',
    praise: 'Miło, że ktoś wpada z wizytą. Razem z tobą wyszły moje ciastka. Porozmawiamy o tym.',
  },
  'in-his-footsteps': {
    name: 'Jego śladem',
    task: 'Stań na dwóch przystankach, na których Mister X już był, i wygraj.',
    praise: 'Krok w krok za nim. Mnie kolana bolą od samego słuchania.',
  },
  'no-third-photograph': {
    name: 'Do trzech zdjęć sztuka',
    task: 'Wygraj, zanim Mister X ujawni się po raz trzeci.',
    praise: 'Złapany przed trzecim zdjęciem. Gazety są wściekłe.',
  },
  'fresh-ground': {
    name: 'Nieprzetarte szlaki',
    task: 'Wygraj, nie zatrzymując się dwa razy na tym samym przystanku.',
    praise: 'Nigdy dwa razy w tym samym miejscu. Twój poprzednik tydzień krążył po Holborn.',
  },
  'exact-change': {
    name: 'Odliczona kwota',
    task: 'Wygraj, a ostatni kurs zrób autobusem.',
    praise: 'Na aresztowanie przyjeżdżasz linią 24. Pierwszy raz w historii była punktualnie.',
  },
  'going-underground': {
    name: 'Zejście do podziemia',
    task: 'Trzy razy pojedź metrem i wygraj.',
    praise: 'Trzy kursy metrem. Pachniesz klockami hamulcowymi i zwycięstwem.',
  },
  'nowhere-to-run': {
    name: 'Ani kroku dalej',
    task: 'Wygraj, gdy drugi detektyw jest tylko o jeden przystanek dalej.',
    praise: 'Jeden łapie, drugi trzyma mu płaszcz. To się nazywa praca zespołowa.',
  },
  'skates-on': {
    name: 'Łyżwy na nogi',
    task: 'Zajrzyj na lodowisko w Somerset House i wygraj.',
    praise: 'Podobno potrójny obrót. Ja byłem raz. Musieli wezwać dźwig.',
  },
  'fresh-air': {
    name: 'Świeże powietrze',
    task: 'Wygraj, nie jeżdżąc metrem.',
    praise: 'Ani razu metrem. To pewnie widać było niebo. I jakie jest?',
  },
  'they-come-in-threes': {
    name: 'Autobusy chodzą trójkami',
    task: 'Złap trzy autobusy z rzędu i wygraj.',
    praise: 'Trzy autobusy, jeden po drugim. Ja na jeden czekam od marca.',
  },
  'out-of-this-world': {
    name: 'Nie z tego świata',
    task: 'Wygraj grę w świecie Harry’ego Pottera albo Barbie.',
    praise: 'To już poza moją jurysdykcją. Będę musiał wypełnić różowy formularz.',
  },
  'camera-shy': {
    name: 'Bez zdjęć, proszę',
    task: 'Wygraj, nie zatrzymując się w ani jednym słynnym miejscu.',
    praise: 'Cały Londyn i ani jednej pocztówki. Moja siostra się załamie.',
  },
  'a-bit-of-everything': {
    name: 'Wszystkiego po trochu',
    task: 'W trzech kolejnych ruchach pojedź taksówką, autobusem i metrem, i wygraj.',
    praise: 'Taksówka, autobus, metro, raz, dwa, trzy. Twoje rozliczenie delegacji to dzieło sztuki.',
  },
  'table-for-one': {
    name: 'Stolik dla jednej osoby',
    task: 'Zajrzyj do Chinatown na pierożki i wygraj.',
    praise: 'Dostałem od ciebie jednego pierożka. Wpisałem go do dowodów. Dowód zjadłem.',
  },
  'missed-the-bus': {
    name: 'Autobus uciekł',
    task: 'Wygraj, ani razu nie wsiadając do autobusu.',
    praise: 'Ani jednego autobusu. Kierowcy piszą do mnie listy. Tęsknią.',
  },
  'the-scenic-route': {
    name: 'Trasa widokowa',
    task: 'Zatrzymaj się w czterech różnych słynnych miejscach i wygraj.',
    praise: 'Cztery zabytki i wygrana. Wysłałem cię do pracy, a nie na kolonie.',
  },
  elementary: {
    name: 'To elementarne',
    task: 'Zajrzyj na Baker Street i wygraj.',
    praise: 'Prosisz o pomoc pod 221B? O 221B się tu nie mówi.',
  },
};

const openings: Wording['orders']['openings'] = [
  'Trzy zadania na ten tydzień. Przeczytać, wykonać, list zjeść. Kazałem go wydrukować na opłatku.',
  'W moim gabinecie są przecieki, więc rozkazy idą pocztą. Trzy sztuki. To brązowe kółko to herbata.',
  'Mister X coś knuje. Ty też, gdyby ktoś pytał. Oto co.',
  'Szef Yardu chce wyników. Ja chcę kanapkę. Ty zajmij się wynikami.',
  'Gołąbek zgłosił cię na ochotnika. Pokazał palcem i uciekł.',
  'Wszyscy w Yardzie dostali te same trzy rozkazy. Do tego miejsca doczytasz tylko ty.',
  'List zalakowałem, żeby otworzył go tylko wyszkolony detektyw. Gratulacje.',
  'Nowy tydzień, nowe rozkazy. Stare leżą za kaloryferem, jeśli kogoś interesują.',
];

const postscripts: Wording['orders']['postscripts'] = [
  'PS Tak, w jednym z nich grasz Misterem X. Chcesz złapać szczura, myśl jak szczur. Uwaga na kanały.',
  'PS Nie karmić gołębia na moim parapecie. Pracuje pod przykrywką.',
  'PS Jak wpadniesz, to się nie znamy. Jak wygrasz, to wszystkiego nauczyłem cię ja.',
  'PS Druczek mówi, że to niezgodne z przepisami. Druczek mówi to samo o schodach.',
  'PS Zrób wszystkie trzy, a przybiję pieczęć. To dobra pieczęć. Kosztowała majątek.',
];

const signOffs: Wording['orders']['signOffs'] = [
  'Wszystkie trzy? W tydzień? Powiedziałem już wszystkim, że to był mój pomysł.',
  'Trzy na trzy. Aż wstałem z krzesła. Potem usiadłem.',
  'Cały list wykonany. Oto moja pieczęć. Nie kłaść na kaloryferze.',
  'Wszystko się zgadza. Może i uroniłem łzę. Straszny tu kurz.',
];

const addressed: Wording['orders']['addressed'] = {
  fugitive: 'Jako Mister X',
  detective: 'Jako detektyw',
  either: 'Po dowolnej stronie',
};

const seals: Wording['orders']['seals'] = {
  umbrella: 'Parasol',
  bowler: 'Melonik',
  teapot: 'Imbryk',
  magnifier: 'Lupa',
  pigeon: 'Gołąb',
  whistle: 'Gwizdek',
  key: 'Wytrych',
  helmet: 'Hełm policjanta',
};

function dates(from: Date, to: Date): string {
  const full = (date: Date) => date.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  return from.getUTCMonth() === to.getUTCMonth() ? `${from.getUTCDate()}–${full(to)}` : `${full(from)} – ${full(to)}`;
}

const share: Wording['orders']['share'] = {
  title: (week, count) => `Zalakowane rozkazy, tydzień ${week}: wykonane ${count} z ${count} 🏅`,
  dare: 'A ty umiesz słuchać rozkazów?',
};

const envelope: Wording['orders']['envelope'] = {
  name: 'Zalakowane rozkazy',
  fresh: 'Nowe w tym tygodniu',
  progress: (done, of) => `Wykonane: ${done} z ${of}`,
  complete: 'Wszystkie wykonane',
  breakSeal: 'Złam pieczęć',
  later: 'Zostaw na później',
};

const playAs: Record<OrderSide, string> = {
  fugitive: 'Zagraj Misterem X',
  detective: 'Zagraj detektywem',
  either: 'Zagraj po dowolnej stronie',
};

function daysLeft(days: number, complete: boolean): string {
  if (complete) return days === 1 ? 'Nowe rozkazy jutro' : `Nowe rozkazy za ${days} dni`;
  return days === 1 ? 'Ostatni dzień' : `${form(days, { few: 'Zostały', other: 'Zostało' })} ${days} dni`;
}

const letter: Wording['orders']['letter'] = {
  from: 'Od nadinspektora Mudge’a',
  title: 'Twoje rozkazy',
  week: (week, during) => `Tydzień ${week}: ${during}`,
  close: 'Odłóż list',
  done: 'Zrobione',
  play: 'Zagraj',
  playLabel: (side, order) => `${playAs[side]}: ${order}`,
  earned: (seal) => ({ before: 'Nowa pieczęć: ', strong: seals[seal], after: '. Leży już w twoich aktach.' }),
  signature: 'Mudge',
  daysLeft,
};

const shelf: Wording['orders']['shelf'] = {
  title: (count) => `Pieczęcie Mudge’a: ${count}`,
  waiting: 'Wykonaj trzy rozkazy z tego tygodnia, a będzie twoja.',
  week: (week) => `Tydzień ${week}`,
};

export const orders: Wording['orders'] = {
  jobs,
  openings,
  postscripts,
  signOffs,
  addressed,
  seals,
  dates,
  share,
  envelope,
  letter,
  shelf,
};

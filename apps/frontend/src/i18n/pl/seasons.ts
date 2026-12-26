import type { Wording } from '../wording';

const missions: Wording['seasons']['missions'] = {
  winter: {
    classic: {
      name: 'Miasto w światełkach',
      task: 'W jednej grze zobacz światełka na Trafalgar Square i na Oxford Circus, a potem wygraj.',
      praise: 'Cztery tysiące lampek. Zaparkowałem pod tą jedną, która nie świeci.',
    },
    toronto: {
      name: 'Łyżwy we własnym zakresie',
      task: 'W jednej grze zatrzymaj się na Nathan Phillips Square i na St. Lawrence Market, a potem wygraj.',
      praise: 'Łyżwy i ciepła kanapka. To już cała zima. Reszta to odśnieżanie.',
    },
  },
  spring: {
    classic: {
      name: 'Sezon na pyłki',
      task: 'W jednej grze zatrzymaj się w Regent’s Parku i w Notting Hill, a potem wygraj.',
      praise: 'Kwiaty od jednego końca miasta do drugiego. Kichałem na każdym przystanku.',
    },
    toronto: {
      name: 'Pełny rozkwit',
      task: 'Zatrzymaj się podczas gry w High Parku i wygraj.',
      praise: 'Wiśnie jeszcze kwitły? Ja się spóźniam o jeden dzień. Co roku. Od 1974.',
    },
  },
  summer: {
    classic: {
      name: 'Truskawki ze śmietaną',
      task: 'W jednej grze zatrzymaj się w Covent Garden i w Hyde Parku, a potem wygraj.',
      praise: 'Truskawki w Covent Garden, leżak w Hyde Parku. Ja zjadłem bułkę z serem w samochodzie.',
    },
    toronto: {
      name: 'Sezon na remonty',
      task: 'Wygraj bez ani jednego przejazdu metrem. I tak jest zamknięte.',
      praise: 'Ani razu metrem. I wyszło szybciej. Tylko im tego nie mów.',
    },
  },
  autumn: {
    classic: {
      name: 'Spacer z duchami',
      task: 'W jednej grze zatrzymaj się na Tower Hill i pod Katedrą św. Pawła, a potem wygraj.',
      praise: 'Dwa nawiedzone przystanki przed północą. Przewodnik zgubił trzech turystów. Mówi, że to normalne.',
    },
    toronto: {
      name: 'Zapasy na zimę',
      task: 'W jednej grze zatrzymaj się na Kensington Market i na St. Lawrence Market, a potem wygraj.',
      praise: 'Oba targi przed pierwszym śniegiem. To już nie zakupy. To sen zimowy.',
    },
  },
};

const names: Wording['seasons']['names'] = {
  winter: 'Zima',
  spring: 'Wiosna',
  summer: 'Lato',
  autumn: 'Jesień',
};

const seals: Wording['seasons']['seals'] = {
  winter: 'Śnieżynka',
  spring: 'Kwiat wiśni',
  summer: 'Słońce',
  autumn: 'Liść klonu',
};

const headings: Wording['seasons']['headings'] = {
  winter: 'Zima już jest',
  spring: 'Wiosna już jest',
  summer: 'Lato już jest',
  autumn: 'Jesień już jest',
};

const intros: Wording['seasons']['intros'] = {
  winter: 'W Londynie i Toronto pada śnieg.',
  spring: 'Londyn i Toronto całe w kwiatach.',
  summer: 'W Londynie i Toronto ciepło. Lody nie będą czekać.',
  autumn: 'W Londynie i Toronto lecą liście.',
};

const card: Wording['seasons']['card'] = {
  gives: (outfit) => `Przebranie: ${outfit}`,
  both: 'Wykonaj obie, a pieczęć tej pory roku też będzie twoja.',
  done: 'Zrobione',
  play: 'Zagraj',
  playLabel: (mission) => `Zagraj: ${mission}`,
};

const news: Wording['seasons']['news'] = {
  label: 'Misja tej pory roku',
  earned: (seal) => `Nowa pieczęć: ${seal}. Leży już w twoich aktach.`,
  half: 'Jeszcze jedna misja w drugim mieście i pieczęć tej pory roku jest twoja.',
};

const shelf: Wording['seasons']['shelf'] = {
  title: (count) => `Pieczęcie pór roku: ${count}`,
  waiting: 'Wykonaj obie misje tej pory roku, żeby ją zdobyć.',
};

export const seasons: Wording['seasons'] = { missions, names, seals, headings, intros, card, news, shelf };

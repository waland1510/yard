import type { Wording } from '../wording';
import { places } from './places';

const scenes: Wording['tour']['scenes'] = {
  city: {
    title: 'Londres, la nuit',
    says: `${Object.keys(places.landmarks).length} lieux à traverser au pas de course, de Big Ben à minuit jusqu’à la baleine bleue du musée.`,
  },
  lamps: {
    title: 'Resserre le filet',
    says: 'Demande « Où est Mister X ? » : tous les arrêts possibles s’allument. Puis regarde-les s’éteindre.',
  },
  reveal: {
    title: 'Pris en flagrant délit',
    says: 'Cinq fois par partie, il doit se montrer. La rue se tait, la radio grésille, et le voilà.',
  },
  squad: {
    title: 'Suis ton flair',
    says: 'Épingle l’arrêt où tu crois qu’il se cache. Ton équipe le voit, et l’IA a aussi ses théories.',
  },
  hunted: {
    title: 'Ou change de camp',
    says: 'Joue Mister X. Ton cœur cogne quand l’équipe approche, et les gyrophares balaient la rue.',
  },
  ahead: {
    title: 'Garde une longueur d’avance',
    says: 'Vois ce que les détectives ont déjà deviné sur toi. Puis regarde où mène chaque route.',
  },
  card: {
    title: 'Laisse-leur un petit mot',
    says: 'Dépose une carte à l’arrêt que tu viens de quitter. Avec un peu de chance, un détective la trouve.',
  },
  friends: {
    title: 'Tes amis, l’IA ou les deux',
    says: 'Viens avec un ami ou avec cinq. L’IA joue les places libres, et rend la main à qui arrive.',
  },
  paper: {
    title: 'Fais la une',
    says: 'Chaque poursuite repasse en film, puis finit dans les journaux, avec ton nom dedans.',
  },
  daily: {
    title: 'Une nouvelle affaire par jour',
    says: 'Une piste et trois descentes, les mêmes pour tous. Ensuite, compare avec tes amis.',
  },
  career: {
    title: 'Fais-toi un nom',
    says: 'Passe d’Agent à Directeur du Yard, ou de Pickpocket à Fantôme de Londres.',
  },
};

export const tour: Wording['tour'] = {
  tab: 'Petit tour à Scotland Yard',
  label: 'Visite du jeu',
  scenes,
  waking: 'On réveille Scotland Yard. Ta partie est la prochaine…',
  ready: 'Ta partie est prête',
  over: 'La ville t’attend',
  previous: 'Précédent',
  next: 'Suivant',
  pause: 'Pause',
  carryOn: 'Reprendre',
  playNow: 'Jouer tout de suite',
  close: 'Fermer',
  toMenu: 'Retour au menu',
  startPlaying: 'Commencer à jouer',
  firstCase: 'Jouer ta première affaire',
  today: 'L’affaire du jour',
};

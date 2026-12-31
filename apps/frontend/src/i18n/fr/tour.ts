import type { Wording } from '../wording';
import { placeOf, places } from './places';

const scenes: Wording['tour']['scenes'] = {
  city: {
    title: 'Londres, la nuit',
    says: `${Object.keys(places.landmarks).length} lieux à traverser au pas de course, de Big Ben à minuit jusqu’à la baleine bleue du musée.`,
  },
  walk: {
    title: 'Arpente la ville',
    says: 'Marche dans les rues, saute dans un bus et promène-toi à bord, ou descends dans le métro.',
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

const walk: Wording['tour']['walk'] = {
  kicker: 'Visite guidée',
  title: 'Viens faire un tour',
  about: 'Trois trajets, quatre lieux célèbres et un fugitif. Deux minutes, à peu près.',
  begin: 'C’est parti',
  pictures: 'Juste les images',
  guide: 'Ton guide',
  touch: {
    look: 'Glisse le doigt pour regarder autour de toi. Tu vois Big Ben ?',
    walk: 'Pousse le joystick vers le haut pour avancer. Plus loin pour courir.',
    taxi: 'Suis le repère doré ou touche le bouton du taxi.',
    bus: 'Suis le repère ou touche le bouton du bus.',
    underground: 'Suis le repère ou touche le bouton du métro.',
    map: 'Ouvre le plan pour retrouver la trace de Mister X.',
    out: 'Utilise le joystick pour sortir par la porte indiquée.',
  },
  steps: {
    look: {
      title: 'Bienvenue à Westminster',
      says: 'Bouge la souris pour regarder autour de toi. Big Ben adore qu’on l’admire.',
    },
    walk: {
      title: 'Dégourdis-toi les jambes',
      says: 'Marche avec les flèches ou Z Q S D. Garde Maj enfoncée pour courir.',
    },
    taxi: { title: 'Prends le taxi', says: 'Suis le repère doré jusqu’à ton taxi. Regarde-le et appuie sur E.' },
    bus: {
      title: 'Au tour du bus',
      says: 'Suis le repère, monte à l’arrière et appuie sur E. Personne ne contrôle aujourd’hui.',
    },
    underground: {
      title: 'On descend',
      says: 'Suis le repère dans la station et appuie sur E. Serre à droite sur l’escalator.',
    },
    map: {
      title: 'L’heure de réfléchir',
      says: 'Chaque trajet te rapproche de Mister X. Appuie sur Tab pour ouvrir le plan.',
    },
    lamps: { title: 'Alors, où est-il ?', says: 'Appuie sur le bouton qui brille, « Où est Mister X ? ».' },
    end: {
      title: 'Il est sous l’une d’elles',
      says: 'Chaque lampe est un arrêt où il pourrait être. Tu en sais maintenant autant que le Yard.',
    },
  },
  riding: {
    taxi: {
      title: 'Installe-toi',
      says: 'Regarde par la fenêtre. Envie d’aller plus vite ? Espace passe n’importe quel trajet.',
    },
    bus: {
      title: 'Promène-toi',
      says: 'Tu peux marcher pendant qu’il roule. C pour t’accroupir, W pour voir de plus près.',
    },
    underground: {
      title: 'Attention à la marche',
      says: 'Monte dans la rame et promène-toi. F allume ta lampe de poche.',
    },
  },
  out: { title: 'On est arrivés', says: 'La porte est ouverte. Sors, et le repère te montrera le chemin.' },
  early: { title: 'Ça, c’est le plan', says: 'On y viendra. Ton guide t’attend dans la rue.' },
  skip: 'Passer l’étape',
  leave: 'Finir la visite',
  wander: 'Continuer à pied',
  wrongRide: (to) => `Pas celui-là. Le tien va ${placeOf(to).a}.`,
  away: (metres) => `${metres} m`,
};

export const tour: Wording['tour'] = {
  tab: 'Petit tour à Scotland Yard',
  label: 'Visite du jeu',
  scenes,
  walk,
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
  onFoot: 'Faire la visite à pied',
};

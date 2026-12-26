import type { Wording } from '../wording';

const missions: Wording['seasons']['missions'] = {
  winter: {
    classic: {
      name: 'Que la lumière soit',
      task: 'Voir les illuminations de Trafalgar Square et d’Oxford Circus dans la même partie, et gagner.',
      praise: 'Quatre mille ampoules. Je m’étais garé sous la seule qui était grillée.',
    },
    toronto: {
      name: 'Patins non fournis',
      task: 'Passer par Nathan Phillips Square et par le marché St. Lawrence dans la même partie, et gagner.',
      praise: 'Une glissade et un sandwich chaud. Voilà tout l’hiver. Le reste, c’est de la pelle.',
    },
  },
  spring: {
    classic: {
      name: 'Alerte au pollen',
      task: 'Passer par Regent’s Park et par Notting Hill dans la même partie, et gagner.',
      praise: 'Des fleurs d’un bout à l’autre de la ville. J’ai éternué à chaque arrêt.',
    },
    toronto: {
      name: 'En pleine floraison',
      task: 'Passer par High Park pendant la partie, et gagner.',
      praise: 'Tu as vu les cerisiers en fleurs ? Moi, je les rate d’un jour. Tous les ans. Depuis 1974.',
    },
  },
  summer: {
    classic: {
      name: 'Fraises à la crème',
      task: 'Passer par Covent Garden et par Hyde Park dans la même partie, et gagner.',
      praise: 'Des fraises à Covent Garden, un transat à Hyde Park. Moi, j’ai mangé un sandwich dans la voiture.',
    },
    toronto: {
      name: 'La saison des travaux',
      task: 'Gagner sans prendre le métro. De toute façon, il est fermé.',
      praise: 'Pas un seul trajet en métro. Et ç’a été plus rapide. Ne leur dis rien.',
    },
  },
  autumn: {
    classic: {
      name: 'La tournée des fantômes',
      task: 'Passer par Tower Hill et par la cathédrale Saint-Paul dans la même partie, et gagner.',
      praise: 'Deux arrêts hantés avant minuit. Le guide a perdu trois touristes. Il paraît que c’est normal.',
    },
    toronto: {
      name: 'Provisions pour l’hiver',
      task: 'Passer par Kensington Market et par le marché St. Lawrence dans la même partie, et gagner.',
      praise: 'Les deux marchés avant la neige. Ce ne sont plus des courses. C’est de l’hibernation.',
    },
  },
};

const names: Wording['seasons']['names'] = {
  winter: 'Hiver',
  spring: 'Printemps',
  summer: 'Été',
  autumn: 'Automne',
};

const seals: Wording['seasons']['seals'] = {
  winter: 'Le Flocon',
  spring: 'La Fleur de cerisier',
  summer: 'Le Soleil',
  autumn: 'La Feuille d’érable',
};

const headings: Wording['seasons']['headings'] = {
  winter: 'L’hiver est là',
  spring: 'Le printemps est là',
  summer: 'L’été est là',
  autumn: 'L’automne est là',
};

const intros: Wording['seasons']['intros'] = {
  winter: 'Il neige sur Londres et sur Toronto.',
  spring: 'Londres et Toronto sont en fleurs.',
  summer: 'Il fait chaud à Londres et à Toronto. La glace n’attendra pas.',
  autumn: 'Les feuilles tombent à Londres et à Toronto.',
};

const card: Wording['seasons']['card'] = {
  gives: (outfit) => `Déguisement : ${outfit}`,
  both: 'Remplis les deux, et le sceau de la saison est à toi aussi.',
  done: 'Fait',
  play: 'Jouer',
  playLabel: (mission) => `Jouer : ${mission}`,
};

const news: Wording['seasons']['news'] = {
  label: 'La mission de la saison',
  earned: (seal) => `Sceau obtenu : ${seal}. Il est classé au dossier.`,
  half: 'Plus qu’une mission, dans l’autre ville, et le sceau de la saison est à toi.',
};

const shelf: Wording['seasons']['shelf'] = {
  title: (count) => `Sceaux des saisons : ${count}`,
  waiting: 'Remplis les deux missions de la saison pour l’obtenir.',
};

export const seasons: Wording['seasons'] = { missions, names, seals, headings, intros, card, news, shelf };

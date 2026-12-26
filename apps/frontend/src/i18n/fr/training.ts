import type { Wording } from '../wording';

export const training: Wording['training'] = {
  title: 'Ta première affaire',
  home: 'Scotland Yard',
  sound: {
    on: 'Son activé',
    off: 'Son coupé',
  },
  skip: 'Passer l’entraînement',
  skipScene: 'Passer la scène',
  chief: 'Inspecteur principal Mudge',
  you: 'Toi',
  stamp: 'Coffré',
  chase: {
    title: 'La poursuite',
    line: 'Mister X monte dans ce taxi noir. Un ticket de taxi, un arrêt. En route !',
    action: 'Le suivre en taxi',
  },
  clue: {
    title: 'L’indice',
    line: 'Il a pris un taxi à Westminster. Chaque lampe rouge indique une cachette possible. Vérifions-en deux.',
    action: 'Envoyer la brigade',
  },
  searching: 'Deux agents en route…',
  oneClear: 'Une rue écartée. Encore deux lampes.',
  arrest: {
    title: 'L’arrestation',
    line: 'Personne dans ces deux rues. Reste le palais de Buckingham. Un arrêt en taxi !',
    action: 'Arrêter Mister X',
  },
  ending: {
    title: 'Tu l’as coffré !',
    says: 'Devant le palais. Les gardes n’ont même pas cligné des yeux.',
    detective: {
      name: 'Jouer pour de vrai',
      about: '12 manches contre un Mister X moins rusé',
      busy: 'J’appelle la brigade…',
    },
    fugitive: {
      name: 'Jouer Mister X',
      about: 'Cinq détectives à tes trousses',
      busy: 'Je prépare le déguisement…',
    },
    refused: 'Impossible d’ouvrir ton dossier. Réessaie.',
    again: 'Rejouer l’affaire',
    toTitle: 'Écran titre',
    back: 'Retour',
    tips: 'Des conseils pour ma première partie',
  },
  tips: [
    'Suis une ligne depuis ton arrêt. Il faut un ticket du bon type par trajet.',
    'Quand Mister X se montre, essaie de lui couper la route.',
    'Sur la carte, ouvre « Où est Mister X ? » pour voir les arrêts possibles.',
  ],
  invitation: {
    newcomer: {
      name: 'Tu débutes ? Résous ta première affaire',
      about: 'Trois actions, une arrestation',
    },
    again: 'Rejouer l’entraînement',
  },
};

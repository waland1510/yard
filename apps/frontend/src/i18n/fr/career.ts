import type { ThemeName } from '../../core/theme-registry';
import type { Wording } from '../wording';

const ranks: Wording['career']['ranks'] = {
  detective: [
    { title: 'Agent', remark: 'Équipement fourni : un sifflet et un plan.' },
    { title: 'Détective', remark: 'On lui confie un carnet. Et même un crayon.' },
    { title: 'Sergent-détective', remark: 'Fait le thé. Fait aussi les arrestations.' },
    { title: 'Inspecteur', remark: 'Un long manteau et une intuition.' },
    { title: 'Inspecteur principal', remark: 'Travaille en solitaire, à cinq.' },
    { title: 'Commissaire', remark: 'Plus grand bureau. Même thé froid.' },
    { title: 'Commissaire divisionnaire', remark: 'Dit « Bouclez les ponts », et on les boucle.' },
    { title: 'Directeur adjoint', remark: 'Sait où était chaque taxi hier soir.' },
    { title: 'Directeur du Yard', remark: 'Londres dort parce que toi, non.' },
  ],
  fugitive: [
    { title: 'Pickpocket', remark: 'Lit très bien l’heure. Sur ta montre.' },
    { title: 'Resquilleur', remark: 'Doit un penny au métro de Londres.' },
    { title: 'Monte-en-l’air', remark: 'Passe par les toits. Salue les chats.' },
    { title: 'Perceur de coffres', remark: 'Écoute aux portes. Surtout les blindées.' },
    { title: 'As de la cavale', remark: 'N’attend jamais la monnaie.' },
    { title: 'Roi du déguisement', remark: 'A peut-être collé cette affiche en personne.' },
    { title: 'Joaillier de la Couronne', remark: 'A pris les joyaux pour les astiquer.' },
    { title: 'Ennemi public nº\u00a01', remark: 'Ne pas approcher. De toute façon, personne n’y arrive.' },
    { title: 'Le Fantôme de Londres', remark: 'Toutes les photos sont floues. Toutes.' },
  ],
};

const themedTitles: Wording['career']['themedTitles'] = {
  'harry-potter': {
    detective: [
      'Préfet',
      'Élève Auror',
      'Auror',
      'Auror d’élite',
      'Terreur des mages noirs',
      'Chef des Aurors',
      'Chef de la Justice magique',
      'Sous-secrétaire d’État',
      'Ministre de la Magie',
    ],
    fugitive: [
      'Pique-baguette',
      'Chipe-balai',
      'As du trafic de potions',
      'Pilier des Embrumes',
      'Terreur de Gringotts',
      'Animagus clandestin',
      'Courant d’air d’Azkaban',
      'Indésirable nº\u00a01',
      'Le Fantôme des Embrumes',
    ],
  },
  barbie: {
    detective: [
      'Patrouille de plage',
      'Fin limier en herbe',
      'Superlimier',
      'Police du style',
      'Capitaine des indices',
      'Chef des paillettes',
      'Commando glamour',
      'Tête de la Maison de rêve',
      'Chef de tout',
    ],
    fugitive: [
      'Pique-assiette',
      'Chipe-lunettes',
      'Bandit à paillettes',
      'Terreur des dressings',
      'As du défilé-poursuite',
      'Reine du déguisement',
      'Croqueuse de diadèmes',
      'Fabuleuse nº\u00a01',
      'La Panthère pailletée',
    ],
  },
  'hunger-games': {
    detective: [
      'Tribut de la Moisson',
      'Recrue à l’entraînement',
      'Allié',
      'Tireur d’élite',
      'Vainqueur',
      'Mentor',
      'Chef d’escouade',
      'Commandant rebelle',
      'Le Geai moqueur',
    ],
    fugitive: [
      'Invité surprise du Capitole',
      'Voleur de rations',
      'Arnaqueur de sponsors',
      'Pacificateur déserteur',
      'Styliste en cavale',
      'Haut Juge',
      'Maître de cérémonie',
      'Ennemi des districts',
      'Le Fantôme du Capitole',
    ],
  },
  toronto: {
    detective: [
      'Poinçonneur',
      'Contrôleur stagiaire',
      'Enquêteur aux retards',
      'Détective des quais',
      'As de la correspondance',
      'Rescapé du bus de nuit',
      'Chef des ratons laveurs',
      'Gardien des horaires',
      'Maire du 501',
    ],
    fugitive: [
      'Soulève-couvercle',
      'Saute-tourniquet',
      'Cambrioleur de poubelles',
      'Locataire du grenier',
      'Baron du cabanon',
      'Parrain du compost',
      'Terreur des terrasses',
      'Nuisible public nº\u00a01',
      'Le Fantôme de Queen Street',
    ],
  },
};

const issuers: Record<ThemeName, string> = {
  classic: 'Scotland Yard',
  'harry-potter': 'Ministère de la Magie',
  barbie: 'QG de la Maison de rêve',
  'hunger-games': 'QG du district Treize',
  toronto: 'Brigade du raton laveur',
};

function reward(amount: number, theme: ThemeName): string {
  const figure = amount.toLocaleString('fr-FR');
  if (theme === 'harry-potter') return `${figure}\u00a0Gallions`;
  return `${figure}\u00a0${theme === 'toronto' ? '$' : '£'}`;
}

export const career: Wording['career'] = {
  honors: {
    overview: 'Grades et records',
    awards: 'Succès',
    allWorlds: 'Tous les mondes',
    shared: 'Les deux grades progressent dans les cinq mondes. Les records ci-dessous suivent votre sélection.',
    legacy: 'Les anciennes parties sans monde figurent uniquement dans « Tous les mondes ».',
    path: 'Grades et récompenses',
    streak: 'Série de victoires en cours',
    highScore: 'Meilleur score en une partie',
    pinHelp: 'Gagnez un insigne et portez-le sur votre portrait sur cet appareil.',
    wear: 'Porter',
    remove: 'Retirer',
    unlocked: 'Insigne débloqué',
    record: 'Record personnel',
    first: 'Gagnez une partie dans ce monde.',
    versatile: 'Agent double',
    versatileGoal: 'Gagnez dans chaque camp.',
    chain: 'Coup du chapeau',
    chainGoal: 'Gagnez trois parties de suite.',
    hard: 'Contre toute attente',
    hardGoal: 'Gagnez en mode difficile.',
    inspector: 'Écusson d’inspecteur',
    inspectorGoal: 'Obtenez 350 points de détective.',
    all: 'Globe-trotter',
    allGoal: 'Gagnez dans les cinq mondes.',
  },

  ranks,
  themedTitles,
  issuers,
  reward,
  atTheYard: (title) => `Au Yard : ${title}`,
};

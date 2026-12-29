import * as at from '../../core/landmark-nodes';
import type { Exchange, Show, ShowScript } from '../../core/radio-lines';

const script: ShowScript = {
  opening: [
    [
      'Bienvenue, bienvenue ! Le président est de sortie, et je porte deux mille ampoules !',
      'Il y en a une de grillée.',
    ],
    ['Bonsoir, Panem ! Qui trépigne d’impatience ?', 'C’est obligatoire, Caesar. Tout le monde trépigne.'],
    [
      'Et c’est parti ! Il s’évade par sa propre porte d’entrée !',
      'Il a pris celle marquée « Sortie ». Technique avancée.',
    ],
    ['Panem, la chasse commence à mon signal !', 'Elle a commencé pendant ton salut.'],
    ['Tous les yeux sur les grilles du palais !', 'Surtout ceux du garde qui vient de les ouvrir.'],
    ['Tu sens cette ambiance électrique ?', 'Ta veste est branchée sur mon fauteuil.'],
  ],
  taxi: [
    ['Un char ! Et à peine en feu !', 'La limite légale, c’est « à peine ».'],
    ['Regardez-moi filer ces chevaux !', 'On les paie en morceaux de sucre. C’est plus que moi.'],
    ['Le costume blanc ! Les flammes ! Le panache !', 'La note du pressing.'],
    ['Il a pris un char, mesdames et messieurs !', 'Sans mettre son clignotant. C’est noté.'],
    ['Un cheval rattrape l’autre !', 'Ils tirent le même char.'],
  ],
  bus: [
    ['Un hovercraft ! Souple, silencieux, argenté !', 'Et onze minutes de retard.'],
    ['Il s’élève, il s’envole, il plane !', 'À deux mètres du sol. C’est dans la brochure.'],
    ['On sert des rafraîchissements, à bord ?', 'Un seul verre. Il lévite.'],
    ['Le président, dans les transports en commun !', 'Il a demandé qu’ils soient moins communs.'],
    ['Quelle vue aérienne !', 'C’est le dessous de l’hovercraft.'],
  ],
  underground: [
    [
      'Le train des tributs ! Quatre cents kilomètres à l’heure !',
      'Et toujours pas une place dans le sens de la marche.',
    ],
    ['Il y a un wagon-restaurant. Tout en acajou !', 'Quelqu’un a déjà planté un couteau dans la table.'],
    ['Droit dans le tunnel, et avec style !', 'Et avec un petit pain. Le buffet a porté plainte.'],
    ['Prochain arrêt : la gloire !', 'Prochain arrêt : celui qui est affiché. C’est un train.'],
    ['Une caméra dans ce train, vite !', 'Elle y est. Déjà dans le district suivant.'],
  ],
  streak: [
    ['Encore {ride.le} ! {N} fois de suite !', 'Encore une, et le sandwich est offert.'],
    ['{N} fois d’affilée ! Il a trouvé sa signature !', 'Il a trouvé le seul distributeur de tickets qui marche.'],
    [
      '{Ride}, {ride}, {ride} ! J’adore quand il y a un thème !',
      'Moi, j’adore quand il y a un horaire. Chacun son genre.',
    ],
    [
      'Encore ! Est-ce de la stratégie ? Est-ce de l’amour ?',
      'C’est {ride.le}. {N} fois. C’est une carte de fidélité.',
    ],
  ],
  secret: [
    ['Un parachute argenté ! Quelqu’un, quelque part, l’adore !', 'Quelqu’un, quelque part, le déduit de ses impôts.'],
    ['Un cadeau de sponsor ! Qu’y a-t-il dedans ?', 'Le règlement m’interdit de le dire. C’est de la soupe.'],
    ['Il a disparu ! Mystère total ! Où est notre caméra ?', 'Elle suit une oie. Il y avait une très belle oie.'],
    ['Comment a-t-il voyagé ? On ne le saura jamais !', 'Nous n’avions qu’une chose à faire, Caesar. Filmer.'],
    ['La foule retient son souffle !', 'On lui a montré un panneau « Retenez votre souffle ».'],
    ['Un billet mystère ! Que montrer au public ?', 'Ton visage. C’est dans le contrat.'],
  ],
  double: [
    ['L’Expiation ! Deux coups en un seul tour !', 'C’est dans le règlement. En tout petit. C’est lui qui l’y a mis.'],
    ['Deux déplacements ! Rembobinez ! Repassez-moi ça !', 'On ne rembobine pas. C’est du direct. On en a déjà parlé.'],
    ['Tic, tac ! Deux tours d’horloge d’un seul coup !', 'Je n’ai même pas déballé mon sandwich.'],
    ['Deux fois ! J’en ai des frissons !', 'Ce sont vos ampoules. Il y a un faux contact.'],
    ['Deux coups ! On peut revoir ça ?', 'On aurait quatre coups de retard.'],
  ],
  sighting: [
    ['Le voilà, {where} ! Et quelle barbe !', 'Un visage de quarante mètres. On aurait fini par le trouver.'],
    ['{Where} ! Le ciel a pris son meilleur profil !', 'Il a validé les deux profils. Par écrit.'],
    ['Boum ! {X}, {where} !', 'C’était le canon à confettis. Merci de vous relever, tout le monde.'],
    [
      'Il est {where} ! Il rayonne ! Il rayonne, non ?',
      'C’est le costume blanc, Caesar. Ça fait ça sous les projecteurs.',
    ],
    ['{X}, {where} ! Il m’a regardé droit dans les yeux !', 'Il a regardé la caméra. La caméra a été mutée.'],
    ['Aperçu {where} ! Et pas l’ombre d’un sourire !', 'C’était ça, le sourire.'],
    ['En direct {where} ! Quel sourire !', 'C’est l’affiche. Il est juste derrière.'],
    ['Là ! {Where} ! Arrêt sur image !', 'Si seulement ça marchait sur lui.'],
  ],
  arrive: [
    ['{Mate} fait une entrée remarquée {where} !', 'Par la sortie. Le tourniquet tourne encore.'],
    ['Et voici {mate}, {where} ! Fais coucou, trésor !', '{Mate} a salué une statue. La statue a été plus polie.'],
    ['{Mate}, en direct {place.de} !', 'On a demandé une réaction. On nous a indiqué les toilettes.'],
    ['{Mate} arrive {where} ! Quelle allure !', 'Quelle allure. Quel dommage pour le portemanteau.'],
    ['Oh là là, {mate} {where} ! C’est un piège ?', 'Si c’était un piège, il n’y aurait pas la queue.'],
  ],
  'last-ticket': [
    [
      '{Mate} n’a plus qu’un {ride.ticket} ! Quelle tension !',
      'Il y a un distributeur juste à côté. Personne n’a rien dit.',
    ],
    ['Dernier {ride.ticket} pour {mate} ! Sera-t-il bien employé ?', 'C’est écrit ici, dans le script. « Non. »'],
  ],
  'out-of-tickets': [
    ['{Mate} n’a plus un seul {ride.ticket} !', 'Des chaussures, Caesar. Nous allons enfin voir des chaussures.'],
    [
      'Terminé, {ride.le}, pour {mate} ! À votre bon cœur, téléspectateurs !',
      'Vous pouvez sponsoriser un ticket. Par pitié, plus de soupe.',
    ],
  ],
  quiet: [
    [
      '{N} tours sans l’apercevoir ! Je suis au bord de mon fauteuil !',
      'C’est un tabouret. Vous avez toujours été au bord.',
    ],
    ['Où est-il ? {N} tours de pur suspense !', 'On filme le même rosier depuis mardi. Il a un fan-club.'],
    ['C’est calme, non ? Trop calme !', 'On pourrait en profiter, Caesar. Pour une fois.'],
    ['Aucun signe de lui depuis {n} tours !', 'Le rosier s’est vu proposer sa propre émission.'],
  ],
  soon: [
    ['C’est imminent ! Préparez le canon !', 'Qui a touché aux confettis ? Il y a un sandwich là-dedans.'],
    ['Accrochez-vous ! Le ciel va s’illuminer !', 'Si vous portez une perruque, c’est le moment de la tenir.'],
    ['Au prochain coup, on voit ce visage !', 'Coiffure et maquillage sont prévenus. Ils pleurent.'],
    ['Ne clignez pas des yeux, Panem !', 'Vous pouvez cligner. Le comité a validé un clignement.'],
  ],
  late: [
    [
      'Plus {rounds.que} ! Je n’arrive plus à respirer !',
      'C’est le corset. Depuis le début de la soirée, c’est le corset.',
    ],
    ['Encore {rounds} ! Vont-ils l’attraper ?', 'Moi, j’avais parié sur l’oie.'],
    [
      'C’est presque fini ! Je ne pleure pas, c’est vous qui pleurez !',
      'Vous avez perdu un faux cil. Le gauche. Dans ma soupe.',
    ],
    [
      '{Rounds}, Claudius ! L’Histoire s’écrit sous nos yeux !',
      'J’ai rédigé deux fins. L’une ou l’autre, pourvu que je rentre chez moi.',
    ],
  ],
  idle: [
    ['Retrouvons tout de suite nos experts !', 'Nos experts, c’est nous.'],
    ['Dites-moi, Claudius, qui vous habille, ce soir ?', 'Une chemise.'],
    ['Le président nous a envoyé un petit mot charmant !', 'Il dit « Arrêtez de filmer ». En roses.'],
    ['Haymitch, un conseil pour nos téléspectateurs ?', 'Il dit de rester en vie, et de parler moins fort.'],
    ['Effie dit que c’est un grand, grand, grand jour !', 'Elle le dit aussi le jour des poubelles.'],
    ['Et maintenant, un mot de nos sponsors !', 'Ce mot, c’est « remboursement ».'],
    ['Peeta s’est encore camouflé ! Saurez-vous le trouver ?', 'Vous êtes appuyé dessus.'],
    ['Le direct, c’est merveilleux, non ?', 'On m’avait promis la météo. J’ai été formé pour la météo.'],
    ['Buttercup, le chat, est en tête des tendances !', 'Il a décliné l’interview. Toutes griffes dehors.'],
    ['Les geais moqueurs reprennent en chœur !', 'Ils ont appris ma sonnerie.'],
    ['Une question du public !', 'Ta mère veut récupérer sa veste.'],
  ],
};

const places: Readonly<Record<number, readonly Exchange[]>> = {
  [at.REGENTS_PARK]: [
    ['{Mate} dans le bois d’entraînement ! Écoutez-moi ces geais !', 'Ils vous imitent, Caesar. C’est ressemblant.'],
  ],
  [at.MARYLEBONE]: [
    [
      '{Mate} au Laurier, où l’on dîne devant le spectacle !',
      'Le spectacle, c’est nous. La soupe fait plus d’audience.',
    ],
  ],
  [at.BAKER_STREET]: [
    [
      '{Mate} à Baker Street ! D’après l’affiche, des rebelles s’y cachent !',
      'Mauvaise cachette, alors. Il y a une affiche.',
    ],
  ],
  [at.CAMDEN_MARKET]: [
    [
      '{Mate} à la Plaque ! Qu’y a-t-il dans le ragoût ?',
      'Il est écrit « pas de noms ». Ça vaut aussi pour le ragoût.',
    ],
  ],
  [at.KINGS_CROSS]: [
    [
      '{Mate} sur le tapis rouge, à l’arrivée du train !',
      'Merci de dégager le tapis. C’est à vous que je parle, {mate}.',
    ],
  ],
  [at.NOTTING_HILL]: [
    ['{Mate} dans la rue des Stylistes ! Sortez la grande perruque !', 'La grande est sous échafaudage, Caesar.'],
  ],
  [at.HYDE_PARK]: [
    ['{Mate}, au pied de la Corne d’abondance !', 'Ce n’est pas un toboggan, {mate}. Il y a un panneau, maintenant.'],
  ],
  [at.OXFORD_CIRCUS]: [
    [
      '{Mate} sur l’avenue du Défilé ! Écoutez cette foule !',
      'Les acclamations sont de rigueur. C’est écrit sur la barrière.',
    ],
  ],
  [at.CHINATOWN]: [
    ['{Mate} rue des Parachutes ! Des cadeaux à toute heure !', 'L’heure est en supplément. Le parachute aussi.'],
  ],
  [at.PICCADILLY_CIRCUS]: [
    ['{Mate}, quarante mètres de haut, sur tous les écrans !', 'Avec de la salade entre les dents. En 4K.'],
  ],
  [at.TRAFALGAR_SQUARE]: [
    [
      '{Mate} à la Parade de fer-blanc ! Tous les chars se remontent à la clé !',
      'Ils s’arrêtent au bout de cinq minutes. {Mate} aussi.',
    ],
  ],
  [at.COVENT_GARDEN]: [
    ['{Mate} au défilé de haute couture ! Cette robe est en feu !', 'C’est fait exprès. Posez ce seau, {mate}.'],
  ],
  [at.LEICESTER_SQUARE]: [
    ['{Mate} est sur ma scène ! Ma scène à moi !', 'Dans votre fauteuil à vous. Moi, je laisserais couler.'],
  ],
  [at.NATURAL_HISTORY_MUSEUM]: [
    [
      '{Mate} dans la galerie des Vainqueurs ! Tout cet or !',
      'Chaque statue fait soixante centimètres de plus que son vainqueur. J’ai mesuré.',
    ],
  ],
  [at.BUCKINGHAM_PALACE]: [
    [
      '{Mate} devant le palais présidentiel ! Sentez-moi ces roses !',
      'Il n’y a personne. C’est un peu le sujet de la soirée.',
    ],
  ],
  [at.SOMERSET_HOUSE]: [
    ['{Mate} au Centre d’Entraînement ! Regardez-moi cette forme !', 'Le mannequin de paille mène aux points.'],
  ],
  [at.MILE_END]: [['{Mate} sur le quai du district Quatre ! Ça sent la mer !', 'C’est le déjeuner de Finnick.']],
  [at.WESTMINSTER]: [
    [
      '{Mate} à l’hôtel de justice ! Le président y parle à midi !',
      'Il aura peut-être un peu de retard. On le poursuit.',
    ],
  ],
  [at.TOWER_BRIDGE]: [
    [
      '{Mate} à la porte du Fleuve ! Embarquement pour les districts !',
      'Quai trois. Attention à la marche. Elle fait deux mètres.',
    ],
  ],
  [at.TOWER_HILL]: [
    [
      '{Mate} à la caserne des Pacificateurs ! Que c’est bien rangé !',
      'Il y a un couvre-feu. Ils sont tous au lit, Caesar.',
    ],
  ],
  [at.ST_PAULS]: [['{Mate} sous le Grand Dôme ! Pas un seul raccord !', 'Il y en a un. On a mis un panneau dessus.']],
  [at.BANK]: [
    [
      '{Mate} à la Bourse des sponsors ! Le sort lui est-il favorable ?',
      'Moyennement. La cote est imprimée sur un mug.',
    ],
  ],
  [at.LIVERPOOL_STREET]: [
    [
      '{Mate} au terminus des Tributs ! Des trains de tous les districts !',
      'Tous en retard. C’est la seule chose que les districts partagent.',
    ],
  ],
  [at.WATERLOO]: [
    [
      '{Mate} devant la grande horloge ! Tic, tac !',
      'La foudre à midi. Le brouillard à quatre heures. Le thé, jamais.',
    ],
  ],
  [at.BOND_STREET]: [
    ['{Mate} chez Cendre & Soie ! Robes flambées sur mesure !', 'Reculez, je vous prie. C’était la cabine d’essayage.'],
  ],
  [at.BATTERSEA]: [
    [
      '{Mate} à la centrale du district Cinq ! Quelle puissance !',
      'C’est un homme sur un vélo, Caesar. Faites-lui signe.',
    ],
  ],
  [at.HOLBORN]: [
    [
      '{Mate} dans la salle de contrôle des Jeux ! Tous ces boutons !',
      'Qui a touché à la météo ? Il grêle dans mon bureau.',
    ],
  ],
};

const sofa: readonly Exchange[] = [
  ['{Mate} ! Tu as attrapé le président ! Qu’est-ce que ça fait ?', 'Comme un mardi. Un long mardi.'],
  ['Et il était là, {where} ! Qu’a-t-il dit ?', 'Il m’a demandé si j’avais rendez-vous.'],
  ['As-tu eu peur, à un moment ?', 'Des perruques.'],
  [
    'Il a couru avec une telle grâce ! N’est-ce pas qu’il a bien couru ?',
    'Il a marché. D’un bon pas. C’est nous qui avons couru.',
  ],
  ['Un mot pour le président ?', 'Attention aux rosiers en rentrant.'],
  ['Si c’était à refaire, tu le referais ?', 'On me dit que ça recommence dans une minute.'],
  ['Un sourire pour nos téléspectateurs ?', 'C’en était un.'],
  ['Que vas-tu faire de tes gains ?', 'Du pain.'],
  ['Le plus difficile ?', 'Passer devant ton équipe de tournage.'],
  ['Un message pour la nation ?', 'Je peux récupérer mon manteau ?'],
];

const standBy = {
  title: 'Veuillez patienter',
  notes: [
    'Nous avons perdu le président. Nous avons aussi perdu la caméra quatre.',
    'Tout va bien. Il est exactement là où il souhaite être.',
    'Programme suivant : une rose, pendant quatre-vingt-dix minutes.',
    'Les remboursements se font en soupe.',
    'Le président va bien. Il va bien. Cessez de demander.',
    'Caesar pleure. Ce sont des paillettes. C’est toute une histoire.',
  ],
};

export const show: Show = {
  live: 'DIRECT',
  host: 'Caesar Flickerman',
  foil: 'Claudius Templesmith',
  channel: 'Télévision du Capitole, en direct',
  sofaTitle: 'Sur le canapé de Caesar',
  sofa,
  standBy,
  script,
  places,
};

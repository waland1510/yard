import type { JourneyScript } from '../../core/journey-lines';
import type { TransportKind } from '../../core/map-data';
import type { Wording } from '../wording';
import { placeOf, placeSlots } from './places';

const classic: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Chauffeur',
    lines: [
      'Vous devinerez jamais qui j’ai eu sur cette banquette.',
      '{Place} ? Je connais un raccourci. On dit tous ça.',
      'Ça bouchonne à mort. Façon de parler, chef.',
      '{Place}, c’est parti. Faites pas attention aux essuie-glaces.',
      'Ce pigeon connaît mieux le carrefour que moi.',
      'Ce feu ? Rouge depuis mardi.',
      'Attention, on m’a laissé un violoncelle.',
      '{Place} ? J’ai appris ce trajet sous la neige.',
      'Mon frère dans l’autre taxi. Pas de coucou.',
      'Ce bruit ? Des pièces des années quatre-vingt.',
    ],
    detective: [
      '« Suivez cette voiture ! » Trente ans que j’attends qu’on me le dise.',
      'Encore perdu, votre client ? Moi, j’aurais regardé du côté du fleuve.',
    ],
    culprit: [
      'Vous ressemblez au type des affiches. Sans vouloir vous vexer.',
      'Joli chapeau. Très, comment dire, suspect.',
    ],
    hushed: [
      'Phares éteints, compteur aussi. Je vous ai jamais {you:vu|vue}.',
      'En liquide, pas de nom, et j’ai une mémoire de poisson rouge.',
      'Baissez la tête, chef. Gyrophares à gauche.',
      'Prenez le journal. Deux trous pour les yeux.',
      'Je vous dépose derrière.',
    ],
  },
  bus: {
    speaker: 'Contrôleur',
    lines: [
      'Accrochez-vous bien ! Prochain arrêt, {place}.',
      'En haut, tout devant. La plus belle vue de Londres, comprise dans le ticket.',
      'Avancez dans le fond, il y a de la place ! Prochain arrêt, {place}.',
      'Ding ding ! C’est la chanson préférée du chauffeur.',
      'Une botte rouge toute seule à l’étage !',
      'Deux coups, on part. Trois, j’ai glissé.',
      '{Place}. Un coup d’œil sous le siège !',
      'Bravo pour la trompette. Ça suffit.',
      'Le chien a son siège, il paie sa place.',
      'En haut, ils ont vu l’arc-en-ciel avant nous.',
    ],
    detective: ['Gratuit pour la police. Mais seulement si vous l’attrapez.'],
    culprit: ['Tickets, s’il vous plaît ! Oui, vous, derrière le journal.'],
    hushed: [
      'Personne ne regarde jamais la banquette du fond. Installez-vous.',
      'Je poinçonne le ticket. Je ne le lis pas.',
      'Remontez votre col. {Place}, et motus.',
      'Derrière les jumeaux, il y a de la place.',
      'Attendez que tout le monde se lève.',
    ],
  },
  underground: {
    speaker: 'Annonce',
    lines: [
      'Prochaine station : {place}.',
      '{Place}. Merci de laisser descendre les malfaiteurs avant de monter.',
      'Prochaine station : {place}. Pensez à relever votre col en descendant.',
      'Ce train dessert {place.le}. Il est interdit d’y rôder.',
      '{Place}. Attention à la marche.',
      '{Place}. Cette fois, pensez au parapluie.',
      '{Place}. Libérez les sièges.',
      '{Place}. Éloignez-vous des portes.',
      'Pour {place.le}, c’est ici.',
      '{Place}. Ce sifflement est normal.',
    ],
    hushed: [
      'Prochaine station : {place}. La caméra y est en panne.',
      'Dernière voiture, tout au fond. {Place}, c’est la prochaine.',
      '{Place}. Correspondance pour nulle part en particulier.',
      '{Place}. Prenez le bout du quai désert.',
      '{Place}. Suivez le public du théâtre.',
    ],
  },
  river: {
    speaker: 'Batelier',
    lines: [
      '{Place}, par le fleuve. Personne ne cherche d’empreintes sur l’eau.',
      'Pas de lampes sur la Tamise. Pas de questions non plus.',
      'Attention à la marche, ça glisse. Attention au pont, ça regarde.',
      'Marée basse, purée de pois. Pour moi, vous n’êtes jamais {you:venu|venue}.',
      'Quand je me baisse, baissez-vous aussi.',
      'Ces lumières ? Londres est belle à l’envers.',
      'Ce cygne tient le fleuve. On paie en petits pois.',
      'Cet écho, c’est le meilleur du métier.',
      'Une main sur la rambarde, l’autre sur le chapeau.',
    ],
    hushed: [],
  },
};

const harryPotter: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Transplanage',
    lines: [
      'Inspirez, tenez bon, et tâchez d’arriver en un seul morceau.',
      'Pensez très fort {place.a}. Et surtout, n’éternuez pas.',
      'Tournez sur place. Vos sourcils devraient suivre.',
      'Compte tes doigts. Puis les miens.',
      'Ma chaussure gauche m’a devancé la dernière fois.',
      'Un tour sec. Tu peux rouvrir les yeux.',
      'Choisis un point. Évite l’intérieur d’un mur.',
    ],
    hushed: [
      'La cape d’abord, on disparaît ensuite. {Place}, sans bruit.',
      'Attends le tonnerre. Maintenant !',
      'Même ton ombre peut rester ici.',
      'Laisse un peu de brume à ta place.',
    ],
  },
  bus: {
    speaker: 'Bibliothécaire',
    lines: [
      'Attention aux chariots, ils se baladent dans les virages.',
      'Prochain arrêt, {place} ! Gardez bien votre page.',
      'Londres en quatre secondes. Les freins sont en supplément.',
      'L’atlas s’ouvre tout seul à la bonne page.',
      'Qui a appris aux dictionnaires à jurer ?',
      'Ne nourrissez plus le rayon aventure.',
      'Un livre qui mord aurait déjà dû être rendu.',
    ],
    hushed: [
      'Sous la cape, derrière le dernier rayon. {Place}, et sans un mot.',
      'Cache-toi dans les romans. Personne ne vérifie.',
      'Chut. Les portraits écoutent.',
      'Pas de nom sur la fiche aujourd’hui.',
    ],
  },
  underground: {
    speaker: 'Réseau de Cheminette',
    lines: [
      'Articulez bien : {place} ! Qui bafouille finit à Douvres.',
      'Coudes serrés, yeux fermés. {Place}, prochain foyer.',
      'Pour {place.le}, quatrième cheminée à gauche.',
      'Flammes vertes, on y va. Violettes, on court.',
      'Les brosses à suie sont à la sortie.',
      'Gardez votre écharpe dans la cheminée.',
      'Attention à la bouilloire à l’arrivée.',
    ],
    hushed: [
      'Chuchotez-le aux cendres : {place}.',
      'Une pincée de poudre. À peine une étincelle.',
      'Essuyez la grille derrière vous.',
      'Baissez-vous. La cheminée a des oreilles.',
    ],
  },
  river: {
    speaker: 'Portoloin',
    lines: [
      'Tout le monde touche la botte. On ne lâche rien avant l’arrêt complet.',
      'Vieille botte à destination {place.de}, départ immédiat.',
      'Ça tire derrière le nombril ? C’est parfaitement normal.',
      'Cette botte voyage plus que moi.',
      'Lacets serrés ? Bien. Ça va tourner.',
      'Cette fois, atterris sur tes propres pieds.',
      'L’autre botte va tout à fait ailleurs.',
    ],
    hushed: [],
  },
};

const barbie: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Autoradio',
    lines: [
      'Toit ouvert, musique à fond. {Place}, nous voilà !',
      'Grand soleil {where}. Et sur ton visage aussi.',
      'Lunettes de soleil obligatoires. Cette poursuite brille beaucoup trop.',
      'Tu es à l’antenne ! Ton plus beau rire de star !',
      'Bulletin météo. Le vent te va à ravir.',
      'Prochaine dédicace, de la banquette arrière.',
      'Feu vert et ciel rose !',
    ],
    hushed: [
      'Grand chapeau, lunettes géantes. Personne ne se doute de rien.',
      'Fin d’émission. Juste nous et le vent.',
      'Tourne le rétro, voilà les paparazzis.',
      'Même les paillettes se font discrètes.',
    ],
  },
  bus: {
    speaker: 'Équipage du Camping-star',
    lines: [
      'Le goûter est à l’arrière. Prochain arrêt, {place} !',
      'Chante plus fort, les roues battent la mesure !',
      'Prochain arrêt, {place}. Ensuite, chamallows.',
      'Qui a pris une boule à facettes ? Bravo.',
      'La carte se déplie en nappe de pique-nique !',
      'Le nom du camping-car revient au dernier qui veille.',
      'Tiens ma limonade. Une cabine photo !',
    ],
    hushed: [
      'Rideaux tirés, paillettes en veilleuse. {Place}, chut.',
      'Sous les couvertures. Tout le monde dort.',
      'Dis que c’est une soirée pyjama privée.',
      'Silence à bord. Même les glaçons se taisent.',
    ],
  },
  underground: {
    speaker: 'Maître-nageur',
    lines: [
      'Bras en l’air, talons aux pieds ! Tout en bas, {place}.',
      'Une personne à la fois, s’il te plaît. Oui, même toi.',
      'Youhouuu ! Prochain plouf, {place}.',
      'La boucle rose paraît plus grande vue d’ici.',
      'Souris dans le virage, il y a la caméra !',
      'Dix pour le style. Six pour l’arrivée.',
      'Rattrapez ce flamant gonflable !',
    ],
    hushed: [
      'Glisse sans bruit. {Place}, c’est l’heure de la sieste.',
      'Un petit plouf. Comme un sucre dans le thé.',
      'Glisse derrière la cascade.',
      'Passe devant les caméras sur le dos.',
    ],
  },
  river: {
    speaker: 'Capitaine',
    lines: [
      'Bienvenue à bord ! Prochaine escale, {place}.',
      'Voiles roses, mer calme. {Place} droit devant !',
      'Des dauphins à l’avant. Ils font la course !',
      'Cap sur un soleil couleur pêche !',
      'Limonade rose sur le pont dans cinq minutes !',
      'Je prends la jolie route. Les deux sont jolies.',
    ],
    hushed: [],
  },
};

const hungerGames: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Cocher',
    lines: [
      'Tête haute, et saluez. {Place.le} vous regarde.',
      'Prochaine ovation, {place}. Tâchez d’avoir l’air volontaire.',
      'Les chevaux connaissent le chemin. On les a dressés. Comme nous tous.',
      'Salue les gradins populaires. Ils paient le plus.',
      'Les applaudissements commencent à la ligne blanche.',
      'Souris pour le gros plan. Ménage les rênes.',
      'Ces chevaux saluent mieux que les ministres.',
    ],
    hushed: [
      'Une cape sur le costume. {Place}, et on ne salue personne.',
      'On passe par l’entrée des fleuristes.',
      'Les caméras suivent les dorures. Baisse-toi.',
      'Ce soir, du velours sous les sabots.',
    ],
  },
  bus: {
    speaker: 'Pilote d’hovercraft',
    lines: [
      'Sièges redressés, perruques rangées. Prochain arrêt, {place}.',
      'Deux mètres d’altitude, et on s’y tient. Attention à la marche, {where}.',
      'Ni roues, ni cahots, ni remboursement.',
      'La vue est offerte. Le hublot est en supplément.',
      'Ce bourdonnement ? Le moteur répète l’hymne.',
      'À hauteur des terrasses. Fermez les rideaux.',
      'Notre trajet a été validé ce matin. Deux fois.',
    ],
    hushed: [
      'Tous feux éteints. {Place}, et personne n’a vu d’hovercraft.',
      'Des nuages. On a dix secondes.',
      'Le manifeste indique du linge.',
      'Sous les panneaux publicitaires. Accroche-toi.',
    ],
  },
  underground: {
    speaker: 'Chef de bord',
    lines: [
      'Quatre cents kilomètres à l’heure. Goûtez donc le ragoût d’agneau avant {place.le}.',
      'Prochain arrêt, {place}. Menton levé, sourire aux lèvres !',
      'C’est de l’acajou. Pas de coudes dessus avant {place.le}, je vous prie.',
      'La soupe arrivera avant la cuillère.',
      'La voiture-restaurant fait trois districts de long.',
      'Cette traînée verte, c’était la campagne.',
      'Le dessert d’abord. Le trajet est court.',
    ],
    hushed: [
      'Stores baissés. {Place.le} n’a pas besoin de savoir.',
      'Par le garde-manger. Attention à l’argenterie.',
      'Le dernier compartiment n’a pas de miroir.',
      'Un couvert de moins ce soir.',
    ],
  },
  river: {
    speaker: 'Patron pêcheur',
    lines: [
      'Bienvenue à bord du Sans-Souci. {Place}, si la marée est d’accord.',
      'Personne ne surveille le fleuve. Au Capitole, personne ne sait nager.',
      'Ils voulaient un tapis rouge. Il a coulé.',
      'Même les mouettes ont répété aujourd’hui.',
      'Pas de caméras ici. Tu peux arrêter de sourire.',
      'Le fleuve suit encore son propre cours.',
    ],
    hushed: [],
  },
};

const toronto: Record<TransportKind, JourneyScript> = {
  taxi: {
    speaker: 'Borne à vélos',
    lines: [
      'Vélo libéré. Vers {place.le}, ça descend. Au retour, non.',
      'Sonnez. La camionnette garée sur la piste ne bougera pas, mais sonnez.',
      '{Place} dans dix minutes. C’est aussi ce que dit le tram.',
      'Panier limité à un sac à dos ou 24 bagels.',
      'Sonnette testée. Pigeon imperturbable.',
      'Brise du lac. Toujours de face, allez savoir.',
      'La côte avait l’air moins raide sur l’appli.',
      'Traversez les rails à angle droit.',
    ],
    hushed: [
      'Ni sonnette, ni phare. {Place}, et attention aux rails.',
      'Chaîne silencieuse. Huile fraîche.',
      'Passez devant les caméras en roue libre.',
      'La borne dort. Laissons-la dormir.',
    ],
  },
  bus: {
    speaker: 'Haut-parleur du tram',
    lines: [
      'Prochain arrêt, {place}. Puis un feu rouge. Puis le même feu rouge.',
      'Devant nous, une voiture tourne à gauche. Faites comme chez vous.',
      '{Place} dans deux minutes. Merci de ne pas chronométrer.',
      'Le feu est vert. C’est nouveau.',
      '{Place}. Une fois suffit, on vous a entendu.',
      'Avancez au fond. Il reste tout un tramway.',
      'Un autre tram nous suit pour nous tenir compagnie.',
      'Ce grincement annonce un virage. Un jour.',
    ],
    hushed: [
      'Hors service. {Where}, personne ne s’en étonnera.',
      'À l’arrière, au milieu des sacs à dos.',
      'Afficheur éteint. Ça tombe bien.',
      'Asseyez-vous derrière les sacs de hockey.',
    ],
  },
  underground: {
    speaker: 'Haut-parleur du métro',
    lines: [
      'Nous restons à quai, le temps que la rame de devant se sente aimée.',
      'Ce retard est dû à un autre retard. Prochaine station, {place}.',
      'Prochaine station, {place}. Descente d’un seul côté. Devinez lequel.',
      'Trafic interrompu après {place.le}. Des navettes circulent.',
      '{Place}. Laissez descendre les voyageurs.',
      '{Place}. Tenez bien votre café.',
      'On repart. Merci de l’avoir remarqué.',
      'Bientôt {place.le}. Cette fois pour vrai.',
      'Un son pour les portes. Le reste, c’est un téléphone.',
    ],
    hushed: [
      'Ce train est sans arrêt. Sauf {where}. Chut.',
      'Prenez la sortie derrière le kiosque.',
      'Dernière voiture. Tout le monde fait les mots croisés.',
      'Quai désert. C’est le moment.',
    ],
  },
  river: {
    speaker: 'Matelot du ferry',
    lines: [
      'Embarquement pour {place.le}. Les gratte-ciel à gauche, les oies à droite.',
      'C’est un ferry. Personne ne vous a jamais promis d’aller vite.',
      'La ville derrière, les îles devant. Respirez.',
      'Le goéland sur la rambarde sait ouvrir une glacière.',
      'La tour ! La plus belle vue pour le prix du traversier.',
      'Gardez vos frites. Les goélands ont un plan.',
      'Le lac Ontario semble calme. Et vos cheveux ?',
    ],
    hushed: [],
  },
};

const scripts: Wording['journey']['scripts'] = {
  classic,
  'harry-potter': harryPotter,
  barbie,
  'hunger-games': hungerGames,
  toronto,
};

export const journey: Wording['journey'] = {
  scripts,
  words: (destination) => {
    const place = placeOf(destination);
    return { ...placeSlots('place', place), where: place.where };
  },
};

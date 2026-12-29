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
    ],
  },
  bus: {
    speaker: 'Contrôleur',
    lines: [
      'Accrochez-vous bien ! Prochain arrêt, {place}.',
      'En haut, tout devant. La plus belle vue de Londres, comprise dans le ticket.',
      'Avancez dans le fond, il y a de la place ! Prochain arrêt, {place}.',
      'Ding ding ! C’est la chanson préférée du chauffeur.',
    ],
    detective: ['Gratuit pour la police. Mais seulement si vous l’attrapez.'],
    culprit: ['Tickets, s’il vous plaît ! Oui, vous, derrière le journal.'],
    hushed: [
      'Personne ne regarde jamais la banquette du fond. Installez-vous.',
      'Je poinçonne le ticket. Je ne le lis pas.',
      'Remontez votre col. {Place}, et motus.',
    ],
  },
  underground: {
    speaker: 'Annonce',
    lines: [
      'Prochaine station : {place}.',
      '{Place}. Merci de laisser descendre les malfaiteurs avant de monter.',
      'Prochaine station : {place}. Pensez à relever votre col en descendant.',
      'Ce train dessert {place.le}. Il est interdit d’y rôder.',
    ],
    hushed: [
      'Prochaine station : {place}. La caméra y est en panne.',
      'Dernière voiture, tout au fond. {Place}, c’est la prochaine.',
      '{Place}. Correspondance pour nulle part en particulier.',
    ],
  },
  river: {
    speaker: 'Batelier',
    lines: [
      '{Place}, par le fleuve. Personne ne cherche d’empreintes sur l’eau.',
      'Pas de lampes sur la Tamise. Pas de questions non plus.',
      'Attention à la marche, ça glisse. Attention au pont, ça regarde.',
      'Marée basse, purée de pois. Pour moi, vous n’êtes jamais {you:venu|venue}.',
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
    ],
    hushed: ['La cape d’abord, on disparaît ensuite. {Place}, sans bruit.'],
  },
  bus: {
    speaker: 'Bibliothécaire',
    lines: [
      'Attention aux chariots, ils se baladent dans les virages.',
      'Prochain arrêt, {place} ! Gardez bien votre page.',
      'Londres en quatre secondes. Les freins sont en supplément.',
    ],
    hushed: ['Sous la cape, derrière le dernier rayon. {Place}, et sans un mot.'],
  },
  underground: {
    speaker: 'Réseau de Cheminette',
    lines: [
      'Articulez bien : {place} ! Qui bafouille finit à Douvres.',
      'Coudes serrés, yeux fermés. {Place}, prochain foyer.',
      'Pour {place.le}, quatrième cheminée à gauche.',
    ],
    hushed: ['Chuchotez-le aux cendres : {place}.'],
  },
  river: {
    speaker: 'Portoloin',
    lines: [
      'Tout le monde touche la botte. On ne lâche rien avant l’arrêt complet.',
      'Vieille botte à destination {place.de}, départ immédiat.',
      'Ça tire derrière le nombril ? C’est parfaitement normal.',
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
    ],
    hushed: ['Grand chapeau, lunettes géantes. Personne ne se doute de rien.'],
  },
  bus: {
    speaker: 'Équipage du Camping-star',
    lines: [
      'Le goûter est à l’arrière. Prochain arrêt, {place} !',
      'Chante plus fort, les roues battent la mesure !',
      'Prochain arrêt, {place}. Ensuite, chamallows.',
    ],
    hushed: ['Rideaux tirés, paillettes en veilleuse. {Place}, chut.'],
  },
  underground: {
    speaker: 'Maître-nageur',
    lines: [
      'Bras en l’air, talons aux pieds ! Tout en bas, {place}.',
      'Une personne à la fois, s’il te plaît. Oui, même toi.',
      'Youhouuu ! Prochain plouf, {place}.',
    ],
    hushed: ['Glisse sans bruit. {Place}, c’est l’heure de la sieste.'],
  },
  river: {
    speaker: 'Capitaine',
    lines: ['Bienvenue à bord ! Prochaine escale, {place}.', 'Voiles roses, mer calme. {Place} droit devant !'],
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
    ],
    hushed: ['Une cape sur le costume. {Place}, et on ne salue personne.'],
  },
  bus: {
    speaker: 'Pilote d’hovercraft',
    lines: [
      'Sièges redressés, perruques rangées. Prochain arrêt, {place}.',
      'Deux mètres d’altitude, et on s’y tient. Attention à la marche, {where}.',
      'Ni roues, ni cahots, ni remboursement.',
    ],
    hushed: ['Tous feux éteints. {Place}, et personne n’a vu d’hovercraft.'],
  },
  underground: {
    speaker: 'Chef de bord',
    lines: [
      'Quatre cents kilomètres à l’heure. Goûtez donc le ragoût d’agneau avant {place.le}.',
      'Prochain arrêt, {place}. Menton levé, sourire aux lèvres !',
      'C’est de l’acajou. Pas de coudes dessus avant {place.le}, je vous prie.',
    ],
    hushed: ['Stores baissés. {Place.le} n’a pas besoin de savoir.'],
  },
  river: {
    speaker: 'Patron pêcheur',
    lines: [
      'Bienvenue à bord du Sans-Souci. {Place}, si la marée est d’accord.',
      'Personne ne surveille le fleuve. Au Capitole, personne ne sait nager.',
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
    ],
    hushed: ['Ni sonnette, ni phare. {Place}, et attention aux rails.'],
  },
  bus: {
    speaker: 'Haut-parleur du tram',
    lines: [
      'Prochain arrêt, {place}. Puis un feu rouge. Puis le même feu rouge.',
      'Devant nous, une voiture tourne à gauche. Faites comme chez vous.',
      '{Place} dans deux minutes. Merci de ne pas chronométrer.',
    ],
    hushed: ['Hors service. {Where}, personne ne s’en étonnera.'],
  },
  underground: {
    speaker: 'Haut-parleur du métro',
    lines: [
      'Nous restons à quai, le temps que la rame de devant se sente aimée.',
      'Ce retard est dû à un autre retard. Prochaine station, {place}.',
      'Prochaine station, {place}. Descente d’un seul côté. Devinez lequel.',
      'Trafic interrompu après {place.le}. Des navettes circulent.',
    ],
    hushed: ['Ce train est sans arrêt. Sauf {where}. Chut.'],
  },
  river: {
    speaker: 'Matelot du ferry',
    lines: [
      'Embarquement pour {place.le}. Les gratte-ciel à gauche, les oies à droite.',
      'C’est un ferry. Personne ne vous a jamais promis d’aller vite.',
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

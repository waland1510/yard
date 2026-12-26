import type { ThemeName } from '../../core/theme-registry';
import type { Wording } from '../wording';

const outfits: Wording['wardrobe']['outfits'] = {
  trench: { name: 'Le Trench', line: 'Col relevé. Mallette pleine des papiers de quelqu’un d’autre.' },
  tourist: { name: 'Touriste égaré', line: 'Demande son chemin aux détectives. Prend l’autre.' },
  jogger: {
    name: 'Joggeur de minuit',
    line: 'Personne n’arrête un homme qui s’entraîne.',
    how: 'Deviens Resquilleur. Il court parce qu’il n’a pas payé.',
  },
  sweep: {
    name: 'Ramoneur',
    line: 'Sort par le toit. Laisse des traces.',
    how: 'Deviens Monte-en-l’air. Ils se croisent toujours sur les mêmes toits.',
  },
  gent: {
    name: 'Gentleman de la City',
    line: 'Sous le melon, un autre melon. Plus petit.',
    how: 'Gagne la médaille « À un poil près ». Attention à la moustache.',
  },
  pearly: {
    name: 'Roi des boutons',
    line: 'Quatre mille boutons, et pas un seul de discret.',
    how: 'Deviens As de la cavale. Il faut bien ça pour coudre tous les boutons.',
  },
  beefeater: {
    name: 'Beefeater',
    line: 'Compte les joyaux de la Couronne chaque nuit. Un de moins à chaque fois.',
    how: 'Deviens Joaillier de la Couronne. La Tour ne vérifie pas les références.',
  },
  'phone-box': {
    name: 'Cabine téléphonique',
    line: 'Ne bouge pas d’un poil tant que tu n’as pas raccroché.',
    how: 'Gagne la médaille « Le Fantôme ». Personne ne se retourne sur une cabine.',
  },
  snowman: {
    name: 'Bonhomme de neige',
    line: 'Impeccable jusqu’à dix heures et demie. Après, le soleil tourne.',
    how: 'Remplis « Que la lumière soit », la mission d’hiver à Londres. Carotte non fournie.',
  },
  tulip: {
    name: 'Tulipe en pot',
    line: 'Reste où on la pose. Quelqu’un n’arrête pas de l’arroser.',
    how: 'Remplis « Alerte au pollen », la mission de printemps à Londres. Attention aux abeilles.',
  },
  'ice-cream': {
    name: 'Deux boules',
    line: 'Personne ne poursuit une glace. On fait la queue pour en avoir une.',
    how: 'Remplis « Fraises à la crème », la mission d’été à Londres. Évite le soleil.',
  },
  bedsheet: {
    name: 'Fantôme d’hôtel',
    line: 'Un drap, deux trous, aucune imagination. Ça marche à tous les coups.',
    how: 'Remplis « La tournée des fantômes », la mission d’automne à Londres. L’hôtel aimerait récupérer son drap.',
  },
  'dark-robes': {
    name: 'La Robe la plus noire',
    line: 'Rit de ses propres blagues. Personne ne demande lesquelles.',
  },
  witch: { name: 'Robe de minuit', line: 'Le balai, c’est pour les urgences. Et les coins.' },
  prisoner: {
    name: 'Rayures de l’an dernier',
    line: 'Quitte l’île sans rendre la clé.',
    how: 'Deviens Resquilleur. Le bateau non plus n’a pas été payé.',
  },
  seeker: {
    name: 'Attrapeur remplaçant',
    line: 'Attrape tout ce qui est petit et qui brille. Parfois même pendant le match.',
    how: 'Deviens Perceur de coffres. Dans les deux métiers, tout est dans les doigts.',
  },
  armour: {
    name: 'Armure de couloir',
    line: 'Immobile depuis des siècles. Ne grince qu’une fois.',
    how: 'Gagne la médaille « Le Grand Tour ». Dans un château, il y a toujours la place d’en caser une de plus.',
  },
  stage: { name: 'Le Rappel', line: 'Sortie des artistes, encore en costume.' },
  pink: { name: 'La Cavale en rose', line: 'Quitte à se faire remarquer, autant être assortie.' },
  roller: {
    name: 'Roller disco',
    line: 'Huit roues. Aucun frein.',
    how: 'Deviens Resquilleur. En patins, pas besoin de ticket.',
  },
  astronaut: {
    name: 'Astronaute en rose',
    line: 'Un petit pas pour l’homme. Ensuite, au pas de course.',
    how: 'Deviens Perceur de coffres. Le casque ferme comme une porte blindée.',
  },
  flamingo: {
    name: 'Fête à la piscine',
    line: 'Le flamant n’a rien vu.',
    how: 'Gagne la médaille « À double tour ». Un tour pour toi, un tour pour le flamant.',
  },
  president: {
    name: 'Blanc présidentiel',
    line: 'Une rose fraîche à la boutonnière. Ne demande pas ce qu’elle masque.',
  },
  usher: { name: 'Ouvreur d’emprunt', line: 'Blanc et or, sorti du panier à linge marqué XXL.' },
  'grand-wig': {
    name: 'Perruque de premier rang',
    line: 'Avec une perruque pareille, personne ne regarde la barbe.',
    how: 'Deviens Resquilleur. Il faut un siège rien que pour la perruque.',
  },
  candelabra: {
    name: 'Centre de table',
    line: 'Trois bougies. Il y en a toujours une qui lâche avant les autres.',
    how: 'Deviens Perceur de coffres. La salle de banquet avait une serrure étonnamment sérieuse.',
  },
  weathercock: {
    name: 'Girouette de l’hôtel de ville',
    line: 'Sait toujours d’où vient le vent.',
    how: 'Gagne la médaille « Disparition à l’aube ». Au lever du soleil, il manquait un coq sur le toit.',
  },
  commuter: { name: 'Usager ordinaire', line: 'Manteau, mallette, queue. Rien à signaler.' },
  goalie: { name: 'Gardien remplaçant', line: 'Le masque se met par-dessus le masque.' },
  inspector: {
    name: 'Contrôleur fluo',
    line: 'Se promène avec un porte-bloc. Aucune porte de la ville n’a jamais osé poser de questions.',
    how: 'Deviens Resquilleur. Personne ne contrôle le contrôleur.',
  },
  'green-bin': {
    name: 'Poubelle verte',
    line: 'Ramassée le mercredi. Partie dès le mardi.',
    how: 'Deviens Perceur de coffres. Le plus dur des deux, c’est le couvercle.',
  },
  stacked: {
    name: 'Trois dans un manteau',
    line: 'Celui du haut parle. Celui du bas marche. Celui du milieu regrette.',
    how: 'Gagne la médaille « Le Grand Tour ». Il faut être trois pour porter le plan.',
  },
  'four-coats': {
    name: 'Quatre manteaux',
    line: 'Paré pour janvier. Ne pourra baisser les bras qu’en avril.',
    how: 'Remplis « Patins non fournis », la mission d’hiver à Toronto. Superpose les couches. Toutes.',
  },
  'cherry-tree': {
    name: 'Cerisier',
    line: 'Quatre mille personnes l’ont pris en photo. Il aurait dû faire payer.',
    how: 'Remplis « En pleine floraison », la mission de printemps à Toronto. L’oiseau est compris.',
  },
  'traffic-cone': {
    name: 'Cône de chantier',
    line: 'Onze semaines au même carrefour. Personne n’a demandé pourquoi.',
    how: 'Remplis « La saison des travaux », la mission d’été à Toronto. Elle finira bien par finir.',
  },
  pumpkin: {
    name: 'Citrouille',
    line: 'Évidée par celui qui la porte. Il recommencerait volontiers.',
    how: 'Remplis « Provisions pour l’hiver », la mission d’automne à Toronto. Pas de bougie près de la queue.',
  },
};

const vehicles: Wording['wardrobe']['vehicles'] = {
  standard: {
    taxi: { name: 'Taxi jaune', line: 'Facile à héler. Facile à décrire à la police.' },
    bus: { name: 'Bus rouge', line: 'Il y en a trois autres juste derrière.' },
    underground: { name: 'Station moderne', line: 'Attention à la marche.' },
    river: { name: 'Navette de la Tamise', line: 'Mister X est le seul à ne jamais la rater.' },
  },
  black: { name: 'Taxi noir', line: 'Connaît un raccourci. Ce n’en est pas un.' },
  jack: {
    name: 'Taxi Union Jack',
    line: 'Passe inaperçu aux mariages royaux.',
    how: 'Deviens Sergent-détective. Les galons sont livrés avec un drapeau.',
  },
  wartime: {
    name: 'Bus du couvre-feu',
    line: 'Feux éteints, filets aux vitres, toujours en retard.',
    how: 'Deviens Inspecteur. Le bus en attend un depuis 1941.',
  },
  christmas: {
    name: 'Bus de Noël',
    line: 'Toutes les ampoules marchent. La sonnette, on la cherche encore.',
    how: 'Gagne la médaille « Travail d’équipe ». Il faut bien que quelqu’un tienne l’échelle.',
  },
  steam: {
    name: 'Station à vapeur',
    line: 'Ouverte en 1863. La fumée n’est pas encore sortie.',
    how: 'Deviens Détective. On commence toujours par le sous-sol.',
  },
  barge: {
    name: 'Barge royale',
    line: 'Exige huit rameurs. Tu as une mallette.',
    how: 'Gagne la médaille « Le Rat des flots ». Les rats voyagent en première.',
  },
};

/** A tab has room for about 14 letters, so Barbie's world goes by her name alone. */
const WORLDS: Record<ThemeName, string> = {
  classic: 'Londres',
  'harry-potter': 'Harry Potter',
  barbie: 'Barbie',
  'hunger-games': 'Hunger Games',
  toronto: 'Toronto',
};

const room: Wording['wardrobe']['room'] = {
  title: 'Garde-robe',
  close: 'Fermer la garde-robe',
  worlds: 'Monde',
  world: (theme) => WORLDS[theme],
  inUse: 'En service',
  owned: 'À toi',
  locked: 'Pas encore à toi',
  disguises: 'Déguisements',
  disguisesFor: (culprit) => `Déguisements pour ${culprit.name}`,
  disguisesNote: 'Il n’y a que toi qui les vois. Les détectives, eux, voient toujours le premier.',
  vehicles: 'Véhicules',
  fleet: 'Ta flotte de cavale',
  garage: { taxi: 'Taxis', bus: 'Bus', underground: 'Métro', river: 'Bateaux' },
  fleetNote: 'Ils circulent chaque fois que tu joues Mister X. Les détectives ont droit aux modèles de série.',
};

export const wardrobe: Wording['wardrobe'] = { outfits, vehicles, room };

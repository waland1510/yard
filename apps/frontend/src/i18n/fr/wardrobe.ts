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
  witch: { name: 'Robe de minuit', line: 'Le balai, c’est pour les urgences. Et les coins.' },
  pink: { name: 'La Cavale en rose', line: 'Quitte à se faire remarquer, autant être assortie.' },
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
const WORLDS: Record<ThemeName, string> = { classic: 'Londres', 'harry-potter': 'Harry Potter', barbie: 'Barbie' };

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
  disguisesNote: 'Il n’y a que toi qui les vois. Pour les détectives, c’est toujours le trench.',
  vehicles: 'Véhicules',
  fleet: 'Ta flotte de cavale',
  garage: { taxi: 'Taxis', bus: 'Bus', underground: 'Métro', river: 'Bateaux' },
  fleetNote: 'Ils circulent chaque fois que tu joues Mister X. Les détectives ont droit aux modèles de série.',
};

export const wardrobe: Wording['wardrobe'] = { outfits, vehicles, room };

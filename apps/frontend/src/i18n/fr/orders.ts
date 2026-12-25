import type { OrderSide } from '../../core/weekly-orders';
import type { Wording } from '../wording';

/** Tasks are in the infinitive: they sit in Mudge's letter, where he says vous, and in lists, where the game says tu. */
const jobs: Wording['orders']['jobs'] = {
  'smile-please': {
    name: 'Souriez, vous êtes filmés',
    task: 'Se faire voir à Westminster, et s’échapper quand même.',
    praise: 'Une apparition devant le Parlement. Là-bas, personne n’a rien remarqué. Comme d’habitude.',
  },
  'nothing-to-declare': {
    name: 'Rien à déclarer',
    task: 'S’échapper sans utiliser un seul ticket secret.',
    praise: 'Pas un seul ticket secret ? Je ne vous en croyais pas capable. Ça m’inquiète.',
  },
  'now-you-see-me': {
    name: 'Insaisissable',
    task: 'Lancer un double tour au moment d’une apparition, et s’échapper.',
    praise: 'Je vous tenais. J’ai cligné des yeux. On ne m’y reprendra plus.',
  },
  'yours-sincerely': {
    name: 'Salutations distinguées',
    task: 'Laisser les trois cartes de visite, dont deux que l’équipe trouvera.',
    praise: 'Deux cartes sur mon bureau avant midi. Belle écriture. Aucune éducation.',
  },
  'one-at-a-time': {
    name: 'Chacun son tour',
    task: 'S’échapper sans jouer un seul double tour.',
    praise: 'Un pas après l’autre, en gentleman. Un gentleman que je vais coffrer.',
  },
  'scene-of-the-crime': {
    name: 'Retour sur les lieux',
    task: 'Repasser par un arrêt où Mister X a été vu, et s’échapper quand même.',
    praise: 'Ils reviennent toujours. Je le répète depuis des années. J’étais à table.',
  },
  'sea-legs': {
    name: 'Le pied marin',
    task: 'Prendre le bateau deux fois dans la même partie.',
    praise: 'Deux traversées de la Tamise. Moi, j’ai le mal de mer dans mon bain.',
  },
  'who-goes-there': {
    name: 'Qui va là ?',
    task: 'Dans une partie longue, jouer trois tickets secrets d’affilée, et s’échapper.',
    praise: 'Trois tickets secrets d’affilée. Mon plan n’est plus qu’un grand point d’interrogation.',
  },
  'the-full-set': {
    name: 'La totale',
    task: 'Prendre un taxi, un bus, un métro et un bateau dans la même partie, et s’échapper.',
    praise: 'Taxi, bus, métro, bateau. Il ne manquait que le pédalo.',
  },
  'one-for-the-album': {
    name: 'Souvenirs de vacances',
    task: 'Se faire voir dans deux lieux célèbres différents, et s’échapper quand même.',
    praise: 'Charmantes, ces photos de vacances. Pensez à m’envoyer celles de la prison.',
  },
  'afternoon-tea': {
    name: 'L’heure du thé',
    task: 'Passer par le palais de Buckingham et par Baker Street dans la même partie, et s’échapper.',
    praise: 'Un thé au palais, un biscuit au 221B. Et personne n’a pensé à m’inviter.',
  },
  'no-buses-tonight': {
    name: 'Service terminé',
    task: 'Gagner par une arrestation à un arrêt de bus.',
    praise: 'Cueilli à l’arrêt de bus. Il attendait depuis vingt minutes. Le bus aussi.',
  },
  'the-stakeout': {
    name: 'La planque',
    task: 'Être dans une station de métro à chaque apparition de Mister X, et gagner.',
    praise: 'Dans une station à chaque fois. Ce n’est pas de la chance. C’est un thermos et un bon manteau.',
  },
  'report-to-the-yard': {
    name: 'Au rapport !',
    task: 'Passer par Westminster pendant la poursuite, et gagner.',
    praise: 'Merci de votre visite. Mes biscuits sont repartis avec vous. Nous en reparlerons.',
  },
  'in-his-footsteps': {
    name: 'Sur ses traces',
    task: 'S’arrêter à deux arrêts où Mister X est déjà passé, et gagner.',
    praise: 'Vous l’avez suivi pas à pas. J’ai mal aux genoux rien que d’y penser.',
  },
  'no-third-photograph': {
    name: 'Deux photos, pas trois',
    task: 'Gagner avant la troisième apparition de Mister X.',
    praise: 'Coffré avant sa troisième photo. La presse est furieuse.',
  },
  'fresh-ground': {
    name: 'On n’y revient pas',
    task: 'Gagner sans jamais s’arrêter deux fois au même arrêt.',
    praise: 'Jamais deux fois au même arrêt. Votre prédécesseur a tourné une semaine autour de Holborn.',
  },
  'exact-change': {
    name: 'Faites l’appoint',
    task: 'Gagner avec un bus comme tout dernier trajet.',
    praise: 'Arriver à une arrestation par le 24. Il n’a jamais été aussi ponctuel.',
  },
  'going-underground': {
    name: 'Métro, boulot, menottes',
    task: 'Prendre le métro trois fois, et gagner.',
    praise: 'Trois trajets en métro. Vous sentez la poussière de frein et la victoire.',
  },
  'nowhere-to-run': {
    name: 'Pris en sandwich',
    task: 'Gagner avec un deuxième détective à un seul arrêt de là.',
    praise: 'Un pour l’attraper, un pour lui tenir le manteau. Ça, c’est de l’esprit d’équipe.',
  },
  'skates-on': {
    name: 'Briser la glace',
    task: 'S’arrêter à Somerset House, pour la patinoire, et gagner.',
    praise: 'Un triple axel, me dit-on. J’ai essayé une fois. Il a fallu une grue.',
  },
  'fresh-air': {
    name: 'Le grand air',
    task: 'Gagner sans prendre le métro.',
    praise: 'Pas un seul métro. Vous avez dû voir le ciel. C’est comment ?',
  },
  'they-come-in-threes': {
    name: 'Jamais deux sans trois',
    task: 'Prendre trois bus d’affilée, et gagner.',
    praise: 'Trois bus à la queue leu leu. Moi, j’en attends un depuis mars.',
  },
  'out-of-this-world': {
    name: 'Un autre monde',
    task: 'Gagner une partie dans le monde de Harry Potter ou dans celui de Barbie.',
    praise: 'Hors de ma juridiction, ça. Il va falloir remplir le formulaire rose.',
  },
  'camera-shy': {
    name: 'Pas de photos !',
    task: 'Gagner sans passer par un seul lieu célèbre.',
    praise: 'Tout Londres, et pas une carte postale. Ma sœur va être affreusement déçue.',
  },
  'a-bit-of-everything': {
    name: 'Un peu de tout',
    task: 'Prendre un taxi, un bus et le métro en trois déplacements d’affilée, et gagner.',
    praise: 'Taxi, bus, métro, et hop, hop, hop. Votre note de frais est une œuvre d’art.',
  },
  'table-for-one': {
    name: 'Une table pour un',
    task: 'S’arrêter à Chinatown pour des raviolis, et gagner.',
    praise: 'Vous m’avez rapporté un ravioli. Je l’ai versé au dossier. J’ai mangé le dossier.',
  },
  'missed-the-bus': {
    name: 'Tant pis pour le bus',
    task: 'Gagner sans prendre un seul bus.',
    praise: 'Pas un seul bus. Les chauffeurs ont écrit. Vous leur manquez.',
  },
  'the-scenic-route': {
    name: 'Le chemin des écoliers',
    task: 'S’arrêter dans quatre lieux célèbres différents, et gagner.',
    praise: 'Quatre monuments et une victoire. C’était une mission, pas une excursion.',
  },
  elementary: {
    name: 'Élémentaire',
    task: 'S’arrêter à Baker Street, et gagner.',
    praise: 'Vous avez demandé de l’aide au 221B ? On ne parle pas du 221B.',
  },
};

const openings: Wording['orders']['openings'] = [
  'Trois missions pour vous cette semaine. Lisez-les, accomplissez-les, puis mangez cette lettre. Je l’ai fait imprimer sur du papier de riz.',
  'Mon bureau a des fuites, vos ordres arrivent donc par la poste. Il y en a trois. Le rond marron, c’est du thé.',
  'Mister X mijote quelque chose. Vous aussi, si on vous demande. Voici quoi.',
  'La direction veut des résultats. Moi, je veux un sandwich. Occupez-vous des résultats.',
  'Gratin s’est porté volontaire à votre place. Il a pointé le doigt vers vous, puis il est parti en courant.',
  'Tout le Yard a reçu les trois mêmes ordres. Vous êtes la seule personne qui lira jusqu’ici.',
  'J’ai scellé cette lettre à la cire, pour que seul un fin limier puisse l’ouvrir. Bravo.',
  'Nouvelle semaine, nouveaux ordres. Les anciens sont derrière le radiateur, si ça vous intéresse.',
];

const postscripts: Wording['orders']['postscripts'] = [
  'P.-S. Oui, dans l’une de ces missions, vous jouez Mister X. Pour attraper un rat, il faut penser comme un rat. Attention aux égouts.',
  'P.-S. Ne donnez rien au pigeon sur mon rebord de fenêtre. Il est en mission d’infiltration.',
  'P.-S. Si on vous arrête, je ne vous connais pas. Si vous gagnez, je vous ai tout appris.',
  'P.-S. Cerfa dit que c’est contraire au règlement. Cerfa dit la même chose des escaliers.',
  'P.-S. Accomplissez les trois et j’y mets mon sceau. C’est un beau sceau. Il m’a coûté une fortune.',
];

const signOffs: Wording['orders']['signOffs'] = [
  'Les trois ? En une semaine ? J’ai dit à tout le monde que c’était mon idée.',
  'Trois sur trois. Je me suis levé en l’apprenant. Puis je me suis rassis.',
  'Toute la lettre, sans une rature. Voici mon sceau. Ne le mettez pas au soleil.',
  'Le compte est bon. J’ai peut-être versé une larme. Il y avait de la poussière.',
];

const addressed: Wording['orders']['addressed'] = {
  fugitive: 'Dans la peau de Mister X',
  detective: 'Côté détectives',
  either: 'Dans un camp ou dans l’autre',
};

const seals: Wording['orders']['seals'] = {
  umbrella: 'Le Parapluie',
  bowler: 'Le Chapeau melon',
  teapot: 'La Théière',
  magnifier: 'La Loupe',
  pigeon: 'Le Pigeon',
  whistle: 'Le Sifflet',
  key: 'Le Passe-partout',
  helmet: 'Le Casque de bobby',
};

/** "du 21 au 27 décembre", "du 28 décembre au 3 janvier", and the first of a month is "1er". */
function dates(from: Date, to: Date): string {
  const month = (date: Date) => date.toLocaleDateString('fr-FR', { month: 'long', timeZone: 'UTC' });
  const day = (date: Date) => (date.getUTCDate() === 1 ? '1er' : String(date.getUTCDate()));
  const start = month(from) === month(to) ? '' : ` ${month(from)}`;
  return `du ${day(from)}${start} au ${day(to)} ${month(to)}`;
}

const share: Wording['orders']['share'] = {
  title: (week, count) => `Ordres scellés, semaine ${week} : ${count} missions sur ${count} 🏅`,
  dare: 'Et toi, tu sais obéir aux ordres ?',
};

const envelope: Wording['orders']['envelope'] = {
  name: 'Ordres scellés',
  fresh: 'Nouveau cette semaine',
  progress: (done, of) => `${done} sur ${of}`,
  complete: 'Tout est fait',
  breakSeal: 'Briser le sceau',
  later: 'Laisser pour plus tard',
};

const playAs: Record<OrderSide, string> = {
  fugitive: 'Jouer Mister X',
  detective: 'Jouer un détective',
  either: 'Jouer dans un camp ou dans l’autre',
};

function daysLeft(days: number, complete: boolean): string {
  if (complete) return days === 1 ? 'Nouveaux ordres demain' : `Nouveaux ordres dans ${days} jours`;
  return days === 1 ? 'Dernier jour' : `Encore ${days} jours`;
}

const letter: Wording['orders']['letter'] = {
  from: 'De l’inspecteur principal Mudge',
  title: 'Vos ordres',
  week: (week, during) => `Semaine ${week} : ${during}`,
  close: 'Ranger la lettre',
  done: 'Fait',
  play: 'Jouer',
  playLabel: (side, order) => `${playAs[side]} : ${order}`,
  earned: (seal) => ({ before: 'Sceau obtenu : ', strong: seals[seal], after: '. Il est classé au dossier.' }),
  signature: 'Mudge',
  daysLeft,
};

const shelf: Wording['orders']['shelf'] = {
  title: (count) => `Sceaux de Mudge : ${count}`,
  waiting: 'Accomplis les trois ordres scellés de la semaine pour l’obtenir.',
  week: (week) => `Semaine ${week}`,
};

export const orders: Wording['orders'] = {
  jobs,
  openings,
  postscripts,
  signOffs,
  addressed,
  seals,
  dates,
  share,
  envelope,
  letter,
  shelf,
};

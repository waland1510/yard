import type { GameLength } from '@yard/shared-utils';
import type { Reader } from '../facts';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { allOf, stops } from './numbers';
import { cityOf } from './places';
import { table } from './table';
import { themes } from './themes';
import { countTickets, ofRide, rideForms, ticketForms } from './tickets';

type Settings = Wording['settings'];

const sound: Settings['sound'] = {
  title: 'Son',
  allMuted: 'Tous les sons sont coupés.',
  unmute: 'Rétablir',
  music: { name: 'Musique', says: 'L’orchestre de jazz derrière la poursuite', volume: 'Volume de la musique' },
  effects: { name: 'Bruitages', says: 'Rues, monuments, tickets et alarmes', volume: 'Volume des bruitages' },
  voices: { name: 'Voix', says: 'Le central et l’équipe', volume: 'Volume des voix' },
  percent: (amount) => `${amount} pour cent`,
  off: 'Coupé',
};

const journeys: Settings['journeys'] = {
  title: 'Trajets',
  cinematic: { name: 'Cinéma', says: 'Profite de tout le voyage. Passe quand tu veux.' },
  quick: { name: 'Rapide', says: 'Un bref fondu entre deux arrêts.' },
  instant: { name: 'Immédiat', says: 'Droit au prochain arrêt. On ne lambine pas.' },
};

const PICTURES = { low: 'Fluide', high: 'Superbe' };

const pictures: Settings['pictures'] = {
  title: 'Vue de rue',
  auto: {
    name: 'Automatique',
    says: (picked) => `Choisit pour toi. Sur cet appareil : ${PICTURES[picked]}.`,
  },
  low: {
    name: PICTURES.low,
    says: 'Lumières plus simples. Utile si la rue saccade ou si la batterie est à plat.',
  },
  high: {
    name: PICTURES.high,
    says: 'Lampes qui luisent, ombres douces et pluie. Demande plus à ton appareil.',
  },
};

const maps: Settings['maps'] = {
  title: 'Plan',
  night: { name: 'Plan de nuit', says: 'La ville la nuit, dessinée pour le jeu' },
  google: { name: 'Plan Google', says: 'Les vraies rues, avec photos à explorer' },
  googleFailed: 'Google Maps ne répond pas pour le moment',
  wrongCity: 'Il montre Londres, et ici, on est à Toronto',
};

const season: Settings['season'] = {
  title: 'Saison',
  auto: 'Suivre le calendrier',
  none: 'Les rues habituelles',
  says: 'Seul le décor change. Les missions suivent le calendrier.',
};

const oneDecimal = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const walking: Settings['walking'] = {
  title: 'À pied',
  sensitivity: { name: 'Vitesse du regard', says: 'À quelle vitesse la vue tourne' },
  view: { name: 'Champ de vision', says: 'Plus large, il montre plus de rue d’un coup' },
  inverted: { name: 'Regard inversé', says: 'Vers le haut pour voir en bas, comme en avion' },
  bobbing: { name: 'Balancement', says: 'La vue oscille un peu à chaque pas' },
  degrees: (amount) => `${amount} degrés`,
  factor: (amount) => `${oneDecimal.format(amount)}×`,
};

const atTheTable: Settings['atTheTable'] = {
  broadcast: {
    gap: (n: number) => `À ${stops(n)} du dernier signalement`,
    lost: (name: string) => `Un ticket secret. On perd la trace de ${name}.`,
    create: 'Créer un lien spectateur',
    about: 'Spectateurs · 24 h · Les déplacements cachés restent secrets',
    share: 'Partager le lien spectateur',
    watch: 'Suivre la poursuite',
    connecting: 'Connexion…',
    failed: 'Échec de la création. Touchez pour réessayer.',
    expired: 'Diffusion terminée ou lien invalide.',
    retry: 'Reconnexion…',
    live: 'En direct',
    replay: 'Ralenti',
    back: 'Retour au direct',
    final: 'Résultat',
    result: 'Revoir le résultat',
    round: 'Tour',
    waiting: 'En attente du premier coup',
    hidden: 'Hors radar',
    sighting: 'En vue',
    near: 'À un arrêt du dernier signalement',
    trail: 'Retour au lieu du dernier signalement',
    squad: 'Victoire de la brigade',
    escaped: 'Évasion réussie',
    overhead: 'Vue aérienne',
    voice: 'Commentaire audio',
    home: 'Accueil',
    history: 'Revoir un coup',
  },
  title: 'Autour de la table',
  invite: 'Inviter un ami',
  copied: 'Lien copié',
  game: (code) => `Partie ${code}`,
  call: 'Rejoindre l’appel',
  callAbout: 'Voix et vidéo avec tes amis',
  talking: (count) => `${count} déjà en ligne`,
  pair: 'Associer ton téléphone',
  pairAbout: 'La rue sur ton téléphone, le plan ici',
  chatter: { name: 'Bavardages de l’équipe', says: 'Les remarques des joueurs IA sur la radio de la police' },
  commentaries: {
    'hunger-games': { name: 'Commentaire en direct', says: 'Caesar et Claudius commentent toute la poursuite' },
    toronto: { name: 'Annonces en station', says: 'Le haut-parleur explique le retard. Gord n’en croit pas un mot.' },
  },
};

const help: Settings['help'] = {
  title: 'Aide',
  rules: 'Règles du jeu',
  tour: 'Faire la visite',
  tourAbout: 'Une courte visite guidée, dans un nouvel onglet',
  keysTitle: 'Touches',
  keys: {
    walk: ['ZQSD', 'Marcher. Les flèches marchent aussi, et font tourner'],
    run: ['Maj', 'Courir, tant que tu appuies'],
    jump: ['Espace', 'Sauter, ou passer un trajet'],
    crouch: ['C', 'S’accroupir, tant que tu appuies'],
    use: ['E', 'Monter dans ce que tu regardes, ou partir si tu y es déjà'],
    closer: ['W', 'Regarder de plus près, tant que tu appuies. Le clic droit aussi'],
    torch: ['F', 'Allumer ou éteindre la lampe de poche'],
    h: ['H', 'Afficher ou cacher ces touches'],
    tab: ['Tab', 'Ouvrir le plan depuis la rue'],
    m: ['M', 'Voir tes trajets'],
    space: ['Espace', 'Passer ce trajet'],
    s: ['S', 'Activer ou couper le son'],
    o: ['O', 'Réglages'],
    esc: ['Échap', 'Libérer la souris'],
  },
};

const leaving: Settings['leaving'] = {
  open: 'Quitter la partie',
  title: 'Quitter cette partie ?',
  about: 'L’IA garde ta place au chaud. « Reprendre la partie », sur la page d’accueil, te ramène ici.',
  aboutDemo: 'C’est une démo : la partie s’arrête ici.',
  stay: 'Continuer à jouer',
  leave: 'Quitter',
};

const pairing: Settings['pairing'] = {
  needsServer: 'Rejoins d’abord une vraie partie. L’association passe par le serveur.',
  asking: 'Demande d’un code…',
  picture: 'QR code d’association',
  about: 'Vise ce code avec l’appareil photo de ton téléphone, ou ouvres-y le lien.',
  link: 'Lien d’association',
  copy: 'Copier',
  copied: 'Copié',
  waiting: 'En attente de ton téléphone…',
  offline: 'L’ordinateur a perdu la connexion. Réessaie quand elle sera revenue.',
  paired: 'Téléphone associé',
  lost: 'Téléphone perdu',
  unpair: 'Dissocier',
  unpairHint: 'Ne plus jouer sur deux écrans',
};

const LENGTHS: Record<GameLength, string> = { quick: 'Partie rapide', full: 'Partie longue' };

const rules: Settings['rules'] = {
  title: 'Règles du jeu',
  close: 'Fermer les règles',
  lesson: 'Plutôt apprendre sur le terrain ? Joue ta première affaire',
  sections: (theme, game, other) => {
    const x = themes[theme].culprit;
    const [taxi, bus, underground, river] = (['taxi', 'bus', 'underground', 'river'] as const).map((kind) =>
      rideForms(theme, kind)
    );
    const { detective, culprit } = game.tickets;
    const button = (reader: Reader) => table.map.whereIs({ role: 'culprit', theme, name: x, typed: false }, reader);
    const secret = ticketForms(theme, ['secret']);
    const double = ticketForms(theme, ['double']);
    return [
      {
        title: 'But du jeu',
        items: [
          `${x} se cache quelque part dans ${cityOf(theme)}, et jusqu’à cinq détectives sont à ses trousses.`,
          `Les détectives gagnent en arrivant sur l’arrêt de ${x}, ou en coinçant ${x} : plus aucun trajet possible quand vient son tour.`,
          `${x} gagne en restant en liberté pendant les ${game.rounds}\u00a0tours, ou si tous les détectives sont bloqués.`,
        ],
      },
      {
        title: 'Déroulement',
        items: [
          'Chacun commence sur un arrêt différent, tiré au sort.',
          `À chaque tour, ${x} joue en premier, puis chaque détective dans l’ordre. Même au dernier tour.`,
          `Un déplacement suit une ligne jusqu’à l’arrêt voisin et coûte le ticket qui va avec : ${taxi.name} (jaune), ${bus.name} (vert) ou ${underground.name} (rouge).`,
          'Deux détectives ne peuvent pas occuper le même arrêt. Un détective sans ticket utile passe son tour.',
        ],
      },
      {
        title: 'Tickets',
        items: [
          `Chaque détective commence avec ${countTickets(theme, 'taxi', detective.taxiTickets)}, ${detective.busTickets} ${ofRide(theme, 'bus')} et ${detective.undergroundTickets} ${ofRide(theme, 'underground')}. Quand il n’y en a plus, il n’y en a plus.`,
          `${x} commence avec ${countTickets(theme, 'taxi', culprit.taxiTickets)}, ${culprit.busTickets} ${ofRide(theme, 'bus')}, ${culprit.undergroundTickets} ${ofRide(theme, 'underground')}, ${countTickets(theme, 'secret', culprit.secretTickets ?? 0)} et ${countTickets(theme, 'double', culprit.doubleTickets ?? 0)}.`,
        ],
      },
      {
        title: `Les ruses de ${x}`,
        items: [
          `Personne ne sait où est ${x}, sauf aux tours ${allOf(game.reveals.map(String))}. Là, tout ${cityOf(theme)} est au courant.`,
          `${capital(secret.un)} cache le transport choisi par ${x}.`,
          `${capital(double.un)} permet à ${x} de jouer deux déplacements d’affilée.`,
          `${capital(river.le)} (ligne bleue en pointillé) est réservé à ${x}, et coûte toujours ${secret.un}.`,
        ],
      },
      {
        title: 'Lire le plan',
        items: [
          `Côté détectives, appuie sur « ${button('squad')} » : tous les arrêts où ${x} pourrait être s’allument.`,
          `Dans la peau de ${x}, appuie sur « ${button('fugitive')} » : tu vois les mêmes lampes, et combien d’arrêts les détectives auraient à fouiller après chaque ticket.`,
          'Sur le plan de nuit, survole un arrêt pour voir où l’on peut aller ensuite. Sur un écran tactile, appuie longuement dessus.',
        ],
      },
      {
        title: LENGTHS[other.length],
        items: [
          `Une ${LENGTHS[other.length].toLowerCase()} dure ${other.rounds}\u00a0tours, avec des apparitions aux tours ${allOf(other.reveals.map(String))} et ${other.length === 'quick' ? 'moins' : 'plus'} de tickets.`,
        ],
      },
      {
        title: 'Commandes',
        items: [
          'Dans la rue, regarde autour de toi et marche avec les flèches, ZQSD ou, sur un écran tactile, le stick. Clique sur un véhicule ou une station, ou appuie sur E, pour partir. H affiche toutes les touches.',
          'Sur le plan, clique sur un arrêt allumé pour y aller. Sur le plan Google, un clic droit sur un arrêt ouvre Street View.',
          'Passe de l’un à l’autre en haut de l’écran, ou avec Tab dans la rue. La touche M affiche tes trajets.',
        ],
      },
    ];
  },
};

export const settings: Settings = {
  title: 'Réglages',
  back: 'Retour aux réglages',
  close: 'Fermer les réglages',
  sound,
  journeys,
  pictures,
  maps,
  season,
  walking,
  atTheTable,
  help,
  leaving,
  pairing,
  rules,
};

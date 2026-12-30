import type { GameLength } from '@yard/shared-utils';
import type { ThemeName } from '../../core/theme-registry';
import type { Ride, Wait } from '../en/table';
import type { Person, Ticket } from '../facts';
import type { Wording } from '../wording';
import { de } from './grammar';
import { rounds, roundsInFigures, stops, stopsInFigures } from './numbers';
import { called, fugitiveGender } from './people';
import { cityOf, placeOf, places } from './places';
import { themes } from './themes';
import { countTickets, rideForms, ticketForms } from './tickets';

type Table = Wording['table'];

const { labelOf } = places;
const label = (theme: ThemeName, kind: Ticket) => themes[theme].transportation[kind];
const agrees = ({ theme }: Person, he: string, she: string) => (fugitiveGender(theme) === 'f' ? she : he);

function wait({ rounds: away, nextMove }: Wait): string {
  if (away === 0) return 'ce tour-ci';
  if (nextMove) return 'au prochain coup';
  return away === 1 ? 'au prochain tour' : `dans ${rounds(away)}`;
}

const LENGTHS: Record<GameLength, string> = { quick: 'Partie rapide', full: 'Partie longue' };
const lasts = (total: number, minutes: number) => `${roundsInFigures(total)}, environ ${minutes}\u00a0minutes`;

const length: Table['length'] = {
  names: LENGTHS,
  lasts,
  line: (game, total, minutes) => `${LENGTHS[game]} : ${lasts(total, minutes)}`,
};

const isStanding = (guard: Person) => `${called(guard).opening} est déjà sur place`;
const noTicketFor = ({ paying, to }: Ride) => `Plus ${de(ticketForms(to.theme, [paying]).name)}`;
const leftAfter = ({ left, paying, to }: Ride) =>
  left === 1 ? ticketForms(to.theme, [paying]).last : `il en restera ${left - 1}`;
const way = ({ by, to }: Ride) => `${label(to.theme, by)} vers ${placeOf(to).le}, arrêt ${to.node}`;

const rides: Table['rides'] = {
  row: (ride) => {
    if (ride.guard) return `${way(ride)}. Bloqué : ${called(ride.guard).le} est déjà sur place`;
    return `${way(ride)}. ${ride.left > 0 ? `Il te reste ${countTickets(ride.to.theme, ride.paying, ride.left)}` : noTicketFor(ride)}`;
  },
  refusal: (ride) => (ride.guard ? isStanding(ride.guard) : noTicketFor(ride)),
  cost: ({ paying, to }) => countTickets(to.theme, paying, 1),
  leftAfter,
  setOff: { click: 'ou clique pour partir', tap: 'Touche pour partir' },
  walkOut: 'Sors et regarde autour',
  sign: (ride) => {
    if (ride.guard) return `${way(ride)}. ${isStanding(ride.guard)}`;
    if (ride.left <= 0) return `${way(ride)}. ${noTicketFor(ride)}`;
    return `${way(ride)}. ${countTickets(ride.to.theme, ride.paying, 1)}, ${leftAfter(ride)}`;
  },
  tooltip: (to, ways) => {
    const guard = ways.find((ride) => ride.guard)?.guard;
    if (guard) return `${labelOf(to)}\n${isStanding(guard)}`;
    const lines = ways.map((ride) => {
      const own = ride.paying === ride.by;
      const paidWith = own ? 'ticket' : ticketForms(to.theme, [ride.paying]).name;
      if (ride.left <= 0) return `${label(to.theme, ride.by)}, plus ${de(paidWith)}`;
      return `${label(to.theme, ride.by)}, ${own ? '' : `${paidWith}, `}${leftAfter(ride)}`;
    });
    return [labelOf(to), ...lines].join('\n');
  },
};

const moves: Table['moves'] = {
  label: 'Trajets possibles',
  title: 'Trajets',
  count: (count) => `Trajets : ${count}`,
  notYet: 'Ce n’est pas encore à toi. Tes trajets s’ouvriront à ton tour.',
  guarded: (guard) => `${called(guard).opening} est là`,
  noTicket: 'sans ticket',
  left: (count) => `×${count}`,
};

const dock: Table['dock'] = {
  label: 'Panneau de jeu',
  collapse: 'Replier le panneau',
  expand: 'Déplier le panneau',
  caseName: (code) => `Affaire ${code}`,
  title: (name, round, of) => `${name} · Tour ${round}/${of}`,
  squad: 'Équipe',
  trail: 'Piste',
  trailRound: (round) => `T${round}`,
  rail: (round, of) => `T ${round} / ${of}`,
  waiting: 'En attente de la partie…',
};

const briefing: Table['briefing'] = {
  label: 'Point de situation',
  nextReveal: 'Réapparition',
  wait,
  noneLeft: 'plus aucune',
  lastSeen: 'Dernier signe',
  round: (round) => `tour ${round}`,
  notYet: 'pas encore',
  since: 'Depuis',
  soFar: 'Jusqu’ici',
  none: 'rien',
  tickets: 'Tes tickets',
};

const paid = (theme: ThemeName, by: Ticket, double: boolean) =>
  `${label(theme, by)}${double ? `, ${label(theme, 'double')}` : ''}`;

const seats: Table['seats'] = {
  ai: 'IA',
  you: 'TOI',
  turn: 'JOUE',
  backToYours: 'Revenir à ta place',
  viewAs: (who) => `Voir le plateau par les yeux ${called(who).de}`,
  lastTicket: 'Dernier ticket',
  tickets: (theme, kind, count) => `${label(theme, kind)} : ${count}`,
};

const trail: Table['trail'] = {
  title: (fugitive) => `Piste ${called(fugitive).de}`,
  reveals: (on) => `À vue : ${on.join(', ')}`,
  paid,
  paidIn: (round, theme, by, double) => `Tour ${round} : ${paid(theme, by, double)}`,
  paidAt: (at, by, double) => `${paid(at.theme, by, double)}, ${labelOf(at)}`,
  played: 'joué',
  reveal: 'à vue',
  current: 'en cours',
};

const turn: Table['turn'] = {
  yours: 'À toi de jouer',
  of: (who) => `${called(who).opening} joue`,
};

const pills: Table['pills'] = {
  round: 'Tour',
  roundOf: (round, of) => `Tour ${round} sur ${of}`,
  over: 'Partie terminée',
  map: 'Plan',
  street: 'Rue',
  toMap: 'Ouvrir le plan',
  toStreet: 'Passer à la vue de rue',
  tabKey: 'Tab',
  spaceKey: 'Espace',
  skip: 'Passer',
  skipRide: 'Passer le trajet',
  seenNow: (fugitive, round) => `${fugitive.name} ${agrees(fugitive, 'repéré', 'repérée')} · tour ${round}`,
  seenNext: (fugitive, when) => `${fugitive.name} apparaît ${wait(when)}`,
  demo: 'Démo',
  demoHint: 'Ici, ni serveur ni joueurs IA',
};

const specials: Table['specials'] = {
  secretHint: 'Cache ton moyen de transport pour ce déplacement',
  doubleHint: 'Joue deux déplacements d’affilée à ce tour',
  secondMove: 'Joue ton second déplacement',
  gifts: {
    classic: [
      { note: 'Une moustache de rechange. Ne portez pas les deux.', from: 'Votre tailleur' },
      { note: 'Des sandwichs. Ceux au fromage sont des leurres.', from: 'Maman' },
      { note: 'À brûler après lecture. Attention aux rideaux.', from: 'Un ami au Yard' },
      { note: 'Un parapluie, non réclamé depuis 1887. Il vous va bien.', from: 'Les Objets trouvés' },
      { note: 'Le loyer, c’est vendredi. Tâchez de rester en liberté.', from: 'Votre logeuse' },
    ],
    'harry-potter': [
      { note: 'Sors la cape, Bella. Pas le rire.', from: 'Narcissa' },
      { note: 'Invisible ne veut pas dire silencieuse.', from: 'Lucius' },
      { note: 'Cape en prêt. Toute trace de brûlure sera facturée.', from: 'Barjow et Beurk' },
      { note: 'On voit tes bottes. Elles te ressemblent.', from: 'Narcissa' },
      { note: 'Cessez d’ensorceler le hibou. Ce n’est que le courrier.', from: 'La Poste aux hiboux' },
    ],
    barbie: [
      { note: 'Lunettes de soleil à l’intérieur. Personne ne demandera.', from: 'Ta styliste' },
      { note: 'La moustache, c’est sous le nez, ma belle.', from: 'Le bar à perruques' },
      { note: 'Nouvelle coiffure, nouveau nom, même éclat.', from: 'Ta styliste' },
      { note: 'Si on te demande, tu es une lampe.', from: 'Ta meilleure amie' },
      { note: 'Les paillettes ne déguisent personne. Mets-en quand même.', from: 'Ta meilleure amie' },
    ],
    'hunger-games': [
      { note: 'Une rose fraîche. L’ancienne avait l’air nerveuse.', from: 'Votre jardinier' },
      { note: 'Disparaissez avec élégance, monsieur. Menton levé !', from: 'Effie' },
      { note: 'C’est de la soupe. Elle a été goûtée. Deux fois.', from: 'Les cuisines' },
      { note: 'Des gants blancs. Évitez de toucher au Capitole.', from: 'Votre tailleur' },
      { note: 'Souriez, monsieur. Vous êtes en direct dans douze districts.', from: 'Caesar' },
    ],
    toronto: [
      { note: 'On tient à trois dans ce manteau. J’ai vérifié.', from: 'Ton tailleur' },
      { note: 'Prends la navette. Personne ne la trouve jamais.', from: 'Un habitué' },
      { note: 'Un demi-donut. Désolé pour l’autre moitié.', from: 'Ton cousin' },
      { note: 'Un ticket de correspondance, de 1987. Essaie quand même.', from: 'Gord' },
      { note: 'Nouveau couvercle sur la poubelle verte. Bon courage.', from: 'La mairie' },
    ],
  },
};

const cards: Table['cards'] = {
  button: 'Carte',
  ready: 'Carte prête',
  hint: 'Laisse ici un petit mot aux détectives qui passeront',
  leaving: (taunt) => `Carte à laisser : « ${taunt} » Clique pour la reprendre.`,
  label: 'Laisser une carte',
  title: 'Laisse une carte à cet arrêt',
  about: 'Qui la trouvera saura aussi à quel tour tu étais ici.',
  own: 'Écris la tienne',
  ownLabel: 'Écris ta propre carte',
  use: 'Choisir',
  putAway: 'Ranger la carte',
  postmark: 'Tour',
  postmarkAtStart: 'Départ',
};

const lastSeen = (roundsAgo: number) =>
  roundsAgo === 0 ? 'Était ici à l’instant' : `Était ici il y a ${rounds(roundsAgo)}`;

const map: Table['map'] = {
  city: cityOf,
  mottoes: {
    classic: 'au clair de lune',
    'harry-potter': 'sorciers seulement',
    barbie: 'au clair de rêve',
    'hunger-games': 'ordre du Capitole',
    toronto: 'retards à prévoir',
  },
  river: (theme) => (theme === 'toronto' ? 'L’immense Don' : 'La Tamise'),
  label: (theme) => `Plan de ${cityOf(theme)} la nuit`,
  piece: (who, at) => `${called(who).opening}, ${labelOf(at)}`,
  youAreHere: (at) => `Tu es ici : ${labelOf(at)}`,
  tag: (round) => `tour ${round}`,
  lastSeen,
  lastSeenAt: (roundsAgo, at) => `${lastSeen(roundsAgo)} : ${labelOf(at)}`,
  whereIs: (fugitive, reader) => (reader === 'fugitive' ? 'Ce qu’ils savent' : `Où est ${fugitive.name} ?`),
  whereIsHint: (fugitive, reader) =>
    reader === 'fugitive'
      ? 'Allume tous les arrêts où les détectives pourraient te chercher'
      : `Allume tous les arrêts où ${fugitive.name} pourrait être`,
  dispatch: { closing: 'L’étau se resserre !', lock: 'Un seul arrêt possible !', near: 'À un arrêt du signalement !' },
  couldBeAt: stopsInFigures,
  afterMove: 'Après ton coup',
  afterMoveHint: 'Combien d’arrêts ils auraient à fouiller, selon le ticket',
  afterRide: (theme, paying, count) => `${label(theme, paying)} : ${stopsInFigures(count)}`,
  pin: 'Épingler un arrêt',
  pinning: 'Choisis un arrêt',
  pinHint: 'Montre ton intuition à l’équipe. Touche ton épingle pour la retirer.',
  key: 'Légende',
  roadsOn: 'Survole un arrêt pour voir où l’on peut aller ensuite',
  roadsOnTouch: 'Appuie longuement sur un arrêt pour voir où l’on peut aller ensuite',
  googleFailed: 'Google Maps ne répond pas, voici donc le plan de nuit',
  lookAround: 'Regarder autour',
  lookAroundHint: 'Clic droit sur un arrêt pour y jeter un œil',
  streetViewHint: 'Clic droit sur un arrêt pour ouvrir Street View',
  streetView: 'Vue de rue',
  close: 'Fermer',
  tours: {
    stops: 'Arrêts',
    stopsHint: (count) => `Visite les ${count} arrêts, une photo à la fois`,
    pubs: 'Pubs',
    pubsHint: 'Visite 815 pubs de Londres. Pour les besoins de l’enquête.',
    place: (name, number, of) => `${name} (${number}/${of})`,
    previous: 'Retour',
    next: 'Suivant',
  },
  coin: (detective) => (detective === null ? 'X' : `D${detective}`),
};

const street: Table['street'] = {
  preparing: (theme) => (theme === 'toronto' ? 'Prochaine rue dans deux minutes…' : 'Le brouillard se lève…'),
  preparingLong: 'La première visite prend un instant. Ensuite, les rues arrivent tout de suite.',
  here: 'Tu es ici',
  tickets: 'Tes tickets',
  lookHint: 'Clique dans la rue pour regarder autour de toi',
  thumb: { walk: 'Marcher', jump: 'Sauter', crouch: 'S’accroupir', torch: 'Lampe de poche' },
};

const intro: Table['intro'] = {
  kicker: 'Scotland Yard · À la première personne',
  title: 'Entre en chasse',
  text: (theme) =>
    theme === 'toronto'
      ? 'Toronto t’attend. Toronto a l’habitude.'
      : 'Londres t’attend. Repère les lieux avant que les lieux ne te repèrent.',
  controls: 'Commandes de la vue de rue',
  mouse: [
    ['Souris', 'Regarder autour de toi'],
    ['↑ ← ↓ →', 'Marcher et tourner, courir avec Maj. Z Q S D marchent aussi'],
    ['E', 'Monter dans ce que tu regardes. Un clic suffit aussi'],
    ['H', 'Voir toutes les touches'],
    ['Échap', 'Libérer la souris'],
  ],
  touch: [
    ['Glisser', 'Regarder autour de toi'],
    ['Stick', 'Marcher, et courir tout au bord'],
    ['Toucher', 'Choisir un véhicule'],
  ],
  enter: 'Descendre dans la rue',
  outside: 'Ou clique à côté de cette carte pour commencer',
};

const sighting: Table['sighting'] = {
  label: 'Apparition',
  band: 'Fréquence de la police',
  bandForFugitive: 'Fréquence de la police, interceptée',
  corner: (round) => `Tour ${round}`,
  kicker: (fugitive) => `${fugitive.name} ${agrees(fugitive, 'repéré', 'repérée')}`,
  kickerForFugitive: 'Tu es dans le viseur',
  at: (stop, near) => `Arrêt ${stop.node}, près ${placeOf(near).de}`,
  arrived: (theme, by) => (by ? `Arrivée ${rideForms(theme, by).en}` : 'Arrivée incognito'),
  nearest: (hunter, away) => `${called(hunter).opening} est à ${stops(Math.max(1, away))}`,
  next: (away) => `Prochaine apparition dans ${rounds(away)}`,
  suspect: 'Suspect',
  live: 'Direct',
  still: 'Cliché',
  camera: (number) => `Cam ${number}`,
  searching: 'Recherche…',
  skip: 'Passer',
  portrait: {
    classic: 'Recherché par le Yard',
    'harry-potter': 'Recherchée par le ministère',
    barbie: 'Paparazzée !',
    'hunger-games': 'Président de Panem',
    toronto: 'Prière de ne pas nourrir',
  },
};

const toasts: Table['toasts'] = {
  dismiss: 'Fermer',
  confirmed: 'Central · Apparition confirmée',
  escaped: (fugitive) => `${fugitive.name} a quitté la ville`,
  captured: (fugitive) => `${fugitive.name} ${agrees(fugitive, 'capturé', 'capturée')} !`,
  over: 'Partie terminée',
  connection: (theme) =>
    theme === 'toronto' ? 'Problème de signal. Arrêt en pleine voie…' : 'Friture sur la ligne du Yard. Ne quitte pas…',
  notYourTurn: (who) => `Minute, papillon ! C’est au tour ${called(who).de}.`,
};

const refusals: Table['refusals'] = {
  'no-ticket': 'Tu n’as plus de ticket pour ce trajet',
  'detective-collision': 'Un détective occupe déjà la place',
  'node-occupied': 'Un détective occupe déjà la place',
  'invalid-connection': 'Rien ne va d’ici à là-bas',
  'not-your-turn': 'Ce n’est pas encore ton tour',
  'no-secret-tickets': 'Tu n’as plus de ticket secret',
  'no-double-tickets': 'Tu n’as plus de double tour',
  'no-second-half': 'De là-bas, pas de second déplacement possible. Garde ton double.',
  'river-not-allowed': 'Le fleuve est interdit aux détectives',
  'secret-not-allowed': 'Les détectives n’ont pas de tickets secrets. Officiellement.',
  'double-not-allowed': 'Un détective ne joue pas deux fois d’affilée',
  'no-such-node': 'Cet arrêt n’est sur aucun de nos plans',
};

const phone: Table['phone'] = {
  lost: 'Ton autre écran ne répond plus. Tu peux continuer ici.',
  moveThere: 'Joue ton déplacement sur ton téléphone',
  connecting: 'Connexion à l’ordinateur…',
  pairAgain:
    'Sur l’ordinateur, choisis « Dissocier » si le bouton est là, puis « Associer ton téléphone » dans les Réglages.',
};

const lobby: Table['lobby'] = {
  title: 'Qui est de la partie ?',
  about: 'Envoie le lien à tes amis. L’IA joue les places libres, et rend la main si quelqu’un arrive en retard.',
  you: 'Toi',
  ready: 'En place',
  ai: 'IA',
  empty: 'Place libre',
  invite: 'Inviter des amis',
  copied: 'Lien copié',
  start: 'Commencer',
  starting: 'C’est parti…',
  aiPlays: (empty) => (empty === 1 ? 'L’IA joue la place libre' : `L’IA joue les ${empty} places libres`),
};

const join: Table['join'] = {
  invited: 'On t’attend dans la partie',
  pick: 'Choisis une place libre. Si l’IA l’occupe, elle te laisse la main.',
  full: 'Toutes les places sont prises. Il s’en libère une dès que quelqu’un part.',
  aiPlays: 'L’IA joue',
  takenBy: (player) => `Place prise par ${player ?? 'quelqu’un d’autre'}`,
  taken: (player) => (player ? `prise · ${player}` : 'prise'),
  name: 'Ton nom',
  enter: 'Rejoindre la partie',
};

const invite: Table['invite'] = {
  message: 'Viens m’aider à attraper Mister X. Je t’ai gardé une place :',
  label: 'Inviter un ami',
  hint: 'Inviter un ami dans cette partie',
  copied: 'Lien d’invitation copié',
  failed: 'Impossible de copier le lien',
};

const call: Table['call'] = {
  label: 'Participants à l’appel',
  join: 'Rejoindre',
  joining: 'Connexion…',
  others: (count) => `${count} en ligne`,
  you: 'Toi',
  mute: 'Couper le micro',
  unmute: 'Rétablir le micro',
  muted: 'Micro coupé',
  cameraOn: 'Allumer la caméra',
  cameraOff: 'Couper la caméra',
  show: 'Afficher l’appel',
  collapse: 'Réduire l’appel',
  leave: 'Quitter l’appel',
  connecting: 'connexion…',
  errors: {
    audioOnly: 'Pas de caméra, tu participes donc à la voix',
    insecure: 'La caméra et le micro exigent HTTPS ou localhost',
    neither: 'Ni caméra ni micro, mais tu peux regarder et écouter',
    camera: 'Caméra indisponible',
    microphone: 'Micro indisponible',
  },
};

const impersonation: Table['impersonation'] = {
  kicker: 'TU JOUES',
  back: 'Revenir à ta place',
};

const serverWait: Table['serverWait'] = {
  title: 'On réveille Scotland Yard…',
  slow: 'Quand la nuit est calme, le planton pique du nez. Ça peut prendre une minute.',
  verySlow: 'Le planton a le sommeil lourd aujourd’hui. Ta partie commence dès que quelqu’un décroche.',
  cancel: 'Retour au menu',
};

const cabin: Table['cabin'] = {
  licence: 'Autorisé à transporter quatre passagers et un secret',
  hired: 'OCCUPÉ',
  offDuty: 'EN PAUSE',
  notInService: 'Sans voyageurs',
  stopping: 'ARRÊT',
  brace: 'TENEZ BON',
  doors: 'Gare aux chapeaux pincés',
  boat: 'MARÉE BASSE',
  pinkBoat: 'PERLE ROSE',
  capitolBoat: 'SANS SOUCI',
  headline: 'COURT TOUJOURS',
  story: 'La police sèche. On accuse les chapeaux.',
};

const system: Table['system'] = {
  soundOn: 'Activer le son (S)',
  soundOff: 'Couper le son (S)',
  mute: 'Couper tous les sons',
  settings: 'Réglages',
  settingsHint: 'Réglages (O)',
};

const crash: Table['crash'] = {
  title: 'La piste s’est refroidie',
  text: 'Quelque chose a cassé, et tu n’y es pour rien. Recharge le jeu : la poursuite devrait reprendre où elle en était.',
  reload: 'Recharger le jeu',
  leave: 'Retour à l’accueil',
};

export const table: Table = {
  anonymous: 'Anonyme',
  length,
  rides,
  moves,
  dock,
  briefing,
  seats,
  trail,
  turn,
  pills,
  specials,
  cards,
  map,
  street,
  intro,
  sighting,
  toasts,
  refusals,
  phone,
  lobby,
  join,
  invite,
  call,
  impersonation,
  serverWait,
  cabin,
  system,
  crash,
};

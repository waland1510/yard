import type { NetSummary, ReviewFacts, RoundFacts } from '../../core/case-review-copy';
import type { ThemeName } from '../../core/theme-registry';
import type { Stop, Words } from '../facts';
import { uncapital } from '../grammar';
import type { Wording } from '../wording';
import { career } from './career';
import { de, slots } from './grammar';
import { allOf, lamps, lampsLit, rounds, stops, times } from './numbers';
import { called, peopleSlots } from './people';
import { cityOf, placeOnTheBoard, placeSlots } from './places';
import { themes } from './themes';
import { takes, ticketForms, ticketSlots } from './tickets';

/**
 * {lamps} and {was} are "une lampe" or "14 lampes", {lit} and {was.lit} the same "allumées". None of
 * them governs a verb, and none follows a bare "de" or "que": {was.de} is for that.
 */
const moments: Wording['review']['moments'] = {
  'closest-call': {
    title: 'À un cheveu',
    lines: [
      'Fin du tour {round} : {detective} est à {gap} de {fugitive}, {where}. Personne ne finira plus près sans passer les menottes.',
      'Tour {round} : {fugitive} {where}, {detective} à {gap}, {lit}. Arrestation mise à part, on n’a pas fait mieux.',
      '{Detective} finit le tour {round} à {gap} de {fugitive}, avec {lamps} au choix. La bonne : {stop}.',
      'Le raté le plus réussi de la soirée. Au tour {round}, {detective} finit à {gap} {stop.de}, avec {lit}.',
    ],
  },
  'closest-passing': {
    title: 'À un cheveu',
    lines: [
      'Au tour {round}, entre les deux déplacements {ticket.du}, {fugitive} souffle {where}, à {gap} {detective.de}. Et repart avant que quiconque ait bougé.',
      'Tour {round}, premier des deux déplacements {ticket.du} : {fugitive} se retrouve {where}, à {gap} {detective.de}. Heureusement pour {fugitive:lui|elle}, il restait le second.',
      '{fugitive} fait étape {where} au tour {round}, en plein milieu {ticket.du}, à {gap} {detective.de}. Aucun tour n’a fini plus près sans arrestation.',
    ],
  },
  'net-held': {
    title: 'Le filet tient bon',
    lines: [
      'Au tour {round}, la liste est tombée à {lamps}. {fugitive} est {where} et ne reprendra jamais le large.',
      'À partir du tour {round}, les recherches tiennent dans un mouchoir de poche : {lit}, et {fugitive} {where}. Le reste, c’est de la marche à pied.',
      'Tour {round} : {lit}, {fugitive} {where}. L’équipe tient le filet et ne le lâche plus.',
    ],
  },
  'net-best': {
    title: 'Entre les mailles',
    lines: [
      'Hors apparitions, le filet n’a jamais été aussi serré qu’au tour {round} : {lit}, et {fugitive} {where}. Personne n’est passé voir.',
      'Le meilleur tour de l’équipe sans apparition, c’est le {round} : {lit}, et {fugitive} {where}. L’occasion est passée. {fugitive} aussi.',
      'Sans compter les apparitions, aucun tour n’a mieux cerné {fugitive} que le {round} : {lit}, et la bonne {where}, comme le disait le plan. Les lampes n’ont pas fait mieux.',
    ],
  },
  'net-slipped': {
    title: 'Entre les mailles',
    lines: [
      'Au tour {round}, l’équipe a réduit la ville à {lamps}. {fugitive} est {where}, pile là où le dit le plan, et repart avant la visite.',
      'Fin du tour {round} : {lit}, et {fugitive} {where}. Personne n’a sonné.',
      'L’équipe boucle le tour {round} avec {lit}. {fugitive} est {where}. Un déplacement plus tard, {fugitive:il|elle} n’y est plus.',
    ],
  },
  'blown-secret': {
    title: 'Tout se rallume',
    lines: [
      'L’équipe aborde le tour {round} avec {was.lit}. {Ticket.un} plus tard, on en compte {count}.',
      'Au tour {round}, {fugitive} montre {ticket.le}, et rien d’autre. On passe {was.de} à {count}.',
      'Tour {round} : nul ne sait comment {fugitive} a voyagé, alors on rallume tous les arrêts à portée. {Was.de} à {count}.',
      '{Was.de} à {count}, et tout ça pour {ticket.un}. {fugitive} est {where}, une lampe parmi tant d’autres.',
    ],
  },
  'blown-double': {
    title: 'Deux pour le prix d’un',
    lines: [
      '{fugitive} sort {ticket.le} et bouge deux fois, aux {span}, pendant que l’équipe cherche ses clés. {Was.de} à {count}.',
      'Deux déplacements, une seule réplique. L’équipe a {was.lit} avant les {span}, et {lamps} quand vient enfin son tour.',
      '{Ticket.le} occupe les {span}. Quand l’équipe peut enfin répondre, {fugitive} est {where}, et l’on est passé {was.de} à {count}.',
    ],
  },
  'blown-river': {
    title: 'Menés en bateau',
    lines: [
      'Aucun détective ne peut suivre {ticket.le}. {fugitive} le prend au tour {round}, et l’on passe {was.de} à {count}.',
      '{Ticket.le}, c’est la ligne privée de {fugitive}. Au tour {round}, direction {stop} : on passe {was.de} à {count}.',
      'Tour {round} : un trajet que personne n’a vu, par un chemin que personne ne peut prendre. {fugitive} débarque {where}. L’équipe allume {lamps} et croise les doigts.',
    ],
  },
  'blown-ride': {
    title: 'Un trajet, {count} lampes',
    lines: [
      'Le tour {round} commence avec {was.lit}. Il suffit d’{ticket.un} pour en avoir {count}.',
      'Aucune entourloupe. Au tour {round}, {fugitive} {takes}, au vu de tous, et l’on passe {was.de} à {count}.',
      'Tour {round} : {ticket.un}, et beaucoup trop de destinations possibles. {Was.de} à {count}, et {fugitive} {where}.',
    ],
  },
  'missed-few': {
    title: 'À portée de menottes',
    lines: [
      'Tour {round}, c’est {detective.a} de jouer : {lit}, et {fugitive} {where}, à {ticket.un} de là. {Detective} préfère {elsewhere.le}.',
      'Au tour {round}, {ticket.un} suffit {detective.a} pour atteindre {stop.le}. Avec {lit}, ça valait le coup d’œil. Le coup d’œil a profité {elsewhere.a}.',
      'Au tour {round}, {detective} a tout : {lit}, {fugitive} {where}, et en poche {ticket.le} qui aurait plié l’affaire. Tout, sauf l’idée d’y aller. Direction {elsewhere}.',
      'Au tour {round}, l’arrestation est à {ticket.un} {detective.de}, avec {lit} pour montrer le chemin. C’est {elsewhere.le} qui a droit à la visite.',
    ],
  },
  'missed-many': {
    title: 'L’embarras du choix',
    lines: [
      'Au tour {round}, {detective} est à {ticket.un} de {fugitive} et choisit {elsewhere.le}. Avec {lit}, personne n’appellera ça une erreur.',
      'Au tour {round}, l’arrestation est à {ticket.un} {detective.de}. Avec {lit}, autant tirer à la courte paille.',
      'Tour {round}, c’est {detective.a} de jouer : {fugitive} est {where}, à {ticket.un} de là, et il y a {lit}. {Detective} tente {elsewhere.le}. Caramba, encore raté.',
    ],
  },
  'no-ticket': {
    title: 'Pas le bon ticket',
    lines: [
      'Au tour {round}, {detective} est à un arrêt de {fugitive}. Il faudrait {ticket.un}. Au fond de la poche, il n’y a plus que des miettes.',
      'Tour {round} : {fugitive} {where}, {detective} à un arrêt, et plus le moindre {ticket} pour y aller.',
      '{Ticket.un}, et l’affaire était pliée au tour {round}. {Detective} n’en a plus. Il y a {lit}, {fugitive} est {where}, et le règlement ne prévoit pas la marche à pied.',
    ],
  },
  'widest-search': {
    title: 'Allez savoir',
    lines: [
      'Au tour {round}, avant même qu’un détective ait bougé : {lit}. Autant dire toute la ville. {fugitive} est {where}.',
      'Tour {round}, avant la réplique de l’équipe : {lit}. La bonne : {stop}. Encore fallait-il y penser.',
      'Quand {fugitive} a fini de bouger au tour {round}, l’équipe a {lamps} au choix. C’était {stop.le}. Qui l’eût cru ?',
    ],
  },
  caught: {
    title: 'Fin de cavale',
    lines: [
      'Au tour {round}, {detective} arrive {where}. {fugitive} y est déjà.',
      'Tout s’arrête {where}, au tour {round}. {Detective} avait {lamps} au choix et a pris la bonne.',
      'Tour {round}, {stop}. {Detective} procède à l’arrestation. Affaire classée, thé pour tout le monde.',
      '{fugitive} est {where}. Au tour {round}, {detective} aussi. Fin de la poursuite.',
    ],
  },
  cornered: {
    title: '{fugitive:Fait|Faite} comme un rat',
    lines: [
      'Pas besoin de menottes. Au tour {round}, toutes les issues {stop.de} sont gardées par {detective}, et {fugitive} n’a plus où aller.',
      'Au tour {round}, {fugitive} arrive {where}. À la fin du tour, toutes les issues affichent complet, grâce {detective.a}.',
      'Tour {round} : {fugitive} {where}, un ticket à la main et nulle part où le dépenser. Avec les compliments {detective.de}.',
    ],
  },
  escaped: {
    title: '{fugitive:Filé|Filée} à l’anglaise',
    lines: [
      '{fugitive} tient les {rounds}. Dernière apparition {where}, sous le nez {detective.de}, à {gap} de là.',
      'Après {rounds}, {fugitive} court toujours, {where}. Au plus près, {detective} est à {gap}. Si loin, si proche.',
      'Le dernier déplacement finit {where}, au vu de tous. {Detective} est à {gap}, et l’équipe n’a plus un seul tour dans son sac.',
    ],
  },
  stranded: {
    title: 'L’équipe en rade',
    lines: [
      'Au tour {round}, plus un détective ne peut bouger. {fugitive} est {where} et n’en demandait pas tant.',
      'La poursuite s’arrête au tour {round}, faute de poursuivants. {fugitive}, {where}, aurait bien continué.',
      'Tour {round} : toute l’équipe est coincée. {fugitive} gagne {where}, sans lever le petit doigt.',
    ],
  },
};

const credits: Wording['review']['credits'] = {
  arrest: {
    title: 'La main au collet',
    lines: [
      'A passé les menottes {where}, au tour {round}.',
      'A sonné {where} au tour {round}. {fugitive} était là.',
      'Était {where} au tour {round}, pile quand il fallait. {fugitive} aussi.',
    ],
  },
  door: {
    title: 'A tenu la porte',
    lines: [
      'A bouché une issue {stop.de} au tour {round}. Il n’en fallait pas plus.',
      'A barré une issue {stop.de} et laissé {fugitive} en tirer les conclusions.',
      'N’a arrêté personne. Au tour {round}, il suffisait de gêner le passage.',
      'Tenait une des issues {stop.de} au tour {round}. Et voilà.',
      'Fait partie des raisons pour lesquelles {fugitive} n’a pas quitté {stop.le}.',
    ],
  },
  'lamps-out': {
    title: 'Extinction des feux',
    lines: [
      'A éteint {lamps}, record de l’équipe.',
      'A rayé {lamps} de la carte. Personne n’a fait mieux.',
      'A vérifié {lamps}. Il faut bien que quelqu’un aille là où {fugitive} n’est pas.',
    ],
  },
  'lamps-dark': {
    title: 'Économies d’énergie',
    lines: [
      'A éteint {lamps} à l’ancienne : en y allant.',
      'A rayé {lamps} de la carte, en personne.',
      'A contrôlé {lamps}. {fugitive} était ailleurs.',
      'A fait le déplacement pour {lamps}. Rien à signaler.',
      'A éteint {lamps}. Là non plus, personne.',
    ],
  },
  lead: {
    title: 'En tête du peloton',
    lines: [
      'Au plus près de tous à la fin {rounds.de}.',
      'A fini {rounds} plus près de {fugitive} que le reste de l’équipe.',
      'En tête de la meute pendant {rounds}. {fugitive} n’arrêtait pas de se retourner.',
      'Maillot jaune de l’équipe pendant {rounds}.',
      'Pendant {rounds}, la meilleure raison qu’avait {fugitive} de presser le pas.',
    ],
  },
  nearest: {
    title: 'Au plus près',
    lines: [
      'Personne n’a fait plus près : à {gap}, au tour {round}.',
      'À {gap} de {fugitive} à la fin du tour {round}. Record à battre.',
      'A approché à {gap} au tour {round}, meilleure marque de l’équipe.',
    ],
  },
  heels: {
    title: 'Sur les talons',
    lines: [
      'A fini {rounds} à un arrêt de {fugitive}.',
      'A terminé {rounds} à un arrêt de {fugitive}. Le dernier arrêt est toujours le plus long.',
      'Sur le même palier que {fugitive} pendant {rounds}. À ce stade, c’est de la persévérance.',
      'A frappé à la porte d’à côté pendant {rounds}. {fugitive} n’a pas ouvert.',
      'Un arrêt trop court à la fin {rounds.de}. Presque, c’est un début de preuve.',
    ],
  },
  'best-approach': {
    title: 'Meilleure approche',
    lines: [
      'Au plus près au tour {round}, à {gap}.',
      'A approché à {gap} au tour {round}, et pas un pas de plus.',
      'Meilleur essai au tour {round}, à {gap}. Non transformé.',
      'À {gap}, au tour {round}. Le grand frisson de la soirée.',
      'Le tour {round}, à {gap} : on en reparlera à la cantine.',
    ],
  },
  'far-side': {
    title: 'À Perpète-les-Oies',
    lines: [
      'Jamais à moins {gap.de}. Il faut bien que quelqu’un garde l’autre bout du plan.',
      'Toute la nuit à {gap} ou plus de {fugitive}. L’autre bout du plan n’a jamais été aussi sûr.',
      'Meilleure approche : {gap}. Les rues fouillées l’ont été, au moins, à fond.',
      'A gardé ses distances avec {fugitive} : {gap}. De là-bas, la vue était superbe.',
      'A suivi l’affaire à {gap} de distance, au bas mot. Un périmètre, ça se tient.',
    ],
  },
  'next-door': {
    title: 'Juste sous leur nez',
    lines: [
      'A fini {rounds} à un arrêt d’un détective, sans être {fugitive:dérangé|dérangée}.',
      '{Rounds} sur le même palier qu’un détective. Personne n’a frappé.',
      'À un arrêt d’un détective pendant {rounds}. Le détective avait d’autres projets.',
    ],
  },
  pinned: {
    title: 'Une lampe, zéro menotte',
    lines: [
      '{Times}, il n’est resté qu’une seule lampe. Le temps d’arriver, plus personne.',
      'S’est {fugitive:faufilé|faufilée} {times} hors d’un filet d’une seule lampe.',
      'A attendu {times} sous la seule lampe allumée de la ville. On lui a posé un lapin.',
    ],
  },
  'out-of-reach': {
    title: 'Hors de portée',
    lines: [
      'Aucun détective à moins {gap.de}. De toute la nuit.',
      'A tenu toute l’équipe à {gap} ou plus, du début à la fin.',
      'Au plus près : {gap}. Personne n’a vu la couleur du manteau.',
    ],
  },
  'widest-net': {
    title: 'La Ville lumière',
    lines: [
      'A fait allumer {lamps} d’un coup, au tour {round}.',
      'Au tour {round}, {lit}. Une seule était la bonne.',
      'A étalé les recherches sur {lamps} au tour {round}. Paris était jaloux.',
    ],
  },
  'on-the-run': {
    title: 'En cavale',
    lines: [
      '{Rounds} de cavale.',
      'A tenu {rounds} avec toute une équipe aux trousses.',
      '{Rounds} dans la nature. Il y a des nuits plus courtes que d’autres.',
    ],
  },
};

const labels: Wording['review']['labels'] = {
  name: 'La reconstitution',
  open: 'Reconstituer la poursuite',
  back: 'Retour à la une',
  page: 'La une',
  map: 'Plan de la poursuite',
  reach: 'Jusqu’où l’équipe a pu approcher',
  recentre: 'Recentrer le plan',
  moments: 'Moments clés',
  credits: 'Au procès-verbal',
  round: 'Tour',
  lineUp: 'La mise en place',
  previous: 'Tour précédent',
  next: 'Tour suivant',
  play: 'Lecture',
  pause: 'Pause',
  ticket: 'Ticket',
  sighting: 'Apparition',
  moment: 'Moment clé',
  arrest: 'arrestation',
};

const chart: Wording['review']['chart'] = {
  title: 'Le filet',
  lamps: 'Lampes allumées',
  gap: 'Détective le plus proche',
};

function words(facts: ReviewFacts): Words {
  const { theme, round, detectives, tickets, stop, elsewhere, was } = facts;
  const place = stop && placeOnTheBoard(stop);
  const lit = facts.lamps;
  return {
    fugitive: themes[theme].culprit,
    ...(detectives && peopleSlots('detective', detectives)),
    ...(place && placeSlots('stop', place)),
    where: place?.where,
    ...(elsewhere && placeSlots('elsewhere', placeOnTheBoard(elsewhere))),
    round: round === undefined ? undefined : String(round),
    span: round === undefined ? undefined : `tours ${round - 1} et ${round}`,
    ...(facts.rounds !== undefined && slots('rounds', { '': rounds(facts.rounds), de: de(rounds(facts.rounds)) })),
    times: facts.times === undefined ? undefined : times(facts.times),
    ...(lit !== undefined && { lamps: lamps(lit), lit: lampsLit(lit), count: String(lit) }),
    ...(was !== undefined && slots('was', { '': lamps(was), de: de(lamps(was)), lit: lampsLit(was) })),
    ...(facts.gap !== undefined && slots('gap', { '': stops(facts.gap), de: de(stops(facts.gap)) })),
    ...(tickets && ticketSlots('ticket', theme, tickets)),
    takes: tickets && takes(theme, tickets[0]),
  };
}

function header(theme: ThemeName, free: boolean) {
  const fugitive = themes[theme].culprit;
  return {
    kicker: `${career.issuers[theme]} · ${free ? 'Court toujours' : 'Affaire classée'}`,
    standfirst: `Là où ${fugitive} était vraiment, et là où l’équipe le croyait.`,
    truth: `Où ${fugitive} était vraiment`,
    belief: `Lampes : où ${fugitive} aurait pu être`,
  };
}

const lineUp = (stop: Stop, lit: number) =>
  `Personne n’a encore bougé. ${themes[stop.theme].culprit} est ${placeOnTheBoard(stop).where}, et l’équipe a ${lampsLit(lit)}.`;

function round({ theme, round: number, of, sighting, by, hidden, stop, double, lit, end }: RoundFacts) {
  const fugitive = themes[theme].culprit;
  const ride = `${takes(theme, by)}, direction ${placeOnTheBoard(stop).name}`;
  const { du: ofTheDouble } = ticketForms(theme, ['double']);
  return {
    name: `Tour ${number} sur ${of}${sighting ? ', apparition' : ''}`,
    text: [
      hidden ? `${fugitive} ${takes(theme, 'secret')} et ${ride}.` : `${fugitive} ${ride}.`,
      double === 'first' ? `C’est le premier des deux déplacements ${ofTheDouble}.` : '',
      double === 'second' ? `C’est le second déplacement ${ofTheDouble}.` : '',
      sighting ? `Au vu de tout ${cityOf(theme)}.` : '',
      lit === null ? '' : `À la fin du tour, l’équipe a ${lampsLit(lit)}.`,
      end?.gap === 'arrest' ? `${called(end.hunter).opening} procède à l’arrestation.` : '',
      end && end.gap !== 'arrest' ? `Au plus près : ${called(end.hunter).le}, à ${stops(end.gap)}.` : '',
    ]
      .filter(Boolean)
      .join(' '),
  };
}

const hook = (at: number, title: string) => `Tour ${at} : ${uncapital(title)}`;

function inRounds(one: string, many: string, at: readonly number[]): string {
  if (at.length === 0) return '';
  return at.length === 1 ? ` ${one} au tour ${at[0]}.` : ` ${many} aux tours ${allOf(at.map(String))}.`;
}

const timeline = (of: number, sightings: readonly number[], turningPoints: readonly number[]) =>
  `Une poursuite ${de(rounds(of))}.${inRounds('Apparition', 'Apparitions', sightings)}${inRounds('Moment clé', 'Moments clés', turningPoints)}`;

function net({ sightingsAside, widest, tightest, nearest }: NetSummary): string {
  const range =
    widest.round === tightest.round
      ? `${lamps(widest.lamps)} au tour ${widest.round}`
      : `au plus, ${lamps(widest.lamps)}, au tour ${widest.round} ; au moins, ${lamps(tightest.lamps)}, au tour ${tightest.round}`;
  const reach = nearest
    ? ` Hors arrestation, aucun détective n’a fini un tour à moins ${de(stops(nearest.gap))}, distance atteinte au tour ${nearest.round}.`
    : '';
  return `${chart.lamps} à la fin de chaque tour${sightingsAside ? ', hors apparitions' : ''} : ${range}.${reach}`;
}

export const review: Wording['review'] = {
  moments,
  credits,
  labels,
  chart,
  words,
  header,
  lineUp,
  round,
  hook,
  timeline,
  net,
  stops,
};

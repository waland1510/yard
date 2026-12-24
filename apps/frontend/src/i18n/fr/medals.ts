import type { Wording } from '../wording';

export const medals: Wording['medals'] = {
  'gone-by-morning': {
    name: 'Disparition à l’aube',
    how: 'Échappe-toi dans la peau du fugitif',
    story: 'Le soleil s’est levé à 6\u00a0h\u00a042. Il a promis de ne rien dire.',
    drawing:
      'Le soleil levant hausse un sourcil devant une silhouette qui file sur les toits à pas de loup, valise à la main',
  },
  'close-shave': {
    name: 'À un poil près',
    how: 'Échappe-toi après avoir eu un détective à un arrêt derrière toi',
    story: 'On t’a raté d’un poil. Le poil a eu moins de chance.',
    drawing: 'Un rasoir manque le visage et coupe le bout d’une superbe moustache',
  },
  ghost: {
    name: 'Le Fantôme',
    how: 'Échappe-toi sans jamais avoir de détective à un arrêt derrière toi',
    story: 'Les témoins décrivent un chapeau, un manteau et d’excellentes manières.',
    drawing: 'Un chapeau, des lunettes et un manteau te saluent poliment, sans personne dedans',
  },
  'double-trouble': {
    name: 'À double tour',
    how: 'Joue tes deux doubles tours dans la même partie, ou le seul d’une partie rapide avant de t’échapper',
    story: 'L’un est parti à gauche, l’autre à droite. Les deux, c’était toi.',
    drawing: 'Deux fugitifs identiques se toisent, l’un derrière une fausse moustache',
  },
  'river-rat': {
    name: 'Le Rat des flots',
    how: 'Prends la fuite en bateau',
    story: 'Pas de ticket, pas de sillage, et pas d’adresse où faire suivre le courrier.',
    drawing: 'Un rat en casquette de capitaine vogue au clair de lune et agite un mouchoir avec sa queue',
  },
  'grand-tour': {
    name: 'Le Grand Tour',
    how: ({ full, quick }) =>
      `Passe par ${full} lieux célèbres dans la même partie, ou ${quick} dans une partie rapide`,
    story: 'Tu as vu tous les monuments. Eux n’ont rien vu.',
    drawing: 'Deux yeux dépassent d’une valise couverte d’autocollants, sur une grande roue',
  },
  gotcha: {
    name: 'Je te tiens !',
    how: 'Procède toi-même à l’arrestation',
    story: 'Le chapeau s’est rendu sans résistance. Le reste a râlé tout le long du chemin.',
    drawing: 'Un fugitif en haut-de-forme, l’air ahuri, lève ses deux mains menottées',
  },
  'team-effort': {
    name: 'Travail d’équipe',
    how: 'Fais partie de l’équipe quand un coéquipier procède à l’arrestation, ou quand vous coincez le fugitif ensemble',
    story: 'Arrestation signée d’un très grand détective. Prière de ne pas déboutonner le manteau.',
    drawing: 'Trois détectives debout sur les épaules les uns des autres, dans un seul long manteau',
  },
  'quick-work': {
    name: 'Vite fait, bien fait',
    how: ({ full, quick }) => `Attrape le fugitif en ${full} tours maximum, ou ${quick} dans une partie rapide`,
    story: 'Affaire ouverte, affaire classée, et le thé est encore trop chaud.',
    drawing: 'Une tasse de thé posée sur un chronomètre, sa vapeur en forme d’éclair',
  },
  'eleventh-hour': {
    name: 'La onzième heure',
    how: ({ full, quick }) => `Attrape le fugitif au tour ${full} ou plus tard, ou ${quick} dans une partie rapide`,
    story: 'Tout le monde était déjà au lit. Le réveil aussi, à peu de chose près.',
    drawing: 'Un réveil en bonnet de nuit bâille à onze heures, un œil encore ouvert',
  },
  'hot-on-the-trail': {
    name: 'Tu brûles !',
    how: (times) => `Sois à un arrêt derrière le fugitif ${times} fois dans la même partie`,
    story: 'Les empreintes étaient encore chaudes. La truffe aussi.',
    drawing: 'Un limier en casquette à la Sherlock, la truffe chauffée au rouge',
  },
  'picture-postcard': {
    name: 'Carte postale',
    how: 'Attrape le fugitif dans un lieu célèbre',
    story: 'Vue imprenable sur l’arrestation. Le pigeon voudrait un tirage.',
    drawing: 'Un timbre-poste de Tower Bridge, gâché par un très gros pigeon',
  },
  'sharp-eye': {
    name: 'Œil de lynx',
    how: 'Résous l’affaire du jour dès la première descente',
    story: 'Un regard, une descente, un fugitif très étonné.',
    drawing: 'Une loupe sur un œil énorme, avec une cible en guise d’iris',
  },
  'on-the-case': {
    name: 'Affaires courantes',
    how: 'Résous l’affaire du jour trois jours de suite',
    story: 'Trois jours de suite. Le calendrier aimerait s’asseoir un peu.',
    drawing: 'Un calendrier affichant le chiffre trois pique un sprint en chaussures rouges',
  },
};

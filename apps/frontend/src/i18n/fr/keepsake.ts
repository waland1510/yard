import type { Gender } from '../facts';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { stops, times } from './numbers';
import { called } from './people';

const same = (word: string) => ({ m: word, f: word });

const TEMPERS: Record<'caught' | 'free', readonly Record<Gender, string>[]> = {
  caught: [
    { m: 'pris au filet', f: 'prise au filet' },
    { m: 'somnolent', f: 'somnolente' },
    { m: 'emmêlé', f: 'emmêlée' },
    { m: 'penaud', f: 'penaude' },
    same('timide'),
    { m: 'confus', f: 'confuse' },
    { m: 'ahuri', f: 'ahurie' },
  ],
  free: [
    { m: 'envolé', f: 'envolée' },
    { m: 'peinard', f: 'peinarde' },
    same('hilare'),
    { m: 'glissant', f: 'glissante' },
    same('au clair de lune'),
    same('sur la pointe des pieds'),
    { m: 'vagabond', f: 'vagabonde' },
  ],
};

const FIGURES: readonly { name: string; gender: Gender }[] = [
  { name: 'Le Héron', gender: 'm' },
  { name: 'La Théière', gender: 'f' },
  { name: 'La Belette', gender: 'f' },
  { name: 'Le Parapluie', gender: 'm' },
  { name: 'La Mite', gender: 'f' },
  { name: 'La Pie', gender: 'f' },
  { name: 'La Bouilloire', gender: 'f' },
  { name: 'Le Lièvre', gender: 'm' },
  { name: 'Le Réverbère', gender: 'm' },
  { name: 'L’Anguille', gender: 'f' },
  { name: 'Le Blaireau', gender: 'm' },
];

const constellation: Wording['keepsake']['constellation'] = (ending, temper, figure) => {
  const { name, gender } = FIGURES[figure];
  return `${name} ${TEMPERS[ending][temper][gender]}`;
};

const stickers: Wording['keepsake']['stickers'] = {
  missing: 'Pas cette fois',
  times: (count) => capital(times(count)),
  seen: (round) => `Photo volée, tour ${round}`,
  closeCall: 'La grosse frayeur',
  gap: (hunter, away) => `${called(hunter).opening}, à ${stops(away)}`,
  cornered: 'Dos au mur !',
  caught: 'Dans le filet !',
  escaped: 'Belle échappée !',
};

const judges: Wording['keepsake']['judges'] = {
  seneca: {
    name: 'Seneca',
    remarks: [
      'Usage audacieux du décor. Il a déplacé un arbre que j’aimais bien.',
      'Inventif. Nous rehaussons les clôtures.',
      'Un point de plus pour la barbe. La sienne, pas la mienne.',
      'Je n’ai regardé le buffet qu’une seconde.',
    ],
  },
  effie: {
    name: 'Effie',
    remarks: [
      'Et les manières ! Mais quelle merveilleuse foulée.',
      'Il m’a frôlée sans un mot. En blanc !',
      'Ponctuel, comme toujours. Dans le mauvais sens, mais ponctuel.',
      'Ce qu’il a piétiné, c’est de l’acajou !',
    ],
  },
  claudius: {
    name: 'Claudius',
    remarks: [
      'Hum.',
      'C’est dans le règlement. Le règlement, c’est lui qui l’a écrit.',
      'On m’a demandé d’arrondir au-dessus. J’ai arrondi au-dessus.',
      'Qui lui a confié un train ?',
    ],
  },
};

export const keepsake: Wording['keepsake'] = { constellation, stickers, judges };

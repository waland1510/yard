import type { Wording } from '../wording';
import { themes } from './themes';

type Names = Wording['names'];

export const names: Names = {
  seat: (role) => (role === 'culprit' ? themes.classic.culprit : `Détective ${role.slice(-1)}`),
  rename: (who) => `Rebaptiser ${who.name}`,
  renameYourself: 'Changer de nom',
  suggest: 'Tirer un nom au sort',
  save: 'Enregistrer le nom',
  cancel: 'Garder l’ancien nom',
  field: (who) => `Un nouveau nom pour ${who.name}`,
  yourField: 'Ton nouveau nom',
  leaveEmpty: (usual) => `Laisse vide pour retrouver ${usual.name}`,
  problems: {
    empty: 'Il te faut un nom. La presse y tient.',
    fugitive: (fugitive) => `${fugitive.name}, c’est pris. Et très recherché.`,
    taken: 'Quelqu’un porte déjà ce nom',
  },
  silly: [
    'Boule de Gomme',
    'Langue au Chat',
    'Pot aux Roses',
    'Chou Blanc',
    'Gros Indice',
    'Air Innocent',
    'Flagrant Délit',
    'Vice de Forme',
    'Main Courante',
    'Machin-Chose',
    'Fausse Barbe',
    'Chapeau Mou',
    'Imper Froissé',
    'Moufle Gauche',
    'Objet Trouvé',
    'Purée de Pois',
    'Giboulée',
    'Strapontin',
    'Grève Surprise',
    'Cinquième Roue',
    'Casse-Croûte',
    'Café Froid',
    'Œuf Mayo',
    'Cornichon',
  ],
};

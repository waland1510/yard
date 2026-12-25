import type { RoleType } from '@yard/shared-utils';
import type { Person } from '../facts';
import { themes } from './themes';

/** What a seat is called, whatever world the game is set in. Up to 14 letters. */
const seat = (role: RoleType) => (role === 'culprit' ? themes.classic.culprit : `Detective ${role.slice(-1)}`);

/** Naming the squad: in the panel at the side, while friends gather, and when a game is set up. */
export const names = {
  seat,
  /** Buttons that show only a pencil, a die, a tick or a cross, read aloud. */
  rename: (who: Person) => `Rename ${who.name}`,
  renameYourself: 'Change your name',
  suggest: 'Suggest a name',
  save: 'Save the name',
  cancel: 'Keep the old name',
  /** The field, read aloud. */
  field: (who: Person) => `A new name for ${who.name}`,
  yourField: 'Your new name',
  /** Under the field, up to 45 letters. */
  leaveEmpty: (usual: Person) => `Clear it to go back to ${usual.name}`,
  /** Under the field, up to 45 letters. */
  problems: {
    empty: 'You need a name. It needn’t be your own.',
    fugitive: (fugitive: Person) => `There’s only one ${fugitive.name}`,
    taken: 'Somebody already goes by that',
  },
  /**
   * What the die may land on: 24 nicknames for anybody, up to 14 letters each. They turn up in
   * sentences ("Red Herring took the bus"). None may be the name of a character.
   */
  silly: [
    'Red Herring',
    'Loose End',
    'Tea Leaf',
    'Biscuit',
    'Pea Souper',
    'Teacake',
    'Marmalade',
    'Fidget',
    'Mothball',
    'Plot Twist',
    'Cold Case',
    'Gumshoe',
    'Big Hat',
    'Soggy Map',
    'Night Shift',
    'Small Print',
    'Short Straw',
    'Odd Sock',
    'Pocket Lint',
    'Paper Trail',
    'Hot Lead',
    'Long Shot',
    'Kipper',
    'Kettle',
  ],
};

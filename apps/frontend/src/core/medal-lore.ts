import { wording } from '../i18n/wording';

export interface MedalLore {
  /** The line engraved under the medal. */
  story: string;
  /** What the drawing shows, for anyone who can't see it. */
  drawing: string;
}

export const medalLore = (id: string): MedalLore | undefined => new Map(Object.entries(wording().medals)).get(id);

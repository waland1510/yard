import type { MoveType, RoleType } from '@yard/shared-utils';
import type { Person, Stop } from '../i18n/facts';
import { wording } from '../i18n/wording';
import { DETECTIVES } from './cast';
import type { ThemeName } from './theme-registry';

export type Voice = 'veteran' | 'rookie' | 'stickler' | 'theorist' | 'hungry' | 'fugitive';

export type Cue =
  | 'opening'
  | 'taxi'
  | 'bus'
  | 'underground'
  | 'streak'
  | 'secret'
  | 'double'
  | 'sighting'
  | 'arrive'
  | 'colleague'
  | 'last-ticket'
  | 'out-of-tickets'
  | 'quiet'
  | 'soon'
  | 'late'
  | 'idle';

export type RadioScript = Partial<Record<Cue, Partial<Record<Voice, readonly string[]>>>>;

/** What one presenter says and what the other makes of it. */
export type Exchange = readonly [opener: string, reply: string];

export type ShowScript = Readonly<Record<Exclude<Cue, 'colleague'>, readonly Exchange[]>>;

/** Two voices that follow the chase in place of the AI players: one announces, the other has heard it before. */
export interface Show {
  /** On a small badge beside their names, up to 7 letters. */
  live: string;
  host: string;
  foil: string;
  /** Read aloud before the last card of the show. */
  channel: string;
  sofaTitle: string;
  sofa: readonly Exchange[];
  standBy: { title: string; notes: readonly string[] };
  script: ShowScript;
  places: Readonly<Record<number, readonly Exchange[]>>;
}

/** What a remark may be about, for a language to turn into the words in its lines. */
export interface RadioFacts {
  theme: ThemeName;
  ride?: Exclude<MoveType, 'river'>;
  /** How many times running, or for how many rounds. */
  count?: number;
  stop?: Stop;
  mate?: Person;
  roundsLeft?: number;
}

/** Detectives 1 to 5, matched to each theme's portraits and names. */
const CASTING: Record<ThemeName, readonly Voice[]> = {
  classic: ['theorist', 'rookie', 'veteran', 'stickler', 'hungry'],
  'harry-potter': ['theorist', 'stickler', 'hungry', 'veteran', 'rookie'],
  barbie: ['theorist', 'rookie', 'stickler', 'veteran', 'hungry'],
  'hunger-games': ['veteran', 'hungry', 'theorist', 'rookie', 'stickler'],
  toronto: ['veteran', 'rookie', 'hungry', 'stickler', 'theorist'],
};

export const voiceOf = (role: RoleType, theme: ThemeName): Voice =>
  role === 'culprit' ? 'fugitive' : CASTING[theme][DETECTIVES.indexOf(role)];

const { radio } = wording();

/** Said under each name, so a stranger's sense of humour makes sense at once. */
export const TEMPERAMENT = radio.temperament;
export const SHARED_SCRIPT = radio.shared;
export const THEME_SCRIPTS = radio.themed;
/** For whichever detective is standing there. */
export const PLACE_LINES = radio.places;

/** The Capitol has it on television, and Toronto over the station loudspeakers. */
export const SHOWS: Partial<Record<ThemeName, Show>> = radio.shows;

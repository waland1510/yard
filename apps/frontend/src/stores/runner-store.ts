// Local-player view state. Not authoritative game state — just what the LOCAL viewer is
// looking at and doing right now: their seat, their pending move draft, HUD toggles,
// magnify, sound levels.
//
// Persisted slice (settings) is stored in localStorage; transient slice (pending move)
// is in-memory only.

import { cleanName, type MoveType, type RoleType } from '@yard/shared-utils';
import { create } from 'zustand';
import {
  type DeviceType,
  type GraphicsQuality,
  resolveSurface,
  type Surface,
  type SurfaceRole,
  type ViewMode,
} from '../core/device-surface';
import type { JourneyMode } from '../core/journey-timing';
import { askedLook, readSeasonLook, type SeasonLook, setSeasonLook } from '../core/seasons';
import {
  type ChannelSetting,
  DEFAULT_MIX,
  loudness,
  readMix,
  type SoundChannel,
  type SoundMix,
  setSoundLevels,
} from '../core/sound-levels';
import { type Nicknames, nicknamesBeside, readSquadNames, type SquadNames } from '../core/squad-names';
import type { ThemeName } from '../core/theme-registry';
import { EASY_FEEL, type Feel, readFeel } from '../core/walking-feel';

const STORAGE_KEY = 'yard-fpv-runner-prefs';

export type MapChoice = 'auto' | 'night' | 'google';

interface PersistedPrefs {
  /** Silences the whole game and leaves the mix as it was. */
  muted: boolean;
  mix: SoundMix;
  lastUsername: string;
  /** What this player calls the AI detectives, in each world. */
  squadNames: SquadNames;
  /** URL of the last joined online game, offered as "Continue game" in the lobby. */
  lastGamePath: string;
  viewMode: ViewMode;
  graphicsQuality: GraphicsQuality;
  journeyMode: JourneyMode;
  /** The season on the streets of the worlds that have them. `auto` goes by the calendar. */
  seasonLook: SeasonLook;
  /** Which strategic map to play on. `auto` picks the night map on phones, Google's elsewhere. */
  mapChoice: MapChoice;
  /** The squad's chatter over the police radio. */
  radioOn: boolean;
  feel: Feel;
}

const DEFAULT_PREFS: PersistedPrefs = {
  muted: false,
  mix: DEFAULT_MIX,
  lastUsername: '',
  squadNames: {},
  lastGamePath: '',
  viewMode: 'auto',
  graphicsQuality: 'auto',
  journeyMode: 'cinematic',
  seasonLook: 'auto',
  mapChoice: 'auto',
  radioOn: true,
  feel: EASY_FEEL,
};

export interface PendingMove {
  targetNodeId: number;
  transport: MoveType;
  secret: boolean;
  double: boolean;
}

export interface RunnerStore {
  /** The seat the local player has claimed (URL ?role= or setup choice). */
  myRole: RoleType | null;
  /** Username the local player entered. */
  myName: string;
  /** Role the player is currently *viewing as* — equals myRole unless impersonating another detective. */
  viewingAs: RoleType | null;

  /** Detected hardware class — drives the default surface (phone → FPV, desktop → map). */
  deviceType: DeviceType;
  /** Local viewer's surface preference. `auto` resolves from device class; `fpv`/`map`
   *  are explicit overrides chosen via the surface toggle. Persisted. */
  viewMode: ViewMode;
  /** The surface a guided tour is on. It comes before the player's own preference and isn't saved. */
  stagedSurface: Surface | null;
  /** Surface role assigned by companion pairing (#1): `controller` (fpv) on the phone,
   *  `viewer` (map) on the desktop. Null while unpaired. Outranks device-class default. */
  pairingRole: SurfaceRole | null;
  /** FPV graphics fidelity preference (#3). `auto` resolves from device class. Persisted. */
  graphicsQuality: GraphicsQuality;
  journeyMode: JourneyMode;
  seasonLook: SeasonLook;
  /** A season asked for in the address. It isn't saved, and gives way to a choice made here. */
  seasonAsked: SeasonLook | null;
  /** Companion peer connected (heartbeat alive); false when unpaired or dropped (#12). */
  peerConnected: boolean;
  /** The move the paired peer is lining up, relayed for preview on this surface (#6). */
  peerPendingMove: PendingMove | null;

  /** Pending move (player has selected a vehicle but not confirmed). */
  pendingMove: PendingMove | null;

  /** Mr. X-only: next move is a Secret move (transport hidden in the public log). */
  pendingSecret: boolean;
  /** Mr. X-only: next move starts a double-move (this move + one more, with no opponent
   *  turns in between). Auto-clears after both legs are committed. */
  pendingDouble: boolean;

  /** Magnify lens on the paper map. */
  magnifyEnabled: boolean;
  /** Lamps on the night map at every stop Mr. X could be at. */
  heatmapEnabled: boolean;
  /** Left drawer (players list) open. */
  playersDrawerOpen: boolean;
  /** Right drawer (move log) open. */
  movesDrawerOpen: boolean;

  /** Moves panel open or folded per surface, as the player left it; unset until they choose. */
  movesPanel: Partial<Record<Surface, boolean>>;

  /** A sighting is playing over the board, so the street stays silent and still. */
  revealing: boolean;
  /** Google Maps is missing, refused us, or never arrived, so only the night map can be shown. */
  googleFailed: boolean;

  /** Persisted prefs. */
  muted: boolean;
  mix: SoundMix;
  lastUsername: string;
  squadNames: SquadNames;
  lastGamePath: string;
  mapChoice: MapChoice;
  radioOn: boolean;
  feel: Feel;

  /** Actions */
  setLastGamePath(path: string): void;
  setIdentity(role: RoleType | null, name: string): void;
  /** A new name for the same player in the same seat. */
  setName(name: string): void;
  /**
   * Remembers nicknames for the AI detectives of one world. An empty one brings back the character's
   * own name, and so does giving a nickname to somebody else.
   */
  nameSquad(world: ThemeName, nicknames: Nicknames): void;
  setDeviceType(t: DeviceType): void;
  setViewMode(m: ViewMode): void;
  stageSurface(surface: Surface | null): void;
  setPairingRole(r: SurfaceRole | null): void;
  setPeerConnected(v: boolean): void;
  setPeerPendingMove(m: PendingMove | null): void;
  setGraphicsQuality(q: GraphicsQuality): void;
  setJourneyMode(mode: JourneyMode): void;
  setSeasonLook(look: SeasonLook): void;
  /** Flip the active surface, persisting it as an explicit override. */
  toggleSurface(): void;
  setViewingAs(role: RoleType | null): void;
  setPendingMove(m: PendingMove | null): void;
  updatePendingMove(patch: Partial<PendingMove>): void;
  setPendingSecret(v: boolean): void;
  setPendingDouble(v: boolean): void;
  setMagnifyEnabled(v: boolean): void;
  setHeatmapEnabled(v: boolean): void;
  setPlayersDrawerOpen(v: boolean): void;
  setMovesDrawerOpen(v: boolean): void;
  setMovesPanel(surface: Surface, open: boolean): void;
  setRevealing(v: boolean): void;
  setGoogleFailed(): void;
  setMuted(v: boolean): void;
  setChannel(channel: SoundChannel, change: Partial<ChannelSetting>): void;
  setMapChoice(v: MapChoice): void;
  setRadioOn(v: boolean): void;
  setFeel(change: Partial<Feel>): void;
  reset(): void;
}

function loadPrefs(): PersistedPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const { nightMap, ...parsed } = JSON.parse(raw) as Partial<PersistedPrefs> & { nightMap?: boolean };
    const journeyMode =
      parsed.journeyMode === 'quick' || parsed.journeyMode === 'instant' ? parsed.journeyMode : 'cinematic';
    return {
      ...DEFAULT_PREFS,
      ...(nightMap && { mapChoice: 'night' }),
      ...parsed,
      journeyMode,
      seasonLook: readSeasonLook(parsed.seasonLook) ?? 'auto',
      mix: readMix(parsed.mix),
      lastUsername: cleanName(parsed.lastUsername),
      squadNames: readSquadNames(parsed.squadNames),
      feel: readFeel(parsed.feel),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function savePrefs(prefs: PersistedPrefs) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota / private-mode failures
  }
}

const persisted = loadPrefs();

export const useRunnerStore = create<RunnerStore>((set, get) => ({
  myRole: null,
  myName: persisted.lastUsername,
  viewingAs: null,
  deviceType: 'desktop',
  viewMode: persisted.viewMode,
  stagedSurface: null,
  pairingRole: null,
  graphicsQuality: persisted.graphicsQuality,
  journeyMode: persisted.journeyMode,
  seasonLook: persisted.seasonLook,
  seasonAsked: askedLook,
  peerConnected: false,
  peerPendingMove: null,
  pendingMove: null,
  pendingSecret: false,
  pendingDouble: false,
  magnifyEnabled: false,
  heatmapEnabled: false,
  playersDrawerOpen: false,
  movesDrawerOpen: false,
  movesPanel: {},
  revealing: false,
  googleFailed: false,

  muted: persisted.muted,
  mix: persisted.mix,
  lastUsername: persisted.lastUsername,
  squadNames: persisted.squadNames,
  lastGamePath: persisted.lastGamePath,
  mapChoice: persisted.mapChoice,
  radioOn: persisted.radioOn,
  feel: persisted.feel,

  setLastGamePath(path) {
    if (get().lastGamePath === path) return;
    set({ lastGamePath: path });
    savePrefs({ ...currentPrefs(get), lastGamePath: path });
  },

  setIdentity(role, name) {
    set({ myRole: role, myName: name, viewingAs: role });
    set({ lastUsername: name });
    savePrefs({ ...currentPrefs(get), lastUsername: name });
  },

  setName(name) {
    set({ myName: name, lastUsername: name });
    savePrefs(currentPrefs(get));
  },

  nameSquad(world, nicknames) {
    const { squadNames } = get();
    const others = nicknamesBeside(Object.values(nicknames), squadNames[world]);
    set({ squadNames: readSquadNames({ ...squadNames, [world]: { ...others, ...nicknames } }) });
    savePrefs(currentPrefs(get));
  },

  setDeviceType(t) {
    set({ deviceType: t });
  },

  setViewMode(m) {
    set({ viewMode: m });
    savePrefs({ ...currentPrefs(get), viewMode: m });
  },

  stageSurface(stagedSurface) {
    set({ stagedSurface });
  },

  setPairingRole(r) {
    set({ pairingRole: r });
  },

  setPeerConnected(v) {
    set({ peerConnected: v });
  },

  setPeerPendingMove(m) {
    set({ peerPendingMove: m });
  },

  setJourneyMode(journeyMode) {
    set({ journeyMode });
    savePrefs(currentPrefs(get));
  },

  setSeasonLook(seasonLook) {
    set({ seasonLook, seasonAsked: null });
    savePrefs(currentPrefs(get));
  },

  setGraphicsQuality(q) {
    set({ graphicsQuality: q });
    savePrefs({ ...currentPrefs(get), graphicsQuality: q });
  },

  toggleSurface() {
    const next: Surface = selectActiveSurface(get()) === 'map' ? 'fpv' : 'map';
    if (get().stagedSurface) {
      set({ stagedSurface: next });
      return;
    }
    set({ viewMode: next });
    savePrefs({ ...currentPrefs(get), viewMode: next });
  },

  setViewingAs(role) {
    // A paired device may change which detective we follow, never grant a fugitive view.
    if (role === 'culprit' && get().myRole !== 'culprit') return;
    set({ viewingAs: role });
  },

  setPendingMove(m) {
    set({ pendingMove: m });
  },

  updatePendingMove(patch) {
    set((s) => (s.pendingMove ? { pendingMove: { ...s.pendingMove, ...patch } } : s));
  },

  setPendingSecret(v) {
    set({ pendingSecret: v });
  },

  setPendingDouble(v) {
    set({ pendingDouble: v });
  },

  setMagnifyEnabled(v) {
    set({ magnifyEnabled: v });
  },

  setHeatmapEnabled(v) {
    set({ heatmapEnabled: v });
  },

  setPlayersDrawerOpen(v) {
    set({ playersDrawerOpen: v });
  },

  setMovesDrawerOpen(v) {
    set({ movesDrawerOpen: v });
  },

  setMovesPanel(surface, open) {
    set((s) => ({ movesPanel: { ...s.movesPanel, [surface]: open } }));
  },

  setRevealing(v) {
    set({ revealing: v });
  },

  setGoogleFailed() {
    set({ googleFailed: true });
  },

  setMuted(v) {
    set({ muted: v });
    savePrefs({ ...currentPrefs(get), muted: v });
  },

  setChannel(channel, change) {
    const { mix } = get();
    set({ mix: { ...mix, [channel]: { ...mix[channel], ...change } } });
    savePrefs(currentPrefs(get));
  },

  setMapChoice(v) {
    set({ mapChoice: v });
    savePrefs({ ...currentPrefs(get), mapChoice: v });
  },

  setRadioOn(v) {
    set({ radioOn: v });
    savePrefs({ ...currentPrefs(get), radioOn: v });
  },

  setFeel(change) {
    set({ feel: { ...get().feel, ...change } });
    savePrefs(currentPrefs(get));
  },

  reset() {
    set({
      myRole: null,
      myName: get().lastUsername,
      viewingAs: null,
      pendingMove: null,
      pendingSecret: false,
      pendingDouble: false,
      magnifyEnabled: false,
      playersDrawerOpen: false,
      movesDrawerOpen: false,
      movesPanel: {},
      pairingRole: null,
      peerConnected: false,
      peerPendingMove: null,
    });
  },
}));

/** The surface the local viewer should currently see. Pairing is not yet wired (#1),
 *  so resolution is device-class + manual-override only for now. */
export function selectActiveSurface(s: RunnerStore): Surface {
  if (s.stagedSurface) return s.stagedSurface;
  return resolveSurface({
    deviceType: s.deviceType,
    viewMode: s.viewMode,
    pairing: s.pairingRole != null ? { surfaceRole: s.pairingRole } : null,
  });
}

export function selectNightMap(s: RunnerStore): boolean {
  return s.mapChoice === 'auto' ? s.deviceType === 'phone' : s.mapChoice === 'night';
}

export const selectSeasonLook = (s: RunnerStore): SeasonLook => s.seasonAsked ?? s.seasonLook;

/** How loud a channel plays, 0 to 1, with the mute button already counted in. */
export const selectSoundLevel =
  (channel: SoundChannel) =>
  (s: RunnerStore): number =>
    s.muted ? 0 : loudness(s.mix[channel]);

export const selectEffectsLevel = selectSoundLevel('effects');
export const selectMusicLevel = selectSoundLevel('music');
export const selectVoicesLevel = selectSoundLevel('voices');

const followMix = (s: RunnerStore) =>
  setSoundLevels({ effects: selectEffectsLevel(s), music: selectMusicLevel(s), voices: selectVoicesLevel(s) });
followMix(useRunnerStore.getState());
useRunnerStore.subscribe((s, before) => {
  if (s.mix !== before.mix || s.muted !== before.muted) followMix(s);
});

setSeasonLook(selectSeasonLook(useRunnerStore.getState()));
useRunnerStore.subscribe((s) => setSeasonLook(selectSeasonLook(s)));

function currentPrefs(get: () => RunnerStore): PersistedPrefs {
  const s = get();
  return {
    muted: s.muted,
    mix: s.mix,
    lastUsername: s.lastUsername,
    squadNames: s.squadNames,
    lastGamePath: s.lastGamePath,
    viewMode: s.viewMode,
    graphicsQuality: s.graphicsQuality,
    journeyMode: s.journeyMode,
    seasonLook: s.seasonLook,
    mapChoice: s.mapChoice,
    radioOn: s.radioOn,
    feel: s.feel,
  };
}

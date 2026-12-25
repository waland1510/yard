import { STREET_SOUNDS } from '../street-ambience';
import { BREEZE, CROWD, DRAUGHT, EMBERS, LAKE, SIMMER, WATER, WIND } from './beds';
import { RUNWAY_BEAT, TIN_PARADE } from './capitol-show-tunes';
import * as show from './capitol-show-voices';
import {
  ARENA_CLOCK,
  FITTING_ROOM_MINUET,
  HALL_OF_VICTORS,
  INTERVIEW_VAMP,
  PARADE_DRUMS,
  PRESIDENTS_ANTHEM,
  SEAM_REEL,
  TRAINING_PULSE,
} from './capitol-tunes';
import * as voice from './capitol-voices';
import type { SoundScenes } from './sound-scene';

const { chirps, drips, footsteps } = STREET_SOUNDS;

export const CAPITOL_SOUNDS: SoundScenes = {
  'regents-park': { beds: [WIND], voices: [voice.songbirdsAnswer, voice.sponsorGift, voice.muttHowls] },
  marylebone: { beds: [DRAUGHT], voices: [voice.checkpointBuzzer, voice.patrolMarches, footsteps] },
  'baker-street': { beds: [DRAUGHT], voices: [voice.signalBreaksIn, voice.patrolMarches, voice.songbirdsAnswer] },
  'camden-market': { beds: [CROWD], voices: [voice.anvilRings, voice.coinsCounted], tune: SEAM_REEL },
  'kings-cross': { beds: [CROWD], voices: [show.silverTrainArrives, show.fansCheer, show.welcomeBandDisagrees] },
  'notting-hill': { beds: [BREEZE], voices: [voice.needleRuns, voice.glassesRaised, chirps] },
  'hyde-park': { beds: [LAKE], voices: [voice.cannon, voice.gongOpens, voice.arrowStrikes, voice.waspsSwarm] },
  'oxford-circus': { beds: [CROWD], voices: [voice.crowdRoars, voice.torchFlares], tune: PARADE_DRUMS },
  chinatown: { beds: [CROWD], voices: [voice.sponsorGift, voice.coinsCounted, voice.glassesRaised] },
  'piccadilly-circus': {
    beds: [CROWD],
    voices: [show.huntersBreakIn, show.announcerSpeaks, show.channelsHop, voice.fountainsLeap],
  },
  'trafalgar-square': { beds: [CROWD], voices: [show.keyWound, show.toyRunsDown, voice.crowdRoars], tune: TIN_PARADE },
  'covent-garden': { beds: [CROWD], voices: [show.dressCatchesFire, voice.needleRuns], tune: RUNWAY_BEAT },
  'leicester-square': { beds: [CROWD], voices: [voice.crowdRoars, voice.broadcastBegins], tune: INTERVIEW_VAMP },
  'natural-history-museum': { beds: [DRAUGHT], voices: [voice.torchFlares, footsteps], tune: HALL_OF_VICTORS },
  'buckingham-palace': { beds: [BREEZE], voices: [voice.roseShears, voice.patrolMarches], tune: PRESIDENTS_ANTHEM },
  'somerset-house': { beds: [DRAUGHT], voices: [voice.arrowStrikes, voice.weightsDrop], tune: TRAINING_PULSE },
  'mile-end': { beds: [WATER], voices: [voice.netsHauled, voice.tridentThrown, drips] },
  westminster: { beds: [WATER, WIND], voices: [voice.gongOpens, voice.broadcastBegins, voice.hovercraftPasses] },
  'tower-bridge': { beds: [WATER], voices: [voice.hovercraftPasses, voice.tridentThrown] },
  'tower-hill': { beds: [EMBERS], voices: [voice.patrolMarches, voice.checkpointBuzzer, voice.hovercraftPasses] },
  'st-pauls': { beds: [WIND], voices: [voice.torchFlares, voice.gongOpens, voice.hovercraftPasses] },
  bank: { beds: [DRAUGHT], voices: [voice.coinsCounted, voice.countdown, voice.broadcastBegins] },
  'liverpool-street': { beds: [CROWD], voices: [voice.trainGlides, voice.checkpointBuzzer, voice.broadcastBegins] },
  waterloo: { beds: [WATER], voices: [voice.wheelTurns, voice.forceField, voice.cannon], tune: ARENA_CLOCK },
  'bond-street': { beds: [DRAUGHT], voices: [voice.needleRuns, voice.torchFlares], tune: FITTING_ROOM_MINUET },
  battersea: { beds: [SIMMER, EMBERS], voices: [voice.powerSurges, voice.forceField, voice.hovercraftPasses] },
  holborn: { beds: [DRAUGHT], voices: [voice.countdown, voice.forceField, voice.signalBreaksIn] },
};

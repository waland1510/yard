import { STREET_SOUNDS } from '../street-ambience';
import { CROWD, DRAUGHT, EMBERS, LAKE, SIMMER, WATER, WIND } from './beds';
import type { SoundScenes } from './sound-scene';
import {
  ARMOUR_MARCH,
  CANDLE_CHOIR,
  EMPTY_ROBES_WALTZ,
  HAUNTED_JIG,
  PLANETS_IN_GLASS,
  WINTER_CELLO,
} from './wizarding-tunes';
import * as voice from './wizarding-voices';

const { drips, owl, pub } = STREET_SOUNDS;

export const WIZARDING_SOUNDS: SoundScenes = {
  'regents-park': { beds: [WIND], voices: [voice.wingedHorses, voice.hungryHedge, owl] },
  marylebone: { beds: [SIMMER], voices: [voice.teaPours, voice.booksFlutter, pub] },
  'baker-street': { beds: [DRAUGHT], voices: [voice.smokeRings, voice.squeakyBoot, voice.crystalHum] },
  'camden-market': { beds: [CROWD], voices: [voice.wandDuel, voice.cauldronBubbles], tune: HAUNTED_JIG },
  'kings-cross': { beds: [EMBERS], voices: [voice.steamWhistle, voice.expressDeparts, voice.stuckTrolley] },
  'notting-hill': { beds: [WIND], voices: [voice.broomPasses, voice.learnerFalls, owl] },
  'hyde-park': { beds: [LAKE], voices: [voice.squidSurfaces, voice.swanHats, owl] },
  'oxford-circus': { beds: [CROWD], voices: [voice.uselessFirework, voice.jackInTheBox] },
  chinatown: { beds: [CROWD], voices: [voice.paperDragon, voice.drawersRattle, voice.wishLantern] },
  'piccadilly-circus': {
    beds: [CROWD],
    voices: [voice.portraitSnores, voice.portraitsQuarrel, voice.phoenixSings],
  },
  'trafalgar-square': { beds: [WIND], voices: [voice.chessMove, voice.chessTaken] },
  'covent-garden': { beds: [DRAUGHT], voices: [voice.carpetPasses, voice.restlessPot], tune: CANDLE_CHOIR },
  'leicester-square': { beds: [CROWD, WIND], voices: [voice.matchCrowd, voice.goldenBall, voice.broomPasses] },
  'natural-history-museum': {
    beds: [DRAUGHT],
    voices: [voice.bonesShift, voice.cupboardEyes, voice.dragonRoars],
  },
  'buckingham-palace': { beds: [DRAUGHT], voices: [voice.armourTickled, voice.distantBell], tune: ARMOUR_MARCH },
  'somerset-house': { beds: [WIND], voices: [voice.sleighBells, voice.iceCreaks], tune: WINTER_CELLO },
  'mile-end': { beds: [WATER], voices: [voice.phoenixSings, voice.dragonRoars, drips] },
  westminster: { beds: [WATER, DRAUGHT], voices: [voice.strikesThirteen, voice.memosFlutter, voice.politeSquid] },
  'tower-bridge': { beds: [WATER], voices: [voice.drownedShip, voice.squidSurfaces] },
  'tower-hill': { beds: [EMBERS], voices: [voice.dragonSnores, voice.owlPost] },
  'st-pauls': { beds: [WIND], voices: [voice.starsRing, voice.telescopeTurns, voice.distantBell] },
  bank: { beds: [EMBERS], voices: [voice.vaultCart, voice.goldPours, voice.dragonRoars] },
  'liverpool-street': { beds: [CROWD], voices: [voice.fickleBoard, voice.runawayTrunk, voice.carpetPasses] },
  waterloo: { beds: [WATER], voices: [voice.telescopeTurns, voice.starsRing], tune: PLANETS_IN_GLASS },
  'bond-street': { beds: [DRAUGHT], voices: [voice.tapeSnaps, voice.crystalHum], tune: EMPTY_ROBES_WALTZ },
  battersea: { beds: [SIMMER, EMBERS], voices: [voice.cauldronBubbles, voice.potionBoilsOver] },
  holborn: { beds: [WIND], voices: [voice.ghostWails, voice.boughSwats, voice.veilWhispers] },
};

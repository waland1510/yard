import { STREET_SOUNDS } from '../street-ambience';
import { BREEZE, CROWD, LAKE, SIMMER, SURF, WATER } from './beds';
import * as tune from './dream-tunes';
import * as voice from './dream-voices';
import type { SoundScenes } from './sound-scene';

const { bicycle, chirps, sprinkler } = STREET_SOUNDS;

export const DREAM_SOUNDS: SoundScenes = {
  'regents-park': { beds: [BREEZE], voices: [voice.butterflies, voice.picnicCork, chirps, sprinkler] },
  marylebone: { beds: [CROWD], voices: [voice.poodleWaits, voice.cakeStandTurns], tune: tune.CAKE_STAND },
  'baker-street': { beds: [BREEZE], voices: [voice.kissPops, voice.clueFound, voice.highHeels] },
  'camden-market': { beds: [CROWD], voices: [voice.rollerPasses, voice.partyCheers], tune: tune.ROLLER_DISCO },
  'kings-cross': { beds: [CROWD], voices: [voice.candyTrain, voice.bellhop, voice.kissPops] },
  'notting-hill': { beds: [BREEZE], voices: [voice.scoopDrops, voice.butterflies], tune: tune.ICE_CREAM_VAN },
  'hyde-park': { beds: [LAKE], voices: [voice.swansGossip, voice.picnicCork], tune: tune.BANDSTAND },
  'oxford-circus': { beds: [CROWD], voices: [voice.highHeels, voice.starShoeTwinkles], tune: tune.CHORUS_LINE },
  chinatown: { beds: [BREEZE], voices: [voice.bubbleTea, voice.fanOpens], tune: tune.PARASOL_KOTO },
  'piccadilly-circus': { beds: [CROWD], voices: [voice.perfumePuffs, voice.dreamHouseLift, voice.highHeels] },
  'trafalgar-square': {
    beds: [WATER],
    voices: [voice.flamingosBicker, voice.flamingoOnThePiano],
    tune: tune.SQUARE_BALLET,
  },
  'covent-garden': { beds: [CROWD], voices: [voice.camerasClick, voice.highHeels], tune: tune.RUNWAY },
  'leicester-square': { beds: [CROWD], voices: [voice.popcornPops, voice.andAction, voice.camerasClick] },
  'natural-history-museum': { beds: [LAKE], voices: [voice.shyClam, voice.lagoonSplash], tune: tune.LAGOON_HARP },
  'buckingham-palace': {
    beds: [BREEZE],
    voices: [voice.royalCarriage, voice.corgisComplain, voice.palaceFanfare],
  },
  'somerset-house': { beds: [BREEZE], voices: [voice.penguinsParade, voice.starShoeTwinkles], tune: tune.SNOW_GLOBE },
  'mile-end': { beds: [WATER], voices: [voice.rubberDuck, bicycle], tune: tune.CANAL_CAROUSEL },
  westminster: { beds: [WATER], voices: [voice.heartClock, voice.lidoDive, voice.flamingosBicker] },
  'tower-bridge': { beds: [SURF], voices: [voice.yachtBell, voice.swansGossip, voice.seagulls] },
  'tower-hill': { beds: [WATER], voices: [voice.towerHarp, voice.pennantsFlap, voice.flamingosBicker] },
  'st-pauls': { beds: [BREEZE], voices: [voice.weddingPeal, voice.riceThrown], tune: tune.WEDDING },
  bank: { beds: [CROWD], voices: [voice.piggyBankFed, voice.tillRings] },
  'liverpool-street': { beds: [SURF], voices: [voice.seasidePlane, voice.seagulls, voice.eagerSuitcase] },
  waterloo: { beds: [SURF], voices: [voice.seagulls, voice.swansGossip], tune: tune.PIER },
  'bond-street': { beds: [CROWD], voices: [voice.perfumePuffs, voice.bagPuppy], tune: tune.PERFUME_COUNTER },
  battersea: {
    beds: [WATER],
    voices: [voice.lipstickTwists, voice.kissPops, voice.partyCheers],
    tune: tune.BOAT_PARTY,
  },
  holborn: { beds: [SIMMER], voices: [voice.teapotPours, voice.lidRattles, voice.butterflies] },
};

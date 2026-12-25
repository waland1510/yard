import { STREET_SOUNDS } from '../street-ambience';
import { BREEZE, CROWD, DRAUGHT, EMBERS, LAKE, SIMMER, WATER, WIND } from './beds';
import { fansCheer } from './capitol-show-voices';
import { seagulls } from './dream-voices';
import type { SoundScenes } from './sound-scene';
import * as fair from './toronto-fair-tunes';
import * as lake from './toronto-lake-voices';
import * as place from './toronto-place-voices';
import * as town from './toronto-town-voices';
import * as transit from './toronto-transit-voices';
import * as tune from './toronto-tunes';

const { announcement, 'bin-lid': binLid, chirps, geese, gong, pigeons } = STREET_SOUNDS;

export const TORONTO_SOUNDS: SoundScenes = {
  'regents-park': { beds: [BREEZE], voices: [town.capybarasMutter, town.everybodyPhotographs, chirps] },
  marylebone: { beds: [CROWD], voices: [town.patioToasts, transit.streetcarWaits], tune: tune.PATIO_SEVENS },
  'baker-street': { beds: [SIMMER], voices: [town.punLands, town.bulbGoes, binLid] },
  'camden-market': { beds: [CROWD], voices: [town.fatSpits, town.raccoonsDisagree], tune: tune.VINTAGE_RACK },
  'kings-cross': {
    beds: [CROWD],
    voices: [transit.boardChanges, transit.tailInTheDoors, transit.speakerGivesUp, transit.jackhammer],
  },
  'notting-hill': {
    beds: [BREEZE],
    voices: [town.kaleChopped, town.raccoonsDisagree, chirps],
    tune: tune.KALE_GAVOTTE,
  },
  'hyde-park': { beds: [LAKE], voices: [lake.geeseTakeOff, lake.swanBoatPedals, lake.ferryCalls, lake.loonCalls] },
  'oxford-circus': { beds: [CROWD], voices: [transit.jackhammer, transit.truckReverses, transit.trainLeavesWithout] },
  chinatown: { beds: [CROWD], voices: [transit.streetcarWaits, transit.streetcarTakesTheCurve, town.fatSpits] },
  'piccadilly-circus': { beds: [CROWD], voices: [town.jinglesClash, town.bucketDrummer, announcement] },
  'trafalgar-square': { beds: [WIND], voices: [lake.skatersPass, lake.geeseTakeOff, town.everybodyPhotographs] },
  'covent-garden': { beds: [CROWD], voices: [town.fatSpits, town.kaleChopped, pigeons] },
  'leicester-square': { beds: [CROWD], voices: [place.premiereIsLate, fansCheer, gong], tune: tune.LONG_DELAY },
  'natural-history-museum': { beds: [DRAUGHT], voices: [lake.whaleSings, lake.crystalSettles, announcement] },
  'buckingham-palace': { beds: [BREEZE], voices: [town.guardSalutes, town.oneMorePhotograph, pigeons] },
  'somerset-house': {
    beds: [WATER],
    voices: [lake.iceMachinePasses, lake.skatersPass, lake.mastsClink],
    tune: fair.RINK_WALTZ,
  },
  'mile-end': { beds: [SIMMER], voices: [town.barrelRolls, town.oneMorePhotograph], tune: fair.TWELFTH_WEDDING },
  westminster: { beds: [DRAUGHT], voices: [town.clockFacesDisagree, gong, transit.streetcarTakesTheCurve] },
  'tower-bridge': { beds: [WATER], voices: [transit.bridgeStaysUp, transit.cyclistsRing, seagulls] },
  'tower-hill': {
    beds: [WIND],
    voices: [place.cannonWakesACar, transit.truckReverses],
    tune: fair.PIPER_BEHIND_THE_CONDOS,
  },
  'st-pauls': { beds: [CROWD], voices: [place.ballLeavesThePark, place.roofSticks], tune: fair.BALLPARK_ORGAN },
  bank: { beds: [DRAUGHT], voices: [place.tickerRuns, place.elevatorThinksAboutIt], tune: tune.ELEVATOR_LOOP },
  'liverpool-street': { beds: [CROWD], voices: [place.ribbonCut, transit.trainLeavesWithout, transit.speakerGivesUp] },
  waterloo: { beds: [CROWD], voices: [place.ringToss, town.fatSpits, seagulls], tune: fair.LAST_WEEKEND },
  'bond-street': { beds: [BREEZE], voices: [place.sportsCarParks, place.tinyDogObjects, town.patioToasts] },
  battersea: { beds: [EMBERS, WIND], voices: [place.chimneyMoans, place.boltFalls, binLid] },
  holborn: { beds: [BREEZE], voices: [place.cowAtTheGate, place.courtRises, geese] },
};

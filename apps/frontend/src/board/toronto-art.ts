import * as map from '../core/map-data';
import { ARTWORK, type Artwork } from './landmark-art';
import type { Pen } from './pen';
import * as centre from './toronto-art-centre';
import * as north from './toronto-art-north';
import * as south from './toronto-art-south';

export { TORONTO_SCENES } from './toronto-art-scenes';

/** London's drawings are fitted in between the stops, so Toronto's stand in the same places. */
const instead = (node: number, draw: (pen: Pen) => void, size: Partial<Artwork> = {}) =>
  [node, { ...ARTWORK[node], ...size, draw }] as const;

export const TORONTO_ARTWORK: Readonly<Record<number, Artwork>> = Object.fromEntries([
  instead(map.REGENTS_PARK, north.highPark),
  instead(map.MARYLEBONE, north.danforth),
  instead(map.BAKER_STREET, north.mirvishVillage),
  instead(map.CAMDEN_MARKET, north.kensington),
  instead(map.KINGS_CROSS, north.unionStation),
  instead(map.NOTTING_HILL, north.cabbagetown),
  instead(map.HYDE_PARK, north.centreIsland),
  instead(map.OXFORD_CIRCUS, north.yongeAndBloor),
  instead(map.CHINATOWN, ARTWORK[map.CHINATOWN].draw),
  instead(map.PICCADILLY_CIRCUS, centre.sankofaSquare),
  instead(map.TRAFALGAR_SQUARE, centre.nathanPhillips),
  instead(map.COVENT_GARDEN, centre.stLawrence),
  instead(map.LEICESTER_SQUARE, centre.kingWest),
  instead(map.NATURAL_HISTORY_MUSEUM, centre.royalMuseum),
  instead(map.BUCKINGHAM_PALACE, centre.casaLoma),
  instead(map.SOMERSET_HOUSE, centre.harbourfront),
  instead(map.MILE_END, centre.distillery),
  instead(map.WESTMINSTER, centre.oldCityHall),
  instead(map.TOWER_BRIDGE, south.cherryStreetBridge),
  instead(map.TOWER_HILL, south.fortYork),
  instead(map.ST_PAULS, south.skyDome, { height: 54 }),
  instead(map.BANK, south.bayStreet),
  instead(map.LIVERPOOL_STREET, south.eglinton),
  instead(map.WATERLOO, south.theEx),
  instead(map.BOND_STREET, south.yorkville, { height: 50 }),
  instead(map.BATTERSEA, south.hearn),
  instead(map.HOLBORN, south.osgoodeHall, { height: 54 }),
]);

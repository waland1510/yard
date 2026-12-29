import * as THREE from 'three';
import { patchMaterial } from './material-patch';
import type { RoomKind } from './room-picture';
import { ROOM_PICTURES, roomPictures } from './room-sheet';
import { SHELF } from './stock-art';
import { ROOM_DICE } from './window-dice';
import {
  BAY,
  BOARDED,
  CLEAR_OF_WALLS,
  COUNTERS,
  DRAWN,
  FAR_PLANE,
  HIGH,
  HOME_PLANE,
  LAMP_HEIGHT,
  NEAR_PLANE,
  RAIL,
  ROOM_CHOICES,
  SIDEBOARD,
  SIDEBOARD_DEEP,
  TABLES,
  THINGS,
  TRADE_PAINT,
} from './window-plan';

const KINDS: Record<RoomKind, number> = { home: 0, office: 1, shop: 2 };

const BAR_DEEP = 0.045;

const metres = (value: number) => value.toFixed(4);

const PASSED = /* glsl */ `
  flat varying vec4 vRoomSize;
  flat varying vec4 vRoomSash;
  flat varying vec4 vRoomFrame;
  flat varying vec4 vRoomLuck;
  flat varying vec4 vRoomMore;
  flat varying vec4 vRoomMood;
  flat varying vec4 vRoomSet;
  flat varying vec4 vRoomPlace;`;

const VERTEX = /* glsl */ `
  attribute vec4 roomSize;
  attribute vec4 roomSash;
  attribute vec4 roomFrame;
  attribute vec4 roomMood;
  attribute vec4 roomPlace;
  uniform int roomKind;
  ${PASSED}
  ${ROOM_DICE}
  ${ROOM_CHOICES}`;

const PASSED_ON = /* glsl */ `
  #include <begin_vertex>
  vRoomSize = roomSize;
  vRoomSash = roomSash;
  vRoomFrame = roomFrame;
  float roomNumber = floor(roomMood.z);
  vRoomLuck = roomDice(vec2(roomNumber, 17.));
  vRoomMore = vec4(roomDice(vec2(43., roomNumber)).xyz, roomPlace.w);
  vRoomSet = roomChoices(roomSize, roomNumber, int(mod(roomMood.w, 64.) + .5) - 1);
  vRoomPlace = vec4(roomPlace.xy, sin(roomPlace.z), cos(roomPlace.z));
  float roomAsked = fract(roomMood.z);
  float roomUsual = roomKind == 1 ? (vRoomLuck.w < .22 ? .12 : mix(.55, .92, vRoomLuck.w)) : mix(1., .6, vRoomLuck.w);
  vRoomMood = vec4(roomMood.x < 0. ? -1. - roomMood.x : roomMood.x, roomMood.yw, roomAsked > 0. ? roomAsked * 2. - .5 : roomUsual);`;

/** A wet road mirrors a picture taken from under the ground, and no real rooms are in that one. */
const TAKEN_OUT = /* glsl */ `
  #include <project_vertex>
  #ifndef ROOM_NEAR
    if (roomMood.x < 0. && cameraPosition.y > 0.) gl_Position = vec4(2., 2., 2., 1.);
  #endif`;

const ROOMS = /* glsl */ `
  uniform float roomShine;
  uniform float roomFade;
  uniform int roomKind;
  ${PASSED}
  ${ROOM_DICE}
  ${ROOM_PICTURES}
  ${TRADE_PAINT}

  bool roomServed() { return roomKind == 2 && vRoomSet.x > 0.; }
  bool roomHigh() { return roomKind == 1 && vRoomSize.y > ${metres(HIGH)}; }
  float roomFront() { return vRoomPlace.x == 0. ? 0. : ${metres(BAY.deep)}; }
  float roomLampHeight() { return min(vRoomSize.y - .6, ${metres(LAMP_HEIGHT)}); }

  float roomBox(vec2 at, vec2 middle, vec2 half_, float soft) {
    vec2 out_ = abs(at - middle) - half_;
    return 1. - smoothstep(-soft, soft, max(out_.x, out_.y));
  }

  vec3 roomPaint(float dice) {
    vec3 a = mix(vec3(.62, .55, .44), vec3(.42, .5, .47), step(.25, dice));
    vec3 b = mix(vec3(.55, .32, .26), vec3(.34, .4, .52), step(.75, dice));
    return mix(a, b, step(.5, dice));
  }

  vec3 roomOver(vec3 under, vec4 seen) { return seen.rgb + under * (1. - seen.a); }

  float roomShelfTake(float across, float row, float side) {
    return step(.5, roomDice(vec2(floor(across) + floor(vRoomLuck.x * 97.) + side * 5., row + 3.)).x);
  }

  vec3 roomTradeWall(vec2 at, float side, float soft, float grain) {
    vec3 paint = roomPaint(vRoomLuck.y);
    vec3 wood = roomWood(paint);
    vec3 wall = mix(wood, roomAboveWood(paint), smoothstep(-soft, soft, at.y - ${metres(BOARDED)}));
    vec2 panel = abs(vec2(fract(at.x / .62) - .5, (at.y - .68) / .9));
    float groove = smoothstep(.0, .02 + soft, abs(max(panel.x * .62, panel.y * .9) - .25));
    wall *= mix(1., .62 + .38 * groove, step(at.y, ${metres(BOARDED)}));
    wall = mix(wall, wood * 1.3, roomBox(at, vec2(vRoomSize.z, ${metres(BOARDED)}), vec2(40., .035), soft));
    float row = floor((at.y - 1.32) / ${metres(SHELF.tall)});
    if (side > .5 || row < 0. || row > 1. || (row + 1.) * ${metres(SHELF.tall)} + 1.32 > vRoomSize.y - .2) return wall;
    float across = at.x / ${metres(SHELF.wide)};
    vec2 spot = vec2((fract(across) - .5) * ${metres(SHELF.wide)}, at.y - 1.32 - row * ${metres(SHELF.tall)});
    return roomOver(wood * .7, roomShelf(floor(vRoomMood.z / 64.), roomShelfTake(across, row, side), spot, grain));
  }

  vec3 roomShopWall(vec2 at, float side, float soft, float grain) {
    vec3 wood = mix(vec3(.27, .17, .1), roomPaint(vRoomLuck.y) * .7, .4);
    float under = vRoomSize.y - at.y;
    vec3 wall = mix(wood, wood * 1.5, 1. - smoothstep(.2 - soft, .2 + soft, under));
    wall *= 1. - .5 * (1. - smoothstep(.0, .03 + soft, abs(under - .2)));
    float row = floor((at.y - .5) / ${metres(SHELF.tall)});
    if (row < 0.) {
      vec2 door = abs(vec2(fract(at.x / .8) - .5, at.y / .5 - .5));
      float groove = smoothstep(.0, .02 + soft, abs(max(door.x, door.y * .92) - .4));
      return wood * (.55 + .45 * groove);
    }
    if ((row + 1.) * ${metres(SHELF.tall)} + .5 > vRoomSize.y - .2) return wall;
    float across = at.x / ${metres(SHELF.wide)};
    vec2 spot = vec2((fract(across) - .5) * ${metres(SHELF.wide)}, fract((at.y - .5) / ${metres(SHELF.tall)}) * ${metres(SHELF.tall)});
    return roomOver(wall, roomShelf(floor(vRoomMood.z / 64.), roomShelfTake(across, row, side), spot, grain));
  }

  vec3 roomOfficeWall(vec2 at, float long_, float first, float soft, float grain) {
    vec3 upper = mix(vec3(.6, .62, .6), roomPaint(vRoomLuck.y) * 1.15, .45);
    vec3 wall = upper * mix(1., .62, step(at.y, .95));
    wall *= 1. - .35 * (1. - smoothstep(.0, .012 + soft, abs(abs(fract(at.x / .9) - .5) * .9 - .4))) * step(at.y, .95);
    float rail = max(roomBox(at, vec2(long_ * .5, .96), vec2(long_, .03), soft), roomBox(at, vec2(long_ * .5, .06), vec2(long_, .07), soft));
    if (roomHigh()) {
      wall = mix(wall, mix(upper, ROOM_CREAM, .6), smoothstep(-soft, soft, at.y - ${metres(RAIL)}));
      rail = max(rail, roomBox(at, vec2(long_ * .5, ${metres(RAIL)}), vec2(long_, .027), soft));
      float under = vRoomSize.y - at.y;
      wall = mix(wall, ROOM_CREAM * mix(.6, 1., smoothstep(.0, .06, abs(under - .11))), 1. - smoothstep(.17 - soft, .17 + soft, under));
    }
    wall = mix(wall, vec3(.78, .76, .7), rail);
    float count = max(1., floor(long_ / 2.));
    float each = long_ / count;
    float slot = clamp(floor(at.x / each), 0., count - 1.);
    ivec2 hangings = roomHangings();
    int which = hangings.x + int(mod(first + slot, float(hangings.y)));
    return roomOver(wall, roomPicture(which, vec2(at.x - (slot + .5) * each, at.y), grain));
  }

  vec3 roomHomeWall(vec2 at, float long_, float first, float soft, float grain) {
    vec3 wall = roomPaint(vRoomLuck.y);
    float print_ = mix(cos(at.x * 34.9), cos(at.x * 27.) * cos(at.y * 27.), step(.7, vRoomMore.x));
    wall *= 1. + .13 * print_ * step(.35, vRoomMore.x) * (1. - smoothstep(.012, .045, soft));
    wall *= mix(1., .72, step(at.y, 1.));
    float rail = max(roomBox(at, vec2(long_ * .5, 1.), vec2(long_, .035), soft), roomBox(at, vec2(long_ * .5, vRoomSize.y - .52), vec2(long_, .025), soft));
    wall = mix(wall, vec3(.82, .78, .7), max(rail, roomBox(at, vec2(long_ * .5, .07), vec2(long_, .08), soft)));
    float under = vRoomSize.y - at.y;
    wall = mix(wall, vec3(.8, .77, .7) * mix(.62, 1., smoothstep(.0, .06, abs(under - .15))), 1. - smoothstep(.17 - soft, .17 + soft, under));
    float middle = long_ < 2.4 ? long_ * .5 : clamp(long_ * (.3 + .4 * vRoomMore.x), .86, long_ - .86);
    ivec2 hangings = roomHangings();
    int which = hangings.x + int(mod(first, float(hangings.y)));
    return roomOver(wall, roomPicture(which, vec2(at.x - middle, at.y), grain));
  }

  vec3 roomWall(vec2 at, float side, float soft, float grain) {
    if (roomServed()) return roomTradeWall(at, side, soft, grain);
    if (roomKind == 2) return roomShopWall(at, side, soft, grain);
    float long_ = side > .5 ? vRoomSize.z - roomFront() : vRoomSize.x;
    float first = side > 1.5 ? vRoomSet.z : side > .5 ? vRoomSet.y : vRoomSet.x;
    return roomKind == 1 ? roomOfficeWall(at, long_, first, soft, grain) : roomHomeWall(at, long_, first, soft, grain);
  }

  vec3 roomCeiling(vec2 at, float soft, float on) {
    vec3 plaster = vec3(.74, .72, .68);
    if (roomKind == 1 && !roomHigh()) {
      vec2 tile = abs(fract(at / .6) - .5);
      plaster *= .5 - .12 * smoothstep(.46, .49, max(tile.x, tile.y)) * (1. - smoothstep(.02, .09, soft));
      return plaster + on * 2.6 * roomBox(vec2(fract(at.x / 1.5), fract(at.y / 1.8)), vec2(.5), vec2(.09, .36), .02);
    }
    if (roomServed()) return plaster * .75;
    if (roomKind == 2) {
      float spot = 1. - smoothstep(.05, .05 + soft * 1.5, length((fract(at / 1.1) - .5) * 1.1));
      return plaster * .6 + on * 3.4 * spot;
    }
    vec2 edge = min(at, vRoomSize.xz - at);
    float cove = abs(min(edge.x, edge.y) - .16);
    float rose = abs(length(at - vRoomSize.xz * vec2(.5, .45)) - .32);
    float lines = max(1. - smoothstep(.012, .012 + soft * 2., cove), roomKind == 0 ? 1. - smoothstep(.02, .02 + soft * 2., rose) : 0.);
    return plaster * (1. - .34 * lines);
  }

  float roomPlaneAt(int plane) {
    if (roomKind != 0) return plane == 0 ? ${metres(FAR_PLANE)} : ${metres(NEAR_PLANE)};
    return vRoomSize.x < 4.6 && int(vRoomSet.w) == ${SIDEBOARD} ? 1. - ${metres(SIDEBOARD_DEEP)} / vRoomSize.z : ${metres(HOME_PLANE)};
  }

  vec4 roomFurniture(vec2 at, float plane, float grain) {
    if (min(vRoomSize.x - 1.5, vRoomSize.z - 2.4) < 0.) return vec4(0.);
    float count = max(1., floor(vRoomSize.x / 2.3));
    float each = vRoomSize.x / count;
    float slot = clamp(floor(at.x / each), 0., count - 1.);
    vec4 dice = roomDice(vec2(slot + plane * 13., floor(vRoomLuck.y * 89.)));
    if (count > 1. && dice.w < .16 && !(roomServed() && plane < .5)) return vec4(0.);
    ivec2 things = roomThings();
    float kinds = roomKind == 2 ? ${THINGS.shop.length}. : float(things.y);
    int served = plane > .5 ? ${TABLES} + int(slot) % 2 : ${COUNTERS} + int(vRoomSet.x) - 1;
    int which = things.x + (roomServed() ? served : int(mod(vRoomSet.w + slot + (roomKind == 0 ? 0. : plane), kinds)));
    float loose = max(0., (each - roomSpans[which].x) * .5 - ${metres(CLEAR_OF_WALLS)}) * (dice.z * 2. - 1.);
    return roomPicture(which, vec2(at.x - (slot + .5) * each - loose, at.y), grain);
  }

  /** Unlike the pictures, its colour is not multiplied by its alpha. */
  vec4 roomPendant(vec2 at, vec3 lamp, float soft, float on) {
    float hung = at.y - roomLampHeight() + .14;
    float pitch = roomKind == 0 ? vRoomSize.x : vRoomSize.x / max(1., floor(vRoomSize.x / 1.6));
    float off = (fract(at.x / pitch) - .5) * pitch;
    float cloth = (1. - smoothstep(-soft, soft, abs(off) - .27 + hung * .55)) * roomBox(vec2(0., hung), vec2(0., .13), vec2(1., .13), soft);
    float globe = 1. - smoothstep(.15 - soft, .15 + soft, length(vec2(off, hung - .14)));
    float globes = roomKind == 1 ? 1. : step(.62, vRoomMore.y);
    float there = roomServed() || roomHigh() ? 1. : roomKind == 1 ? 0. : step(.2, vRoomMore.z);
    float shade_ = mix(cloth, globe, globes) * there;
    float cord = roomBox(vec2(off, hung), vec2(0., 5.26), vec2(.011, 5.), soft) * there;
    float ribs = 1. - .12 * smoothstep(.3, .5, abs(fract(off * 26.) - .5)) * (1. - globes);
    vec4 seen = vec4(vec3(.12, .09, .06), cord);
    return mix(seen, vec4(mix(vec3(.5, .46, .4), lamp * 2.3, on) * ribs, 1.), shade_);
  }

  vec4 roomDrape(vec2 at, float soft) {
    float side = abs(at.x - vRoomSize.x * .5);
    float half_ = vRoomSash.x * .5;
    bool someone = mod(vRoomMood.z, 64.) > .5;
    float drawn = half_ * (!someone && vRoomMore.y > .84 ? 1.02 : mix(.16, someone ? ${DRAWN.curtain.join(' : ')}, vRoomMore.y));
    float cloth = smoothstep(half_ - drawn - soft, half_ - drawn + soft, side + .02 * sin(at.y * 2.3 + vRoomLuck.x * 9.));
    float fold = .78 + .22 * sin(side * 88. + sin(at.y * 1.7) * .8 + vRoomLuck.z * 6.) * (1. - smoothstep(.006, .03, soft));
    vec3 dye = mix(roomPaint(fract(vRoomLuck.z * 7.3)), vec3(.86, .82, .74), step(.45, vRoomLuck.x));
    float drop = step(.6, vRoomLuck.z);
    float hem = vRoomSize.w + vRoomSash.y * (1. - (someone ? ${DRAWN.blind.join(' : ')}) * vRoomMore.x * drop);
    float blind = smoothstep(hem - soft, hem + soft, at.y) * drop;
    vec4 seen = vec4(dye * fold, cloth);
    return mix(seen, vec4(vec3(.8, .75, .64) * (.86 + .14 * step(.12, fract(at.y / .09))), 1.), blind) * vRoomMood.y;
  }

  vec3 roomRug(vec2 at, vec3 under, float soft) {
    vec2 half_ = vec2(vRoomSize.x * .36, min(vRoomSize.z * .24, 1.3));
    vec2 off = at - vRoomSize.xz * vec2(.5, .46);
    float hem = max(abs(off.x) - half_.x, abs(off.y) - half_.y);
    float which = floor(vRoomLuck.w * 4.);
    float stripe = (off.x + half_.x) / half_.x * 3.;
    float dyed = mod(floor(stripe), 3.);
    vec3 striped = dyed < .5 ? vec3(.46, .13, .05) : dyed < 1.5 ? vec3(.08, .15, .13) : vec3(.69, .38, .07);
    striped = mix(striped, vec3(.69, .6, .43), step(.44, fract(stripe)));
    vec3 woven = which > 2.5 ? vec3(.05, .09, .15) : vec3(.18, .03, .03);
    woven = mix(woven, vec3(.62, .54, .4), step(abs(hem + .12), .035));
    return mix(under, which < 1.5 ? striped : woven, 1. - smoothstep(-soft, soft, hem));
  }

  vec3 roomBars(vec2 at, vec2 slip, float soft) {
    float thick = vRoomFrame.a * .5;
    if (thick <= 0.) return vec3(0.);
    vec2 pane = vRoomSash.xy / vRoomSash.zw;
    vec2 from = at + slip * .5 - vec2((vRoomSize.x - vRoomSash.x) * .5, vRoomSize.w);
    vec2 line = floor(from / pane + .5);
    vec2 inner = vec2(greaterThan(line, vec2(.5))) * vec2(lessThan(line, vRoomSash.zw - .5));
    inner.y *= step(.5, abs(line.y * 2. - vRoomSash.w));
    vec2 wide = thick * mix(vec2(2.6), vec2(1.), inner);
    vec2 off = from - line * pane;
    vec2 cover = clamp((wide + abs(slip) * .5 - abs(off)) / (2. * soft) + .5, 0., 1.) * min(vec2(1.), wide / soft);
    vec2 lean = clamp(off / wide, -1., 1.);
    return vec3(max(cover.x, cover.y), cover.x >= cover.y ? vec2(lean.x, 0.) : vec2(0., lean.y));
  }`;

const LOOK_IN = /* glsl */ `
  vec3 roomAcross, roomUp;
  float roomBar;
  vec2 roomRound;
  {
    vec3 roomX = dFdx(-vViewPosition);
    vec3 roomY = dFdy(-vViewPosition);
    vec2 roomU = dFdx(vUv);
    vec2 roomV = dFdy(vUv);
    float roomTurn = roomU.x * roomV.y - roomU.y * roomV.x;
    roomAcross = normalize((roomX * roomV.y - roomY * roomU.y) / roomTurn);
    roomUp = normalize((roomY * roomU.x - roomX * roomV.x) / roomTurn);
    float roomGrain = max(length(roomU), length(roomV));
    float roomSoft = max(.006, .7 * roomGrain);
    vec3 roomBarred = roomBars(vUv, vec2(0.), roomSoft);
    roomBar = roomBarred.x;
    roomRound = roomBarred.yz;
    vec3 roomDull = vec3(0.);
    vec3 roomBright = vec3(0.);
    vec3 roomWay = normalize(-vViewPosition);
    vec3 paneRay = vec3(dot(roomWay, roomAcross), dot(roomWay, roomUp), max(1e-3, abs(dot(roomWay, normalize(vNormal)))));
    #ifdef ROOM_NEAR
    float roomFlank = max(0., roomBars(vUv, paneRay.xy * (${metres(BAR_DEEP)} / paneRay.z), roomSoft).x - roomBar);
    if (roomFade > 0.) {
    #endif
    float paneOff = vUv.x - vRoomSize.x * .5;
    vec2 paneTurn = vRoomPlace.zw;
    vec3 roomAt = vec3(vRoomSize.x * .5 + vRoomPlace.x + paneOff * paneTurn.y, vUv.y, vRoomPlace.y + paneOff * paneTurn.x);
    vec3 roomRay = vec3(paneRay.x * paneTurn.y - paneRay.z * paneTurn.x, paneRay.y, paneRay.x * paneTurn.x + paneRay.z * paneTurn.y);
    roomRay += vec3(lessThan(abs(roomRay), vec3(1e-4))) * 1e-4;
    vec2 roomWalls = (mix(vec2(0.), vRoomSize.xy, step(0., roomRay.xy)) - roomAt.xy) / roomRay.xy;
    float roomBack = ((roomRay.z > 0. ? vRoomSize.z : 0.) - roomAt.z) / roomRay.z;
    float roomFar = min(roomBack, min(roomWalls.x, roomWalls.y));
    vec3 roomEnd = roomAt + roomRay * roomFar;
    float roomOn = step(.001, vRoomMood.x);
    int roomWho = int(mod(vRoomMood.z, 64.) + .5) - 1;
    vec4 roomPose = roomWho < 0 ? vec4(0.) : roomSpans[roomWho];
    float roomTelly = step(2., mod(roomPose.w, 4.));
    vec3 roomLamp = mix(vec3(.86, .95, 1.), vec3(1., .62, .33), vRoomMood.w);
    roomLamp = mix(roomLamp, vec3(.34, .5, .86), roomTelly);
    float roomEye = max(.2, length(vViewPosition));
    float roomEndGrain = roomGrain * (1. + roomFar / roomEye);
    vec3 roomSkin;
    if (roomFar == roomWalls.y) {
      float boards = .8 + .2 * step(.06, fract(roomEnd.x / .16));
      vec3 floor_ = roomKind == 1 ? vec3(.17, .19, .21) * (.92 + .08 * step(.5, fract(roomEnd.x))) : vec3(.27, .17, .1) * boards;
      if (roomKind == 0 || (roomKind == 2 && !roomServed())) floor_ = roomRug(roomEnd.xz, floor_, roomSoft);
      roomSkin = roomRay.y > 0. ? roomCeiling(roomEnd.xz, roomSoft * (1. + roomFar * .25), roomOn) : floor_;
    } else {
      float roomSide = roomFar == roomBack ? 0. : roomRay.x > 0. ? 1. : 2.;
      float roomAlong = roomSide > 1.5 ? roomEnd.z - roomFront() : roomSide > .5 ? vRoomSize.z - roomEnd.z : roomEnd.x * step(0., roomRay.z);
      vec2 roomFace = vec2(roomAlong, roomEnd.y);
      roomSkin = roomWall(roomFace, roomSide, roomSoft * (1. + roomFar * .25), roomEndGrain) * (roomSide > .5 ? .8 : 1.);
    }
    bool roomHome = roomKind == 0;
    float roomBulb = roomHome || roomServed() || roomHigh() ? roomLampHeight() : vRoomSize.y - .35;
    vec3 roomGap = roomEnd - vec3(vRoomSize.x * .5, roomBulb, vRoomSize.z * (roomHome ? .45 : .4));
    float roomNearness = dot(roomGap, roomGap);
    float roomFall = roomHome ? .2 + 1.2 / (1. + roomNearness * .85) : .38 + .8 / (1. + roomNearness * .3);
    roomLamp *= mix(mix(vec3(1.), vec3(1., .8, .6), vRoomMood.w), vec3(1.), smoothstep(.2, .9, roomFall));
    float roomDim = mix(.34, .05, clamp(roomEnd.z / vRoomSize.z, 0., 1.)) * mix(.6, 1.25, clamp(1. - roomEnd.y / vRoomSize.y, 0., 1.));
    for (int i = roomHome ? 1 : 0; i < 2; i++) {
      float roomPart = roomPlaneAt(i);
      float roomStand = (vRoomSize.z * roomPart - roomAt.z) / roomRay.z;
      if (roomStand <= 0. || roomStand >= roomFar) continue;
      vec4 roomThing = roomFurniture((roomAt + roomRay * roomStand).xy, float(i), roomGrain * (1. + roomStand / roomEye));
      roomSkin = roomOver(roomSkin, roomThing);
      roomFall = mix(roomFall, i == 0 ? .72 : .84, roomThing.a);
      roomDim = mix(roomDim, mix(.3, .1, roomPart), roomThing.a);
    }
    for (int i = roomHome ? 1 : 0; i < 2; i++) {
      float roomHang = (vRoomSize.z * (i == 0 ? .82 : .45) - roomAt.z) / roomRay.z;
      if (roomHang <= 0. || roomHang >= roomFar) continue;
      vec4 roomLight = roomPendant((roomAt + roomRay * roomHang).xy, mix(vec3(.4), roomLamp, roomOn), roomSoft * 1.4, roomOn * (1. - roomTelly));
      roomSkin = mix(roomSkin, roomLight.rgb, roomLight.a);
      roomFall = mix(roomFall, .9, roomLight.a);
    }
    vec4 roomPerson = vec4(0.);
    float roomSat = mod(roomPose.w, 2.);
    if (roomWho >= 0) {
      float roomNear = (roomPose.z - roomAt.z) / roomRay.z;
      float roomFlip = vRoomLuck.z > .5 || roomPose.w > 3.5 ? 1. : -1.;
      vec2 roomSpot = (roomAt + roomRay * roomNear).xy - vec2(vRoomSize.x * .5 + vRoomMore.w, roomSat * vRoomSize.w);
      if (roomNear > 0. && roomNear < roomFar) roomPerson = roomPicture(roomWho, vec2(roomSpot.x * roomFlip, roomSpot.y), roomGrain * (1. + roomNear / roomEye));
      if (roomSat < .5) {
        roomSkin = roomOver(roomSkin, roomPerson);
        roomFall = mix(roomFall, .74, roomPerson.a);
        roomDim = mix(roomDim, .4, roomPerson.a);
      }
    }
    vec4 roomVeil = roomDrape(vUv + paneRay.xy * (.1 / paneRay.z), roomSoft);
    roomSkin = mix(roomSkin, roomVeil.rgb, roomVeil.a);
    roomFall = mix(roomFall, .4, roomVeil.a);
    roomDim = mix(roomDim, .42, roomVeil.a);
    if (roomSat > .5) {
      roomSkin = roomOver(roomSkin, roomPerson);
      roomFall = mix(roomFall, .5, roomPerson.a);
      roomDim = mix(roomDim, .7, roomPerson.a);
    }
    roomDull = roomSkin * roomDim * (1. - roomOn * .5);
    roomBright = roomSkin * roomLamp * (roomFall * vRoomMood.x * roomShine * mix(.6, 1.15, vRoomLuck.y));
    #ifdef ROOM_NEAR
    }
    vec3 roomEdge = vRoomFrame.rgb * mix(vec3(1.), vec3(1., .8, .58), vRoomMood.w) * min(1., vRoomMood.x * roomShine) * .75;
    roomDull = mix(roomDull * roomFade, vRoomFrame.rgb * .4, roomFlank);
    roomBright = mix(roomBright * roomFade, roomEdge, roomFlank);
    diffuseColor.a = max(roomFade, roomBar + roomFlank);
    #endif
    diffuseColor.rgb = mix(roomDull, vRoomFrame.rgb, roomBar);
    totalEmissiveRadiance = roomBright * (1. - roomBar);
  }`;

const OLD_GLASS = /* glsl */ `
  {
    vec2 roomPane = floor((vUv - vec2((vRoomSize.x - vRoomSash.x) * .5, vRoomSize.w)) / (vRoomSash.xy / vRoomSash.zw));
    vec2 roomLean = (roomDice(roomPane + floor(vRoomLuck.xy * 97.)).xy - .5) * .035;
    vec2 roomTilt = mix(roomLean, roomRound * .8, roomBar);
    normal = normalize(normal + roomAcross * roomTilt.x + roomUp * roomTilt.y);
  }`;

/** After the direct lights: rippled or brighter, the sun's reflection looks like a fire inside. */
const RIPPLES = /* glsl */ `
  reflectedLight.directSpecular /= max(1., max3(reflectedLight.directSpecular) * .7);
  {
    vec2 roomRipple = .006 * vec2(sin(vUv.y * 9. + sin(vUv.x * 5.) * 1.7), sin(vUv.x * 11. + sin(vUv.y * 4.) * 1.3));
    geometryNormal = normalize(geometryNormal + (roomAcross * roomRipple.x + roomUp * roomRipple.y) * (1. - roomBar));
  }`;

const HOUSES_OPPOSITE = /* glsl */ `
  #if defined( USE_ENVMAP ) && defined( STANDARD )
  {
    vec3 roomGlance = inverseTransformDirection(reflect(-normalize(vViewPosition), geometryNormal), viewMatrix);
    radiance *= mix(mix(.35, 2.6, smoothstep(.08, .5, roomGlance.y)), 1., roomBar);
  }
  #endif`;

export function roomGlass(kind: RoomKind, shine: number, fade?: { value: number }): THREE.MeshStandardMaterial {
  const glass = new THREE.MeshStandardMaterial({ roughness: 0.05, metalness: 0 });
  glass.defines = { ...glass.defines, USE_UV: '' };
  if (fade) {
    glass.defines.ROOM_NEAR = '';
    glass.setValues({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
  }
  const own = { roomKind: { value: KINDS[kind] }, roomShine: { value: shine }, roomFade: fade ?? { value: 1 } };
  const pictures = roomPictures();
  return patchMaterial(glass, fade ? 'room-glass-near' : 'room-glass', (shader) => {
    Object.assign(shader.uniforms, own, pictures);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${VERTEX}`)
      .replace('#include <begin_vertex>', PASSED_ON)
      .replace('#include <project_vertex>', TAKEN_OUT);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>${ROOMS}`)
      .replace('#include <map_fragment>', LOOK_IN)
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .55, roomBar);'
      )
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${OLD_GLASS}`)
      .replace('#include <lights_fragment_maps>', `${RIPPLES}\n#include <lights_fragment_maps>${HOUSES_OPPOSITE}`);
  });
}

import * as THREE from 'three';
import { patchMaterial } from './material-patch';
import { GUEST_LOOK, type Guest, guestNumber, guestSheet } from './room-guests';

export type RoomKind = 'home' | 'office' | 'shop';

export interface Outlook {
  kind: RoomKind;
  /** `sill` is above the room's own floor; the window must fit inside `across` by `up`. */
  room: readonly [across: number, up: number, depth: number, sill: number];
  panes: readonly [across: number, up: number];
  /** 0 for a dark room, about 1 for one with the lamps on. */
  light: number;
  /** 0 for cold tubes, 1 for amber filaments. Left to luck when absent. */
  warmth?: number;
  drapes: number;
  bars?: { colour: THREE.Color; width: number };
  guest?: Guest;
}

type Spot = readonly [number, number, number];

const KINDS: Record<RoomKind, number> = { home: 0, office: 1, shop: 2 };

const DICE = /* glsl */ `
  vec4 roomDice(vec2 cell) {
    vec4 p = fract(vec4(cell.xyxy) * vec4(.1031, .1030, .0973, .1099));
    p += dot(p, p.wzxy + 33.33);
    return fract((p.xxyz + p.yzzw) * p.zywx);
  }`;

const PASSED = /* glsl */ `
  flat varying vec4 vRoomSize;
  flat varying vec4 vRoomSash;
  flat varying vec4 vRoomFrame;
  flat varying vec4 vRoomLuck;
  flat varying vec4 vRoomMore;
  flat varying vec4 vRoomMood;`;

const VERTEX = /* glsl */ `
  attribute vec4 roomSize;
  attribute vec4 roomSash;
  attribute vec4 roomFrame;
  attribute vec4 roomMood;
  uniform int roomKind;
  ${PASSED}
  ${DICE}`;

const ROOMS = /* glsl */ `
  uniform float roomShine;
  uniform int roomKind;
  ${PASSED}
  ${DICE}
  ${GUEST_LOOK}

  float roomBox(vec2 at, vec2 middle, vec2 half_, float soft) {
    vec2 out_ = abs(at - middle) - half_;
    return 1. - smoothstep(-soft, soft, max(out_.x, out_.y));
  }

  vec3 roomPaint(float dice) {
    vec3 a = mix(vec3(.62, .55, .44), vec3(.42, .5, .47), step(.25, dice));
    vec3 b = mix(vec3(.55, .32, .26), vec3(.34, .4, .52), step(.75, dice));
    return mix(a, b, step(.5, dice));
  }

  vec3 roomWall(vec3 at, float soft) {
    vec2 size = vRoomSize.xy;
    if (roomKind == 1) {
      vec3 wall = vec3(.6, .62, .62);
      float desk = roomBox(at.xy, vec2(size.x * .5, .62), vec2(size.x * .42, .1), soft);
      wall = mix(wall, vec3(.2, .19, .18), desk);
      float screen = roomBox(vec2(mod(at.x, 1.1), at.y), vec2(.55, .98), vec2(.24, .17), soft);
      wall = mix(wall, vec3(.3, .42, .5), screen);
      float press = step(.45, vRoomLuck.y) * roomBox(vec2(mod(at.x + vRoomLuck.x, 1.9), at.y), vec2(.6, 1.15), vec2(.5, 1.15), soft);
      return mix(wall, vec3(.3, .26, .22) * (.8 + .2 * step(.05, fract(at.y / .38))), press);
    }
    if (roomKind == 2) {
      vec3 wall = mix(vec3(.5, .4, .3), roomPaint(vRoomLuck.y), .5);
      vec2 cell = vec2(at.x / .34, at.y / .42);
      float goods = roomBox(fract(cell), vec2(.5, .42), vec2(.36, .34), soft * 2.6) * step(.4, at.y) * step(at.y, size.y - .5);
      vec4 tone = roomDice(floor(cell) + floor(vRoomLuck.xy * 91.));
      vec3 dye = mix(vec3(dot(tone.rgb, vec3(.33))), tone.rgb, .5) * vec3(.9, .76, .62) + .05;
      wall = mix(wall, mix(vec3(.16, .11, .08), dye, step(.18, tone.a)), goods);
      return mix(wall, vec3(.2, .13, .09), step(fract(cell.y), .07) * step(.4, at.y));
    }
    vec3 wall = roomPaint(vRoomLuck.y);
    float print_ = mix(cos(at.x * 34.9), cos(at.x * 27.) * cos(at.y * 27.), step(.7, vRoomMore.x));
    wall *= 1. + .13 * print_ * step(.35, vRoomMore.x) * (1. - smoothstep(.012, .045, soft));
    wall *= mix(1., .72, step(at.y, 1.));
    float rail = max(roomBox(at.xy, vec2(size.x * .5, 1.), vec2(size.x, .035), soft), roomBox(at.xy, vec2(size.x * .5, size.y - .52), vec2(size.x, .025), soft));
    wall = mix(wall, vec3(.82, .78, .7), rail);
    float under = size.y - at.y;
    wall = mix(wall, vec3(.8, .77, .7) * mix(.62, 1., smoothstep(.0, .06, abs(under - .15))), 1. - smoothstep(.17 - soft, .17 + soft, under));
    vec2 frame = vec2(size.x * (.3 + .4 * vRoomMore.x), min(1.95, size.y - 1.));
    wall = mix(wall, vec3(.34, .22, .09), roomBox(at.xy, frame, vec2(.45, .36), soft));
    vec3 land = mix(vec3(.24, .22, .15), vRoomMore.yzw * vec3(.4, .36, .3), .35);
    vec3 scene_ = mix(land, vec3(.6, .56, .48), smoothstep(-.04, .05, at.y - frame.y + .05 * sin(at.x * 9.) + .03 * sin(at.x * 23.)));
    wall = mix(wall, scene_, roomBox(at.xy, frame, vec2(.38, .29), soft));
    float shelf = step(.55, vRoomLuck.w) * roomBox(at.xy, vec2(size.x * .84, 1.2), vec2(.42, 1.2), soft);
    vec3 spine = roomDice(floor(vec2(at.x / .055, at.y / .34)) + 7.).rgb;
    vec3 books = mix(vec3(.12, .08, .05), spine * vec3(.62, .46, .36) + .05, step(.16, fract(at.y / .34)));
    return mix(wall, books, shelf);
  }

  vec3 roomCeiling(vec2 at, float soft, float on) {
    vec3 plaster = vec3(.74, .72, .68);
    if (roomKind == 1) {
      vec2 tile = abs(fract(at / .6) - .5);
      plaster *= .5 - .12 * smoothstep(.46, .49, max(tile.x, tile.y)) * (1. - smoothstep(.02, .09, soft));
      return plaster + on * 2.6 * roomBox(vec2(fract(at.x / 1.5), fract(at.y / 1.8)), vec2(.5), vec2(.09, .36), .02);
    }
    if (roomKind == 2) {
      float spot = 1. - smoothstep(.05, .05 + soft * 1.5, length((fract(at / 1.1) - .5) * 1.1));
      return plaster * .6 + on * 3.4 * spot;
    }
    vec2 edge = min(at, vRoomSize.xz - at);
    float cove = abs(min(edge.x, edge.y) - .16);
    float rose = abs(length(at - vRoomSize.xz * vec2(.5, .45)) - .32);
    float lines = max(1. - smoothstep(.012, .012 + soft * 2., cove), 1. - smoothstep(.02, .02 + soft * 2., rose));
    return plaster * (1. - .34 * lines);
  }

  vec4 roomFurniture(vec2 at, vec3 lamp, float soft, float on) {
    if (roomKind > 0) return vec4(0.);
    float hung = at.y - vRoomSize.y + .74;
    float off = at.x - vRoomSize.x * .5;
    float cloth = (1. - smoothstep(-soft, soft, abs(off) - .27 + hung * .55)) * roomBox(vec2(0., hung), vec2(0., .13), vec2(1., .13), soft);
    float globe = 1. - smoothstep(.15 - soft, .15 + soft, length(vec2(off, hung - .14)));
    float pendant = mix(cloth, globe, step(.62, vRoomMore.y)) * step(.2, vRoomMore.z);
    float cord = roomBox(vec2(off, hung), vec2(0., .5), vec2(.011, .24), soft) * step(.2, vRoomMore.z);
    float x = at.x - vRoomSize.x * (.22 + .56 * vRoomMore.w);
    float shade_ = (1. - smoothstep(-soft, soft, abs(x) - .13 - (1.46 - at.y) * .32)) * roomBox(vec2(0., at.y), vec2(0., 1.33), vec2(1., .13), soft);
    float stand = roomBox(vec2(x, at.y), vec2(0., .95), vec2(.018, .3), soft);
    float middle = vRoomSize.x * (.35 + .3 * vRoomMore.z);
    float sofa = roomBox(at, vec2(middle, .4), vec2(.85, .4 - .06 * smoothstep(.6, .85, abs(at.x - middle))), soft);
    vec4 seen = vec4(mix(vec3(.24, .15, .12), vec3(.16, .2, .22), step(.5, vRoomMore.x)), sofa);
    seen = mix(seen, vec4(vec3(.12, .09, .06), 1.), max(stand * step(.35, vRoomLuck.x), cord));
    seen = mix(seen, vec4(lamp * 2.1, 1.), shade_ * step(.35, vRoomLuck.x));
    return mix(seen, vec4(mix(vec3(.5, .46, .4), lamp * 2.3, on), 1.), pendant);
  }

  vec4 roomDrape(vec2 at, float soft) {
    float side = abs(at.x - vRoomSize.x * .5);
    float half_ = vRoomSash.x * .5;
    float drawn = half_ * (vRoomMore.y > .84 ? 1.02 : mix(.16, .5, vRoomMore.y));
    float cloth = smoothstep(half_ - drawn - soft, half_ - drawn + soft, side + .02 * sin(at.y * 2.3 + vRoomLuck.x * 9.));
    float fold = .78 + .22 * sin(side * 88. + sin(at.y * 1.7) * .8 + vRoomLuck.z * 6.) * (1. - smoothstep(.006, .03, soft));
    vec3 dye = mix(roomPaint(fract(vRoomLuck.z * 7.3)), vec3(.86, .82, .74), step(.45, vRoomLuck.x));
    float drop = step(.6, vRoomLuck.z);
    float hem = vRoomSize.w + vRoomSash.y * (1. - .75 * vRoomMore.x * drop);
    float blind = smoothstep(hem - soft, hem + soft, at.y) * drop;
    vec4 seen = vec4(dye * fold, cloth);
    return mix(seen, vec4(vec3(.8, .75, .64) * (.86 + .14 * step(.12, fract(at.y / .09))), 1.), blind) * vRoomMood.y;
  }

  float roomBars(vec2 at, float soft) {
    float thick = vRoomFrame.a * .5;
    if (thick <= 0.) return 0.;
    vec2 pane = vRoomSash.xy / vRoomSash.zw;
    vec2 from = at - vec2((vRoomSize.x - vRoomSash.x) * .5, vRoomSize.w);
    vec2 line = floor(from / pane + .5);
    vec2 inner = vec2(greaterThan(line, vec2(.5))) * vec2(lessThan(line, vRoomSash.zw - .5));
    inner.y *= step(.5, abs(line.y * 2. - vRoomSash.w));
    vec2 wide = thick * mix(vec2(2.6), vec2(1.), inner);
    vec2 cover = clamp((wide - abs(from - line * pane)) / (2. * soft) + .5, 0., 1.) * min(vec2(1.), wide / soft);
    return max(cover.x, cover.y);
  }`;

const LOOK_IN = /* glsl */ `
  vec3 roomAcross, roomUp;
  float roomBar;
  {
    vec3 roomX = dFdx(-vViewPosition);
    vec3 roomY = dFdy(-vViewPosition);
    vec2 roomU = dFdx(vUv);
    vec2 roomV = dFdy(vUv);
    float roomTurn = roomU.x * roomV.y - roomU.y * roomV.x;
    roomAcross = normalize((roomX * roomV.y - roomY * roomU.y) / roomTurn);
    roomUp = normalize((roomY * roomU.x - roomX * roomV.x) / roomTurn);
    vec3 roomWay = normalize(-vViewPosition);
    vec3 roomRay = vec3(dot(roomWay, roomAcross), dot(roomWay, roomUp), max(1e-3, abs(dot(roomWay, normalize(vNormal)))));
    roomRay.xy += vec2(lessThan(abs(roomRay.xy), vec2(1e-4))) * 1e-4;
    vec3 roomAt = vec3(vUv, 0.);
    float roomSoft = max(.006, .7 * max(length(roomU), length(roomV)));
    vec2 roomWalls = (mix(vec2(0.), vRoomSize.xy, step(0., roomRay.xy)) - roomAt.xy) / roomRay.xy;
    float roomBack = vRoomSize.z / roomRay.z;
    float roomFar = min(roomBack, min(roomWalls.x, roomWalls.y));
    vec3 roomEnd = roomAt + roomRay * roomFar;
    float roomOn = step(.001, vRoomMood.x);
    float roomTelly = roomGuestLit(vRoomMood.z);
    vec3 roomLamp = mix(vec3(.86, .95, 1.), vec3(1., .57, .27), vRoomMood.w);
    roomLamp = mix(roomLamp, vec3(.34, .5, .86), roomTelly);
    vec3 roomSkin;
    if (roomFar == roomWalls.y) {
      roomSkin = roomRay.y > 0. ? roomCeiling(roomEnd.xz, roomSoft * (1. + roomFar * .25), roomOn) : vec3(.2, .13, .08) * (.8 + .2 * step(.06, fract(roomEnd.x / .16)));
    } else {
      vec3 roomFace = roomFar == roomBack ? roomEnd : vec3(roomEnd.z, roomEnd.y, roomEnd.x);
      roomSkin = roomWall(roomFace, roomSoft * (1. + roomFar * .25)) * (roomFar == roomBack ? 1. : .8);
    }
    bool roomHome = roomKind == 0;
    vec3 roomGap = roomEnd - vRoomSize.xyz * vec3(.5, 1., roomHome ? .45 : .4) + vec3(0., roomHome ? .6 : .35, 0.);
    float roomNearness = dot(roomGap, roomGap);
    float roomFall = roomHome ? .16 + 1.2 / (1. + roomNearness * .85) : .34 + .8 / (1. + roomNearness * .3);
    roomLamp *= mix(mix(vec3(1.), vec3(1., .8, .6), vRoomMood.w), vec3(1.), smoothstep(.2, .9, roomFall));
    float roomDim = mix(.34, .05, clamp(roomEnd.z / vRoomSize.z, 0., 1.)) * mix(.6, 1.25, clamp(1. - roomEnd.y / vRoomSize.y, 0., 1.));
    float roomStand = vRoomSize.z * .45 / roomRay.z;
    if (roomStand < roomFar) {
      vec4 roomThing = roomFurniture((roomAt + roomRay * roomStand).xy, mix(vec3(.4), roomLamp, roomOn), roomSoft * 1.4, roomOn * (1. - roomTelly));
      roomSkin = mix(roomSkin, roomThing.rgb, roomThing.a);
      roomFall = mix(roomFall, .85, roomThing.a);
    }
    float roomShade = 0.;
    float roomPerch = 0.;
    if (vRoomMood.z > .5) {
      float roomWho = vRoomMood.z;
      float roomNear = roomGuestBack(roomWho) / roomRay.z;
      float roomSat = roomGuestSill(roomWho);
      float roomMiddle = vRoomSize.x * .5 + (vRoomMore.z - .5) * vRoomSash.x * mix(.3, .55, roomSat);
      float roomSide = vRoomLuck.z > .5 ? 1. : -1.;
      roomShade = step(roomNear, roomFar) * roomGuest((roomAt + roomRay * roomNear).xy, roomWho, roomMiddle, roomSat * vRoomSize.w, roomSide, roomSoft);
      roomPerch = roomShade * roomSat;
      roomShade -= roomPerch;
    }
    roomSkin = mix(roomSkin, vec3(.07, .055, .05), roomShade);
    roomFall = mix(roomFall, .5, roomShade);
    vec4 roomVeil = roomDrape((roomAt + roomRay * (.1 / roomRay.z)).xy, roomSoft);
    roomSkin = mix(roomSkin, roomVeil.rgb, roomVeil.a);
    roomFall = mix(roomFall, .4, roomVeil.a);
    roomDim = mix(roomDim, .42, roomVeil.a);
    roomSkin = mix(roomSkin, vec3(.09, .07, .06), roomPerch);
    roomBar = roomBars(roomAt.xy, roomSoft);
    diffuseColor.rgb = mix(roomSkin * roomDim * (1. - roomOn * .5), vRoomFrame.rgb, roomBar);
    totalEmissiveRadiance = roomSkin * roomLamp * (roomFall * vRoomMood.x * roomShine * mix(.6, 1.15, vRoomLuck.y) * (1. - roomBar));
  }`;

const OLD_GLASS = /* glsl */ `
  {
    vec2 roomPane = floor((vUv - vec2((vRoomSize.x - vRoomSash.x) * .5, vRoomSize.w)) / (vRoomSash.xy / vRoomSash.zw));
    vec2 roomLean = (roomDice(roomPane + floor(vRoomLuck.xy * 97.)).xy - .5) * .035;
    normal = normalize(normal + (roomAcross * roomLean.x + roomUp * roomLean.y) * (1. - roomBar));
  }`;

/** Rippled, or brighter than this, the sun's reflection looks like a fire in the room. */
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

function roomGlass(kind: RoomKind, shine: number): THREE.MeshStandardMaterial {
  const glass = new THREE.MeshStandardMaterial({ roughness: 0.05, metalness: 0 });
  glass.defines = { ...glass.defines, USE_UV: '' };
  const roomKind = { value: KINDS[kind] };
  const roomShine = { value: shine };
  const roomGuests = { value: guestSheet() };
  return patchMaterial(glass, 'room-glass', (shader) => {
    Object.assign(shader.uniforms, { roomKind, roomShine, roomGuests });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>${VERTEX}`).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vRoomSize = roomSize;
      vRoomSash = roomSash;
      vRoomFrame = roomFrame;
      float roomNumber = floor(roomMood.z);
      vRoomLuck = roomDice(vec2(roomNumber, 17.));
      vRoomMore = roomDice(vec2(43., roomNumber));
      float roomAsked = fract(roomMood.z);
      float roomUsual = roomKind == 1 ? (vRoomLuck.w < .22 ? .12 : mix(.55, .92, vRoomLuck.w)) : mix(1., .6, vRoomLuck.w);
      vRoomMood = vec4(roomMood.xyw, roomAsked > 0. ? roomAsked * 2. - .5 : roomUsual);`
    );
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

const CORNERS = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

class Sheet {
  private readonly at: number[] = [];
  private readonly facing: number[] = [];
  private readonly uv: number[] = [];
  private readonly size: number[] = [];
  private readonly sash: number[] = [];
  private readonly frame: number[] = [];
  private readonly mood: number[] = [];
  private readonly index: number[] = [];

  add(place: THREE.Matrix4, [x, y, z]: Spot, [w, h]: readonly [number, number], outlook: Outlook, luck: number) {
    const { room, panes, light, warmth, drapes, bars, guest } = outlook;
    const base = this.at.length / 3;
    const number = Math.floor(luck * 4096) + (warmth === undefined ? 0 : 0.25 + warmth / 2);
    const facing = new THREE.Vector3(0, 0, 1).transformDirection(place);
    const spot = new THREE.Vector3();
    for (const [s, t] of CORNERS) {
      spot.set(x + (s - 0.5) * w, y + t * h, z).applyMatrix4(place);
      this.at.push(spot.x, spot.y, spot.z);
      this.facing.push(facing.x, facing.y, facing.z);
      this.uv.push(room[0] / 2 + (s - 0.5) * w, room[3] + t * h);
      this.size.push(...room);
      this.sash.push(w, h, ...panes);
      this.frame.push(bars?.colour.r ?? 0, bars?.colour.g ?? 0, bars?.colour.b ?? 0, bars?.width ?? 0);
      this.mood.push(light, drapes, number, guestNumber(guest));
    }
    this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  geometry(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    const give = (name: string, values: number[], each: number) =>
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, each));
    give('position', this.at, 3);
    give('normal', this.facing, 3);
    give('uv', this.uv, 2);
    give('roomSize', this.size, 4);
    give('roomSash', this.sash, 4);
    give('roomFrame', this.frame, 4);
    give('roomMood', this.mood, 4);
    geometry.setIndex(this.index);
    return geometry;
  }
}

/** High tier only: the shader traces the room behind every pixel of glass. */
export class Glazing {
  private readonly sheets = new Map<RoomKind, Sheet>();

  /** `at` is the middle of the sill. `luck`, 0 to 1, settles what the room looks like. */
  pane(place: THREE.Matrix4, outlook: Outlook, at: Spot, size: readonly [number, number], luck: number): void {
    let sheet = this.sheets.get(outlook.kind);
    if (!sheet) {
      sheet = new Sheet();
      this.sheets.set(outlook.kind, sheet);
    }
    sheet.add(place, at, size, outlook, luck);
  }

  meshes(shine: number): THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] {
    return [...this.sheets].map(([kind, sheet]) => {
      const mesh = new THREE.Mesh(sheet.geometry(), roomGlass(kind, shine));
      mesh.name = `rooms-${kind}`;
      mesh.receiveShadow = true;
      return mesh;
    });
  }
}

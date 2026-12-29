import * as THREE from 'three';
import { patchMaterial } from './material-patch';
import { type Block, GROUND, type Lamp, SHELL, type Spot } from './window-kit';
import type { Opening } from './window-plan';

const LAMPS = 4;
const PANES = 4;
export const BLOCKS = 14;

type Hue = readonly [r: number, g: number, b: number];

export interface RoomLight {
  box: readonly [across: number, up: number, depth: number];
  hole: readonly [x0: number, y0: number, x1: number, y1: number];
  windows: readonly Opening[];
  gloom: Hue;
  lit: boolean;
  lamps: readonly Lamp[];
  blocks: readonly Block[];
  paper: number;
  pivot?: Spot;
  strength: number;
}

export interface RoomUniforms {
  roomTime: { value: number };
  roomLampHue: { value: THREE.Color[] };
}

const VERTEX = /* glsl */ `
  attribute vec3 stuff;
  uniform vec4 roomPivot;
  uniform float roomTime;
  uniform vec4 roomLampAt[${LAMPS}];
  uniform vec4 roomBlockAt[${BLOCKS}];
  uniform vec3 roomBlockHalf[${BLOCKS}];
  varying vec3 vRoomAt;
  varying vec3 vRoomFace;
  varying vec2 vRoomUv;
  varying vec2 vRoomVeil;
  flat varying vec2 vRoomStuff;
  flat varying vec3 vRoomEye;

  /**
   * How much stands on the way to a lamp. Worked out for every pixel, it would cost more than the rest of
   * the room together. Things do not shade themselves, but the floor under them is dark.
   */
  float roomVeil(vec3 from, vec4 lamp, bool shell) {
    if (lamp.w <= 0.) return 0.;
    vec3 way = lamp.xyz - from;
    float long_ = length(way);
    way += vec3(lessThan(abs(way), vec3(1e-4))) * 1e-4;
    vec3 per = 1. / way;
    float veiled = 0.;
    for (int i = 0; i < ${BLOCKS}; i++) {
      vec4 block = roomBlockAt[i];
      if (block.w <= 0.) break;
      vec3 rel = from - block.xyz;
      vec3 half_ = roomBlockHalf[i];
      if (!shell && all(lessThan(abs(rel), half_ + .03))) continue;
      vec3 mid = -rel * per;
      vec3 reach = abs(per) * half_;
      vec3 low = mid - reach;
      vec3 high = mid + reach;
      float enter = max(max(low.x, low.y), max(low.z, 0.));
      float leave = min(min(high.x, high.y), min(high.z, 1.));
      veiled += max(0., leave - enter) * long_ * block.w;
    }
    return veiled;
  }

  vec3 roomAlive(vec3 at, float life) {
    if (life > 0.) {
      float who = floor(life);
      float sway = fract(life);
      at += sway * vec3(sin(roomTime * .71 + who * 1.9), 0., sin(roomTime * .53 + who * 2.7)) * .05;
      at.y += sway * sin(roomTime * 1.5 + who) * .012;
      if (roomPivot.w > 0.) {
        float turn = sin(roomTime * .55) * roomPivot.w;
        vec2 off = at.xz - roomPivot.xz;
        at.xz = roomPivot.xz + vec2(off.x * cos(turn) + off.y * sin(turn), off.y * cos(turn) - off.x * sin(turn));
        at.y += abs(sin(roomTime * 2.2)) * .012;
      }
    } else if (life < 0.) {
      at.x += life * sin(roomTime * 9.3 + at.x * 31. + at.y * 13.) * .035;
      at.y += life * (.4 + .6 * sin(roomTime * 11. + at.x * 47.)) * .07;
    }
    return at;
  }`;

const INDOORS = /* glsl */ `
  #include <project_vertex>
  vRoomAt = transformed;
  vRoomUv = uv;
  vRoomStuff = stuff.xy;
  vRoomVeil.x = roomVeil(transformed, roomLampAt[0], stuff.x > ${SHELL - 1}.5);
  vRoomVeil.y = roomVeil(transformed, roomLampAt[1], stuff.x > ${SHELL - 1}.5);
  {
    mat3 axes = mat3(modelMatrix);
    vec3 off = cameraPosition - modelMatrix[3].xyz;
    vRoomEye = (off * axes) / vec3(dot(axes[0], axes[0]), dot(axes[1], axes[1]), dot(axes[2], axes[2]));
  }`;

/** Shadows must be looked up at the glass: farther in, the house itself shades everything. */
const AT_THE_GLASS = /* glsl */ `
  #include <worldpos_vertex>
  #if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  {
    float roomFar = 1. - transformed.z / max(vRoomEye.z, .1);
    worldPosition = vec4(worldPosition.xyz + cameraPosition * (roomFar - 1.), roomFar);
  }
  #endif`;

const ground = (name: keyof typeof GROUND) => `kind == ${GROUND[name]}`;

const PARTS = /* glsl */ `
  uniform vec3 roomBox;
  uniform vec4 roomHole;
  uniform vec4 roomPaneAt[${PANES}];
  uniform float roomPaneHalf[${PANES}];
  uniform vec4 roomLampAt[${LAMPS}];
  uniform vec3 roomLampHue[${LAMPS}];
  uniform vec3 roomGloom;
  uniform vec4 roomBlockAt[${BLOCKS}];
  uniform vec3 roomBlockHalf[${BLOCKS}];
  uniform vec3 roomBlockHue[${BLOCKS}];
  uniform float roomLit;
  uniform float roomStrength;
  uniform float roomPaper;
  uniform float roomTime;
  uniform sampler2D roomPrints;
  varying vec3 vRoomAt;
  varying vec3 vRoomFace;
  varying vec2 vRoomUv;
  varying vec2 vRoomVeil;
  flat varying vec2 vRoomStuff;
  flat varying vec3 vRoomEye;

  float roomHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float roomNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(roomHash(i), roomHash(i + vec2(1., 0.)), f.x), mix(roomHash(i + vec2(0., 1.)), roomHash(i + 1.), f.x), f.y);
  }
  float roomLine(float at, float half_, float wide) {
    float off = abs(fract(at + .5) - .5);
    return (1. - smoothstep(half_ - wide, half_ + wide, off)) * min(1., half_ / max(wide, 1e-5));
  }

  void roomGround(int kind, vec2 q, vec2 wide, inout vec3 skin, inout float gloss) {
    float fine = 1. - smoothstep(.004, .02, max(wide.x, wide.y));
    if (${ground('paint')}) {
      skin *= .97 + .06 * roomNoise(q * 7.);
    } else if (${ground('plaster')}) {
      skin *= .94 + .09 * roomNoise(q * 2.3) + .035 * (roomNoise(q * 70.) - .5) * fine;
    } else if (${ground('paper')}) {
      float still = 1. - smoothstep(.02, .07, wide.x);
      if (roomPaper > .7) {
        vec2 cell = q / vec2(.26, .34);
        cell.x += .5 * mod(floor(cell.y), 2.);
        vec2 f = (fract(cell) - .5) * vec2(.26, .34);
        float petals = length(f) / (.052 + .02 * cos(atan(f.y, f.x) * 6.));
        float bloom = 1. - smoothstep(.85, 1.1, petals);
        float heart = 1. - smoothstep(.3, .45, petals);
        vec2 stem = vec2(f.x - .05 * sin(f.y * 18.), f.y);
        float vine = 1. - smoothstep(.003, .007 + wide.x, abs(stem.x));
        skin *= 1. + still * (.3 * bloom - .34 * heart + .16 * vine * (1. - bloom));
      } else if (roomPaper > .35) {
        float broad = .5 + .5 * smoothstep(-.35, .35, cos(q.x * 34.9));
        float thin = roomLine(q.x / .18 + .25, .03, wide.x / .18) + roomLine(q.x / .18 - .25, .03, wide.x / .18);
        skin *= 1. + still * (.22 * broad - .11 + .2 * thin);
      }
      skin *= .96 + .06 * roomNoise(q * 5.);
    } else if (${ground('boards')}) {
      float row = floor(q.y / .13);
      float along = q.x / 1.9 + roomHash(vec2(row, 3.));
      float plank = floor(along);
      float gap = max(roomLine(q.y / .13, .018, wide.y / .13), roomLine(along, .0016, wide.x / 1.9));
      float ring = roomNoise(vec2(q.x * 2.1 + row * 7., q.y * 55.)) * .6 + roomNoise(vec2(q.x * 6. + plank * 5., q.y * 170.)) * .4 * fine;
      skin *= (.72 + .34 * roomHash(vec2(row, plank))) * (.72 + .5 * ring) * (1. - .75 * gap);
      gloss *= .7 + .5 * ring;
    } else if (${ground('wool')}) {
      skin *= .84 + .2 * roomNoise(q * 11.) + .24 * (roomNoise(q * 190.) - .3) * fine;
    } else if (${ground('wood')}) {
      float ring = roomNoise(vec2(q.x * 1.9, q.y * 42.)) * .62 + roomNoise(vec2(q.x * 5.5, q.y * 160.)) * .38 * fine;
      skin *= .66 + .62 * ring + .14 * (roomNoise(vec2(q.x * .8, q.y * 8.)) - .5);
      gloss *= .75 + .4 * ring;
    } else if (${ground('cloth')} || ${ground('drape')}) {
      float weave = roomNoise(q * vec2(310., 210.)) * .5 + roomNoise(q * vec2(210., 330.)) * .5;
      skin *= .9 + .16 * roomNoise(q * 8.) + .22 * (weave - .5) * fine;
    } else if (${ground('leather')}) {
      float crease = abs(roomNoise(q * 13.) - .5) * 2.;
      skin *= .8 + .3 * roomNoise(q * 5.) + .12 * smoothstep(0., .25, crease) * fine;
      gloss *= .6 + .5 * roomNoise(q * 9.);
    } else if (${ground('metal')}) {
      skin *= .9 + .2 * roomNoise(vec2(q.x * 6., q.y * 230.)) * fine;
    } else if (${ground('leaf')}) {
      skin *= 1.12 - .35 * smoothstep(.0, .004, .004 - abs(q.y)) * fine + .1 * roomNoise(q * 60.);
    } else if (${ground('tiles')}) {
      vec2 cell = q / .15;
      float joint = max(roomLine(cell.x, .02, wide.x / .15), roomLine(cell.y, .02, wide.y / .15));
      skin *= .88 + .2 * roomHash(floor(cell));
      skin = mix(skin, vec3(.5, .47, .4), joint * .75);
      gloss *= 1. - joint;
    } else if (${ground('squares')}) {
      vec2 cell = floor(q / .5);
      float joint = max(roomLine(q.x / .5, .008, wide.x / .5), roomLine(q.y / .5, .008, wide.y / .5));
      float way = mod(cell.x + cell.y, 2.);
      float pile = roomNoise(way > .5 ? q * vec2(240., 40.) : q * vec2(40., 240.));
      skin *= (.9 + .12 * way) * (.86 + .28 * pile * fine) * (1. - .35 * joint);
    } else if (${ground('rug')}) {
      vec2 at = vRoomAt.xz;
      skin *= .8 + .16 * roomNoise(at * 9.) + .3 * (roomNoise(at * 170.) - .3) * (1. - smoothstep(.004, .02, max(fwidth(at.x), fwidth(at.y))));
    } else if (${ground('ceiling')}) {
      vec2 cell = q / .6;
      float bar = max(roomLine(cell.x, .021, wide.x / .6), roomLine(cell.y, .021, wide.y / .6));
      skin *= .96 + .07 * roomHash(floor(cell)) - .16 * step(.8, roomNoise(q * 90.)) * fine;
      skin *= 1. - .3 * bar;
    }
  }

  /** The share of the way from the eye to a point of the room at which the glass lies, or 0 for what no window shows. */
  float roomGlassAt(vec3 at) {
    for (int i = 0; i < ${PANES}; i++) {
      vec4 pane = roomPaneAt[i];
      if (roomPaneHalf[i] <= 0.) break;
      float before = dot(vRoomEye.xz - pane.xy, pane.zw);
      float behind = dot(at.xz - pane.xy, pane.zw);
      if (before <= 0. || behind > .02) continue;
      float share = before / (before - min(behind, 0.));
      vec3 cut = mix(vRoomEye, at, share);
      float slack = .003 + distance(vRoomEye, cut) * .0015;
      float off = abs(dot(cut.xz - pane.xy, vec2(pane.w, -pane.z)));
      if (off < roomPaneHalf[i] + slack && cut.y > roomHole.y - slack && cut.y < roomHole.w + slack) return share;
    }
    return 0.;
  }

  float roomContact(vec3 at) {
    float open = 1.;
    for (int i = 0; i < ${BLOCKS}; i++) {
      vec4 block = roomBlockAt[i];
      if (block.w <= 0.) break;
      vec3 away = max(abs(at - block.xyz) - roomBlockHalf[i], 0.);
      open *= 1. - .0039 * min(1., block.w * .17) / (.0071 + dot(away, away));
    }
    return open;
  }

  /** Its alpha is 1 for the street behind the window. */
  vec4 roomMirrored(vec3 at, vec3 ray, vec3 paint) {
    ray += vec3(lessThan(abs(ray), vec3(1e-4))) * 1e-4;
    vec3 wall = vec3(ray.x > 0. ? roomBox.x : 0., ray.y > 0. ? roomBox.y : 0., ray.z > 0. ? 0. : -roomBox.z);
    vec3 ways = (wall - at) / ray;
    float reach = min(ways.x, min(ways.y, ways.z));
    vec3 hit = at + ray * reach;
    vec2 inset = min(hit.xy - roomHole.xy, roomHole.zw - hit.xy);
    float edge = min(inset.x, inset.y);
    float street = step(-.02, hit.z) * step(.04, edge) * step(.022, abs(hit.y - (roomHole.y + roomHole.w) * .5));
    float frame = step(-.02, hit.z) * step(-.1, edge) * (1. - street);
    vec3 there = hit.y < .02 ? vec3(.2, .13, .08) : hit.y > roomBox.y - .02 ? vec3(.62, .6, .56) : paint * (hit.y < 1. ? .62 : 1.);
    there = mix(mix(there, vec3(.7, .67, .6), frame), vec3(.05, .07, .11), street);
    there *= mix(1., mix(.55, 1., smoothstep(0., .6, min(hit.x, roomBox.x - hit.x))), 1. - max(frame, street));
    for (int i = 0; i < ${BLOCKS}; i++) {
      vec4 block = roomBlockAt[i];
      if (block.w <= 0.) break;
      vec3 half_ = roomBlockHalf[i];
      vec3 mid = (block.xyz - at) / ray;
      vec3 wide = abs(half_ / ray);
      vec3 low = mid - wide;
      vec3 high = mid + wide;
      float enter = max(low.x, max(low.y, low.z));
      if (enter < .02 || enter > reach || enter > min(high.x, min(high.y, high.z))) continue;
      reach = enter;
      street = 0.;
      hit = at + ray * enter;
      vec3 face = step(vec3(enter - 1e-4), low);
      there = roomBlockHue[i] * (.75 + .5 * face.y);
      if (half_.y > .9 && face.y < .5) {
        float along = (face.x > .5 ? hit.z : hit.x) / .05;
        float dice = roomHash(vec2(floor(along), floor(hit.y / .35)));
        vec3 spine = dice < .3 ? vec3(.3, .06, .05) : dice < .62 ? vec3(.06, .14, .2) : dice < .85 ? vec3(.36, .27, .12) : vec3(.6, .55, .45);
        there = mix(spine, roomBlockHue[i] * .5, step(.5 + .35 * dice, fract(hit.y / .35)));
      }
    }
    return vec4(there, street);
  }

  float roomCorners(vec3 at, vec3 n) {
    vec3 low = exp(-max(vec3(at.x, at.y, at.z + roomBox.z), 0.) / .32) * (.5 - .5 * n);
    vec2 high = exp(-max(roomBox.xy - at.xy, 0.) / .32) * (.5 + .5 * n.xy);
    vec3 a = 1. - .78 * low;
    vec2 b = 1. - .78 * high;
    return a.x * a.y * a.z * b.x * b.y;
  }`;

const SHADE = /* glsl */ `
  float roomThrough = roomGlassAt(vRoomAt);
  {
    vec4 ink = texture2D(roomPrints, vRoomUv);
    vec2 wide = fwidth(vRoomUv);
    if (roomThrough <= 0.) discard;
    int kind = int(vRoomStuff.x + .5);
    bool shell = kind >= ${SHELL};
    if (shell) kind -= ${SHELL};
    float gloss = vRoomStuff.y;
    vec3 at = vRoomAt;
    vec3 n = normalize(vRoomFace);
    vec3 v = normalize(vRoomEye - at);
    vec3 skin = vColor.rgb;
    if (${ground('print')} || ${ground('screen')} || ${ground('rug')}) skin *= ink.rgb;
    roomGround(kind, vRoomUv, wide, skin, gloss);

    float ao = roomCorners(at, n);
    if (shell) ao *= roomContact(at);
    vec3 lit = roomGloom * (.78 + .22 * n.y) * ao;
    vec3 glint = vec3(0.);
    vec3 bounce = reflect(-v, n);
    float sharp = mix(4., 110., gloss * gloss);
    float soft = ${ground('skin')} ? .42 : ${ground('leaf')} || ${ground('cloth')} ? .34 : .22;
    for (int i = 0; i < ${LAMPS}; i++) {
      vec4 lamp = roomLampAt[i];
      if (lamp.w <= 0.) continue;
      vec3 way = lamp.xyz - at;
      float far = length(way);
      way /= max(far, 1e-3);
      vec3 got = roomLampHue[i] / (1. + far * far * lamp.w);
      if (i < 2) got *= exp(-vRoomVeil[i]);
      float faced = dot(n, way);
      lit += got * (${ground('drape')} ? .3 + .55 * abs(faced) : clamp(faced * (1. - soft) + soft, 0., 1.)) * mix(ao, 1., .5);
      glint += got * pow(max(dot(bounce, way), 0.), sharp) * gloss * (1. + 3. * gloss);
    }

    vec2 across = mix(clamp(at.xy, roomHole.xy, roomHole.zw), (roomHole.xy + roomHole.zw) * .5, .3);
    vec3 toPane = vec3(across, .04) - at;
    float away2 = dot(toPane, toPane);
    toPane /= sqrt(max(away2, 1e-4));
    float area = (roomHole.z - roomHole.x) * (roomHole.w - roomHole.y);
    float seen = area * max(toPane.z, .06) / (3.14 * away2 + area);
    float day = seen * clamp(dot(n, toPane) * .72 + .28, 0., 1.);
    day = min(day * .95, .62) * mix(ao, 1., .4) + .032 * ao;

    float rim = pow(1. - clamp(dot(n, v), 0., 1.), 5.) * gloss;
    if (${ground('mirror')}) {
      vec4 there = roomMirrored(at, bounce, skin);
      vec3 aim = normalize(roomLampAt[0].xyz - at);
      skin = there.rgb;
      lit = roomGloom * 1.3 + roomLampHue[0] * .34;
      glint = roomLampHue[0] * (3. * smoothstep(.993, .998, dot(bounce, aim)) + .12 * pow(max(dot(bounce, aim), 0.), 40.));
      day = mix(.06, .9, there.a);
      rim = 0.;
    }
    if (${ground('street')}) {
      vec4 there = roomMirrored(at, bounce, vec3(.5));
      skin = mix(vec3(.13, .12, .115), vec3(.46, .54, .66), smoothstep(.4, 2.8, at.y));
      lit = there.rgb / max(skin, .05) * (roomGloom * 1.3 + roomLampHue[0] * .34) * .14 * (1. - there.a);
      glint *= .3;
      day = .85;
    }
    vec3 tint = vec3(.5);
    if (${ground('metal')}) {
      tint = skin * 1.7;
      float above = smoothstep(-.5, .9, bounce.y);
      lit = lit * .55 + roomGloom * mix(.25, 3.4, above * above) * gloss * ao;
      day *= mix(.5, 1.7, smoothstep(-.2, .8, bounce.z));
    }
    if (${ground('glow')}) {
      totalEmissiveRadiance = skin * gloss * (.7 + .42 * clamp(dot(n, v), 0., 1.)) + glint * .25;
      skin *= .2;
    } else if (${ground('screen')}) {
      totalEmissiveRadiance = skin * gloss * (.93 + .07 * sin(roomTime * 7.3)) + glint * .3;
      skin *= .1;
    } else {
      totalEmissiveRadiance = skin * lit + (glint + rim * lit * .8) * tint;
    }
    totalEmissiveRadiance *= roomStrength;
    diffuseColor.rgb = skin * day * (1. - roomLit * .5) + rim * day * .1;
  }`;

const patchOf =
  (uniforms: Record<string, { value: unknown }>) => (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${VERTEX}`)
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\n  vRoomFace = objectNormal;\n  objectNormal = vec3(0., 0., 1.);'
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed = roomAlive(transformed, stuff.z);')
      .replace('#include <project_vertex>', INDOORS)
      .replace('#include <worldpos_vertex>', AT_THE_GLASS);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>${PARTS}`)
      .replace('#include <color_fragment>', SHADE)
      .replace(
        '#include <lights_fragment_begin>',
        THREE.ShaderChunk.lights_fragment_begin.replace(
          'vec3 geometryPosition = - vViewPosition;',
          'vec3 geometryPosition = - vViewPosition * roomThrough;'
        )
      )
      .replace(
        '#include <aomap_fragment>',
        'reflectedLight.directSpecular = vec3(0.);\n  reflectedLight.indirectSpecular = vec3(0.);'
      );
  };

const point = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w);

export function windowMaterial(light: RoomLight, prints: THREE.Texture) {
  const { box, hole, windows, gloom, lit, lamps, blocks, paper, pivot, strength } = light;
  const each = <T>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i));
  const uniforms = {
    roomBox: { value: new THREE.Vector3(...box) },
    roomHole: { value: point(...hole) },
    roomPaneAt: {
      value: each(PANES, (i) => {
        const { x = 0, back = 0, yaw = 0 } = windows[i] ?? {};
        return point(box[0] / 2 + x, -back, Math.sin(yaw), Math.cos(yaw));
      }),
    },
    roomPaneHalf: { value: each(PANES, (i) => (windows[i]?.w ?? 0) / 2) },
    roomGloom: { value: new THREE.Color(...gloom) },
    roomLampAt: { value: each(LAMPS, (i) => point(...(lamps[i]?.at ?? [0, 0, 0]), lamps[i]?.fall ?? 0)) },
    roomLampHue: { value: each(LAMPS, (i) => new THREE.Color(...(lamps[i]?.hue ?? [0, 0, 0]))) },
    roomBlockAt: { value: each(BLOCKS, (i) => point(...(blocks[i]?.at ?? [0, 0, 0]), blocks[i]?.dense ?? 0)) },
    roomBlockHalf: { value: each(BLOCKS, (i) => new THREE.Vector3(...(blocks[i]?.half ?? [0, 0, 0]))) },
    roomBlockHue: { value: each(BLOCKS, (i) => new THREE.Color(...(blocks[i]?.hue ?? [0, 0, 0]))) },
    roomLit: { value: lit ? 1 : 0 },
    roomStrength: { value: strength },
    roomPaper: { value: paper },
    roomPivot: { value: pivot ? point(...pivot, 0.5) : point() },
    roomTime: { value: 0 },
    roomPrints: { value: prints },
  };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false });
  material.userData.surface = 'none';
  return { material: patchMaterial(material, 'window-room', patchOf(uniforms)), uniforms: uniforms as RoomUniforms };
}

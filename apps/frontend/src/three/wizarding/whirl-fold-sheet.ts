import * as THREE from 'three';
import { makeRng } from '../rng';
import { CELLS, COVER, landCell, ROSE } from './whirl-fold-map';
import { KIT, prop, type Skin, type Uniforms } from './whirl-shell';

type Edge = readonly [x: number, y: number];
const LEFT: Edge = [-1, 0];
const RIGHT: Edge = [1, 0];
const UP: Edge = [0, 1];
const DOWN: Edge = [0, -1];
const EDGES = [LEFT, RIGHT, DOWN, UP] as const;

const SIDE = 5;
const MIDDLE = 2;
export const AWAY = 66;
export const PANEL = (AWAY * 2) / SIDE;
const THICK = 0.1;
const SHEETS = 6 * SIDE * SIDE;

interface Panel {
  parent: Panel | null;
  edge: Edge;
  rest: number;
  depth: number;
  order: number;
  rank: number;
  whim: number;
  across: number;
  down: number;
  flaps: Panel[];
  layers: number;
  lift: number;
  closed: number;
  bend: number;
  frame: THREE.Matrix4;
}

function hang(parent: Panel | null, edge: Edge, rest: number, whim: number): Panel {
  const panel: Panel = {
    parent,
    edge,
    rest,
    depth: parent ? parent.depth + 1 : 0,
    order: parent ? parent.flaps.length : 0,
    rank: parent ? parent.rank + parent.flaps.length : 0,
    whim,
    across: parent ? parent.across + edge[0] : 0,
    down: parent ? parent.down - edge[1] : 0,
    flaps: [],
    layers: 0,
    lift: 0,
    closed: 0,
    bend: 0,
    frame: new THREE.Matrix4(),
  };
  parent?.flaps.push(panel);
  return panel;
}

function cut(): Panel[] {
  const rng = makeRng(0xf01d);
  const all: Panel[] = [];
  const add = (parent: Panel | null, edge: Edge, rest: number) => {
    const panel = hang(parent, edge, rest, rng());
    all.push(panel);
    return panel;
  };
  const chain = (from: Panel, edge: Edge, faces: readonly number[]) => {
    let last = from;
    const links: Panel[] = [];
    faces.forEach((many, face) => {
      for (let i = 0; i < many; i++) {
        last = add(last, edge, face > 0 && i === 0 ? Math.PI / 2 : 0);
        links.push(last);
      }
    });
    return links;
  };
  const middle = add(null, UP, 0);
  const above = chain(middle, UP, [MIDDLE]);
  const below = chain(middle, DOWN, [MIDDLE]);
  const rows = [...above, ...below, middle].map((panel) => {
    const right = chain(panel, RIGHT, [MIDDLE, SIDE, 2]);
    const left = chain(panel, LEFT, [MIDDLE, SIDE, 3]);
    return [panel, ...right.slice(0, MIDDLE), ...left.slice(0, MIDDLE)];
  });
  for (const panel of rows[MIDDLE - 1]) chain(panel, UP, [0, SIDE]);
  for (const panel of rows[MIDDLE * 2 - 1]) chain(panel, DOWN, [0, SIDE]);

  for (const panel of [...all].reverse()) {
    let below = 0;
    for (const flap of panel.flaps) {
      below += flap.layers + 1;
      flap.lift = Math.max((below / SHEETS) * THICK, 0.0016 * (flap.order + 1)) * PANEL;
    }
    panel.layers = below;
  }
  return all;
}

const DEEPEST = 12;
const LAST = 3;
const CLOSING = { near: [0, 0.98, 0.74, 0.61, 0.49], far: 0.06, step: 0.05, flap: 0.08, takes: 0.31 };
const OPENING = { near: [0, 0, 0.27, 0.35, 0.43], far: 0.48, step: 0.05, flap: 0.07, takes: 0.12 };
export const FOLDS = CLOSING.near[1] + LAST * CLOSING.flap + CLOSING.takes;
export const UNFOLDS = OPENING.far + (DEEPEST - 5) * OPENING.step + OPENING.takes + 0.03;

const share = (t: number, from: number, takes: number) => THREE.MathUtils.clamp((t - from) / takes, 0, 1);

/** Counted alike to both sides, the second ones left and right would show the same land. */
const pieceOf = ({ across, down }: Panel) => landCell(across > 0 ? 1 - across : -across, down);

export const isLid = ({ depth, order }: Panel): boolean => depth === 1 && order === LAST;

export function closing({ depth, order, whim }: Panel, t: number): number {
  const { near, far, step, flap, takes } = CLOSING;
  const from = near[depth] ?? far + (DEEPEST - depth) * step;
  const p = share(t, from + (depth === 1 ? order * flap : 0.04 * whim + 0.07 * order), takes);
  return p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2;
}

export function opening({ depth, order, whim }: Panel, t: number): number {
  const { near, far, step, flap, takes } = OPENING;
  const from = near[depth] ?? far + (depth - 5) * step;
  const p = share(t, from + (depth === 1 ? (LAST - order) * flap : 0.03 * whim), takes);
  return 1 - (1 - p) ** 2.6;
}

const VERTEX = /* glsl */ `
  uniform float time;
  uniform mat3 aim;
  uniform vec2 creased;
  attribute vec3 homeMid;
  attribute vec3 homeX;
  attribute vec3 homeY;
  attribute vec4 poseX;
  attribute vec4 poseY;
  attribute vec4 poseZ;
  attribute vec4 hang;
  attribute vec4 state;
  attribute vec4 over;
  varying vec2 vAt;
  varying vec3 vRest;
  varying vec3 vHome;
  varying vec2 vLit;
  varying vec4 vOver;
  varying vec3 vKind;
  varying vec2 vTilt;
  varying float vRocks;

  float lamp(vec3 p, vec3 n) {
    vec3 to = vec3(-34.0, 62.0, 26.0) - p;
    return 0.3 + 0.7 * abs(dot(n, to)) / length(to);
  }

  void main() {
    float reach = dot(position.xy, hang.xy) + 0.5;
    vec4 p = vec4(position.xy * ${(PANEL * 1.0008).toFixed(3)}, -state.x * reach * reach * ${PANEL.toFixed(3)}, 1.0);
    vec3 n = normalize(vec3(2.0 * state.x * reach * hang.xy, 1.0));
    vec3 there = vec3(dot(poseX, p), dot(poseY, p), dot(poseZ, p));
    vec3 facing = normalize(vec3(dot(poseX.xyz, n), dot(poseY.xyz, n), dot(poseZ.xyz, n)));
    vTilt = mod(state.zw, 2.0) * 2.0 - 1.0;
    vRest = homeMid + homeX * position.x + homeY * position.y;
    float ahead = acos(clamp(-normalize(vRest).z, -1.0, 1.0));
    float bent = (1.0 - smoothstep(creased.x - 0.4, creased.x, ahead)) * smoothstep(creased.y - 0.5, creased.y, ahead);
    vRocks = sin(time * 7.0 + homeMid.x * 0.083 + homeMid.y * 0.131 + homeMid.z * 0.057);
    vHome = aim * (vRest + (homeX * vTilt.x + homeY * vTilt.y) * 0.013 * (1.0 + 1.1 * vRocks) * bent);
    vAt = position.xy + 0.5;
    vLit = vec2(lamp(there, facing), lamp(vRest, normalize(cross(homeX, homeY))));
    vOver = over;
    vKind = vec3(hang.zw, state.y);
    gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * (aim * there), 1.0);
    gl_Position.z -= max(state.y, 0.0) * 0.00024 * gl_Position.w;
  }`;

const FRAGMENT = /* glsl */ `${KIT}
  uniform sampler2D map;
  uniform float coming;
  uniform float paper;
  uniform vec2 creased;
  uniform float glint;
  uniform float needle;
  uniform vec2 face;
  varying vec2 vAt;
  varying vec3 vRest;
  varying vec3 vHome;
  varying vec2 vLit;
  varying vec4 vOver;
  varying vec3 vKind;
  varying vec2 vTilt;
  varying float vRocks;

  float inked(float d, float width) {
    float soft = max(fwidth(d), 1e-5);
    return 1.0 - smoothstep(width - soft, width + soft, d);
  }

  float shade() {
    vec4 from = vec4(vAt.x, 1.0 - vAt.x, vAt.y, 1.0 - vAt.y);
    vec4 reach = vOver * 1.5 - 0.35;
    vec4 dark = (1.0 - smoothstep(reach - 0.3, reach + 0.25, from)) * smoothstep(0.02, 0.5, vOver);
    return 1.0 - 0.72 * max(max(dark.x, dark.y), max(dark.z, dark.w));
  }

  float fibres(vec2 at) {
    return 0.6 * noise(at * 210.0) + 0.4 * noise(vec2(at.x * 46.0, at.y * 330.0)) - 0.5;
  }

  vec3 street(vec3 dir) {
    vec2 turn = coming > 0.5 ? turnAfter : turnBefore;
    vec3 way = vec3(dir.x * turn.x + dir.z * turn.y, dir.y, dir.z * turn.x - dir.x * turn.y);
    vec3 seen = coming > 0.5 ? textureCube(after, way).rgb : textureCube(before, way).rgb;
    return min(seen, vec3(12.0));
  }

  vec3 needled(vec3 under, vec2 at) {
    float c = cos(needle);
    float s = sin(needle);
    vec2 q = vec2(at.x * c + at.y * s, at.y * c - at.x * s);
    vec2 below = q - vec2(c * 0.012 - s * 0.017, -s * 0.012 - c * 0.017);
    float shadow = abs(below.x) / 0.05 + abs(below.y) / 0.3 - 1.0;
    float blade = abs(q.x) / 0.042 + abs(q.y) / 0.3 - 1.0;
    vec3 colour = mix(under, under * 0.42, 1.0 - smoothstep(-0.12, 0.3, shadow));
    vec3 steel = q.y > 0.0 ? vec3(0.52, 0.055, 0.03) : vec3(0.03, 0.1, 0.13);
    steel *= q.x < 0.0 ? 1.35 : 0.7;
    colour = mix(colour, steel, inked(blade, 0.0));
    float pin = length(at);
    colour = mix(colour, vec3(0.16, 0.09, 0.02), inked(pin, 0.034));
    return mix(colour, vec3(0.86, 0.58, 0.2) * (1.0 + 3.0 * (at.y - at.x)), inked(pin, 0.026));
  }

  vec3 worn(vec3 colour, vec2 tilt, vec3 bare, float mark) {
    vec2 ridge = mix(1.0 - vAt, vAt, step(0.0, tilt));
    vec2 valley = 1.0 - ridge;
    float slope = dot(tilt, vec2(0.6, 0.4)) + 0.6 * dot(tilt, vAt - 0.5);
    float hollow = exp(-valley.x * 34.0) + exp(-valley.y * 34.0);
    float line = max(inked(valley.x, 0.0032), inked(valley.y, 0.0032));
    colour *= 1.0 + mark * (0.27 * slope * (1.0 + 0.9 * vRocks) - 0.22 * hollow - 0.4 * line);
    vec2 spots = vec2(noise(vec2(vAt.y * 15.0, 4.0) + vKind.xy * 3.7), noise(vec2(vAt.x * 15.0, 9.0) + vKind.xy * 5.1));
    vec2 rubbed = smoothstep(vec2(0.3), vec2(0.8), spots) * (1.0 - smoothstep(vec2(0.0), 0.004 + 0.016 * spots, ridge));
    vec2 crest = (1.0 - smoothstep(vec2(0.0), vec2(0.006), ridge)) * 0.4;
    vec2 both = max(rubbed * (0.55 + 0.45 * noise(vAt * 70.0)), crest);
    float corner = (1.0 - smoothstep(0.008, 0.04, length(min(vAt, 1.0 - vAt)))) * smoothstep(0.25, 0.75, noise(vAt * 24.0 + vKind.xy * 9.0));
    return mix(colour, bare, mark * 0.72 * max(max(both.x, both.y), 0.8 * corner));
  }

  void main() {
    float ahead = acos(clamp(-normalize(vRest).z, -1.0, 1.0));
    float there = (1.0 - smoothstep(creased.x - 0.25, creased.x, ahead)) * smoothstep(creased.y - 0.5, creased.y, ahead);
    vec2 cell = vKind.xy;
    if (vKind.z < 0.0) {
      float sheet = vAt.y * 13.0;
      float fine = clamp(fwidth(sheet) * 1.4, 0.0, 1.0);
      float gap = mix(smoothstep(0.25, 0.5, abs(fract(sheet + 0.6 * noise(vec2(vAt.x * 9.0, floor(sheet)))) - 0.5)), 0.4, fine);
      vec3 edges = vec3(0.6, 0.57, 0.47) * vLit.x * mix(1.0, 0.16, gap) * (0.75 + 0.5 * noise(vec2(vAt.x * 60.0, floor(sheet))));
      gl_FragColor = vec4(edges, 1.0);
      return;
    }
    vec3 colour;
    if (gl_FrontFacing) {
      vec3 print = street(normalize(vHome));
      vec3 ink = vec3(0.88, 0.86, 0.78) * (1.0 - exp(-print * 1.55)) + vec3(0.017, 0.014, 0.0095);
      ink *= 1.0 + 0.2 * fibres(vAt + cell);
      colour = mix(print, ink, paper);
      colour *= mix(1.0, vLit.x / vLit.y, paper);
      colour = worn(colour, vTilt, vec3(0.4, 0.39, 0.35) * vLit.x, there) * shade();
      vec2 near = min(vAt, 1.0 - vAt);
      float edge = min(near.x, near.y);
      float behind = (ahead - glint) * 3.0;
      float spark = exp(-behind * behind) * (0.25 + 1.1 * noise(vAt * 13.0 + cell * 5.0));
      colour += spark * (exp(-edge * 130.0) * vec3(1.05, 0.66, 0.27) + exp(-edge * 16.0) * vec3(0.1, 0.052, 0.016));
    } else {
      vec2 at = vec2(1.0 - vAt.x, vAt.y);
      vec2 which = cell.x < 0.0 ? face : cell;
      vec2 where = (which + vec2(at.x, 1.0 - at.y)) / vec2(${CELLS[0].toFixed(1)}, ${CELLS[1].toFixed(1)});
      colour = texture2D(map, vec2(where.x, 1.0 - where.y)).rgb;
      if (cell.x < 0.0 && coming < 0.5) colour = needled(colour, at - 0.5);
      colour *= 1.0 + 0.1 * fibres(at + which);
      colour *= vec3(0.98, 0.97, 0.92) * vLit.x + vec3(0.0, 0.012, 0.03);
      colour = worn(colour, -vTilt, vec3(0.8, 0.79, 0.74) * vLit.x, 0.75) * shade();
    }
    gl_FragColor = vec4(colour, 1.0);
  }`;

const CORNERS = { position: 3 };
const COPIES = { homeMid: 3, homeX: 3, homeY: 3, poseX: 4, poseY: 4, poseZ: 4, hang: 4, state: 4, over: 4 };

export const sheetSkin = (uniforms: Uniforms, map: THREE.Texture): Skin => ({
  material: new THREE.ShaderMaterial({
    uniforms: { ...uniforms, map: { value: map } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.DoubleSide,
    transparent: true,
    blending: THREE.NoBlending,
  }),
  corners: CORNERS,
  copies: COPIES,
});

interface Sheet {
  mesh: THREE.Mesh;
  fold: (closed: (panel: Panel) => number, middle: THREE.Matrix4) => void;
}

const OUT = new THREE.Vector3(0, 0, 1);

export function createSheet(skin: Skin, fine: boolean): Sheet {
  const panels = cut();
  const count = panels.length + EDGES.length;
  const steps = fine ? 6 : 3;
  const plane = new THREE.PlaneGeometry(1, 1, steps, steps);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', plane.getAttribute('position'));
  geometry.setIndex(plane.getIndex());
  geometry.instanceCount = count;
  const columns = Object.fromEntries(
    Object.entries(COPIES).map(([name, size]) => {
      const column = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size);
      if (/^(pose|state|over)/.test(name)) column.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, column);
      return [name, column];
    })
  ) as Record<keyof typeof COPIES, THREE.InstancedBufferAttribute>;
  const { homeMid, homeX, homeY, poseX, poseY, poseZ, hang: hung, state, over } = columns;

  const turn = new THREE.Matrix4();
  const axis = new THREE.Vector3();
  const arm = new THREE.Vector3();
  function swing(panel: Panel) {
    const { parent, edge, rest, closed, lift } = panel;
    if (!parent) return;
    const onwards = parent.edge === edge && parent.parent !== null;
    const sag = -parent.bend * PANEL * (onwards ? 1 : 0.25);
    const angle = rest + (Math.PI - rest) * closed - (onwards ? Math.atan(2 * parent.bend) : 0);
    axis.set(edge[0], edge[1], 0).cross(OUT);
    turn.makeRotationAxis(axis, angle);
    arm.set(edge[0], edge[1], 0).multiplyScalar(PANEL / 2);
    const { x, y } = arm;
    arm.applyMatrix4(turn);
    turn.setPosition(arm.x + x, arm.y + y, arm.z + sag + (lift * (1 - Math.cos(Math.PI * closed))) / 2);
    panel.frame.multiplyMatrices(parent.frame, turn);
    panel.bend = 0.24 * Math.sin(Math.PI * closed) * (1 - 0.8 * closed);
  }

  panels.forEach((panel, i) => {
    if (panel.parent) swing(panel);
    else panel.frame.makeTranslation(0, 0, -AWAY);
    const { elements } = panel.frame;
    homeMid.setXYZ(i, elements[12], elements[13], elements[14]);
    homeX.setXYZ(i, elements[0] * PANEL, elements[1] * PANEL, elements[2] * PANEL);
    homeY.setXYZ(i, elements[4] * PANEL, elements[5] * PANEL, elements[6] * PANEL);
    const [across, down] = isLid(panel) ? [-1, -1] : pieceOf(panel);
    hung.setXYZW(i, panel.parent ? panel.edge[0] : 0, panel.parent ? panel.edge[1] : 0, across, down);
    state.setXYZW(i, 0, panel.rank, ...landCell(-panel.across, panel.down));
  });
  EDGES.forEach((_, i) => {
    state.setXY(panels.length + i, 0, -1);
  });

  function put(i: number, { elements }: THREE.Matrix4) {
    poseX.setXYZW(i, elements[0], elements[4], elements[8], elements[12]);
    poseY.setXYZW(i, elements[1], elements[5], elements[9], elements[13]);
    poseZ.setXYZW(i, elements[2], elements[6], elements[10], elements[14]);
  }
  const nowhere = new THREE.Matrix4().makeScale(0, 0, 0);
  const side = new THREE.Matrix4();
  const shades = new Float32Array(EDGES.length);

  function seenFromBehind(onto: Edge, edge: Edge): number {
    const [x, y] = onto[0] === 0 ? [edge[0], -edge[1]] : [-edge[0], edge[1]];
    return EDGES.findIndex((each) => each[0] === x && each[1] === y);
  }

  function shadow(i: number, panel: Panel) {
    shades.fill(0);
    const { parent } = panel;
    if (parent && panel.closed > 0.5) {
      for (const later of parent.flaps.slice(panel.order + 1))
        shades[seenFromBehind(panel.edge, later.edge)] = later.closed;
    } else for (const flap of panel.flaps) shades[EDGES.indexOf(flap.edge)] = flap.closed;
    over.setXYZW(i, shades[0], shades[1], shades[2], shades[3]);
  }

  const buried = ({ parent, order, closed }: Panel): boolean =>
    parent !== null &&
    closed === 1 &&
    (parent.closed === 1 || parent.flaps.slice(order + 1).some((flap) => flap.closed === 1));

  const mesh = prop(geometry, skin);
  return {
    mesh,
    fold(closed, middle) {
      for (const panel of panels) {
        panel.closed = panel.parent ? closed(panel) : 0;
        if (panel.parent) swing(panel);
        else panel.frame.copy(middle);
      }
      panels.forEach((panel, i) => {
        put(i, buried(panel) ? nowhere : panel.frame);
        state.setX(i, panel.bend);
        shadow(i, panel);
      });
      const shut = panels[0].flaps.every((flap) => flap.closed > 0.6);
      EDGES.forEach(([x, y], i) => {
        const across = new THREE.Vector3(-y, x, 0);
        side
          .makeBasis(across, new THREE.Vector3(0, 0, THICK), new THREE.Vector3(x, y, 0))
          .setPosition((x * PANEL) / 2, (y * PANEL) / 2, (THICK * PANEL) / 2)
          .premultiply(middle);
        put(panels.length + i, shut ? side : nowhere);
      });
      for (const column of [poseX, poseY, poseZ, state, over]) column.needsUpdate = true;
    },
  };
}

export const FACES = { before: ROSE, after: COVER } as const;

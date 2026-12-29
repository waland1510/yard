import * as THREE from 'three';
import { stillPicture, type Whirl } from './whirl';
import { CELLS, COVER, foldedMap } from './whirl-fold-map';
import { createScraps, scrapSkin } from './whirl-fold-scraps';
import { AWAY, closing, createSheet, FACES, FOLDS, isLid, opening, sheetSkin, UNFOLDS } from './whirl-fold-sheet';

/** `journey-score` repeats both: `CRACKLE` from the start and `SPRING` from the arrival. */
const CRACKLE = 0.55;
const SPRING = 0.08;
const TURN = 0.36;
const CUE = TURN + 0.34;
const PRINTED = 0.42;
const SMOOTH = 0.34;
const FADE = 0.16;
const LEAVE = 1.05;
const PEEK = { after: 0.25, every: 1.5, takes: 0.9, opens: 0.2 };

const pair = (numbers: readonly number[]) => `vec2(${numbers.map((each) => each.toFixed(1)).join(', ')})`;

const SPACE = /* glsl */ `
  uniform mat3 aim;
  uniform float opened;
  uniform float coming;
  uniform sampler2D print;

  float hair(float at, float width) {
    float soft = max(fwidth(at), 1e-4);
    return 1.0 - smoothstep(width * 0.5, width * 0.5 + 1.0, abs(fract(at + 0.5) - 0.5) / soft);
  }

  vec3 laidOn(vec3 table, vec3 p) {
    vec2 at = p.xy / max(-p.z, 0.05) / 0.42;
    at = vec2(at.x * 0.996 + at.y * 0.09, at.y * 0.996 - at.x * 0.09);
    vec2 where = (${pair(COVER)} + vec2(at.x + 0.5, 0.5 - at.y)) / ${pair(CELLS)};
    vec3 cover = texture2D(print, vec2(where.x, 1.0 - where.y)).rgb * vec3(0.9, 0.9, 0.86);
    vec2 off = abs(at) - 0.5;
    vec2 under = abs(at + vec2(-0.03, 0.045)) - 0.5;
    float edge = max(off.x, off.y);
    float soft = max(fwidth(edge), 1e-4);
    float shadow = 0.7 * smoothstep(0.1, -0.05, max(under.x, under.y));
    return mix(table, mix(table * (1.0 - shadow), cover, smoothstep(soft, -soft, edge)), step(p.z, -0.05));
  }

  vec4 whirl(vec3 dir) {
    if (opened < 0.5) {
      return vec4(coming > 0.5 ? seen(after, turnAfter, dir, 0.0) : seen(before, turnBefore, dir, 0.0), level);
    }
    vec3 p = dir * aim;
    float up = asin(clamp(dir.y, -1.0, 1.0));
    vec3 colour = mix(vec3(0.0032, 0.0078, 0.024), vec3(0.0085, 0.0205, 0.056), smoothstep(-1.2, 1.3, up));
    colour += vec3(0.019, 0.046, 0.088) * exp(-6.5 * (1.0 + p.z)) + vec3(0.004, 0.011, 0.024) * exp(-1.6 * (1.0 + p.z));
    float grain = noise(dir.xy * 9.0 + dir.z * 5.0) + 0.5 * noise(dir.zy * 21.0 - dir.x * 11.0);
    colour *= 0.68 + 0.24 * grain;
    vec2 net = vec2(atan(dir.x, dir.z), up) / TAU * 24.0;
    float open = smoothstep(1.32, 1.1, abs(up));
    float lines = max(hair(net.x, 0.6) * open, hair(net.y, 0.6));
    float ticks = max(hair(net.x * 10.0, 0.4) * smoothstep(0.05, 0.03, abs(fract(net.y + 0.5) - 0.5)) * open,
      hair(net.y * 10.0, 0.4) * smoothstep(0.05, 0.03, abs(fract(net.x + 0.5) - 0.5)));
    colour += (0.6 + 0.7 * exp(-3.0 * (1.0 + p.z))) * (vec3(0.0095, 0.026, 0.05) * lines + vec3(0.0075, 0.02, 0.04) * ticks);
    return vec4(calm > 0.5 ? laidOn(colour, p) : colour, level);
  }`;

const { smoothstep, clamp } = THREE.MathUtils;
const STEEPEST = 1.2;

export const FOLDED_MAP: Whirl = {
  glsl: SPACE,
  uniforms: () => ({
    aim: { value: new THREE.Matrix3() },
    opened: { value: 1 },
    coming: { value: 0 },
    print: { value: null },
    paper: { value: 0 },
    creased: { value: new THREE.Vector2(0, 0) },
    glint: { value: -9 },
    needle: { value: 0.5 },
    face: { value: new THREE.Vector2(...FACES.before) },
  }),
  skins(uniforms, fine) {
    const map = foldedMap(fine);
    return { sheet: sheetSkin(uniforms, map), scraps: scrapSkin(uniforms, map) };
  },
  seconds: { leave: LEAVE, pass: 1.3, arrive: CUE + SPRING + UNFOLDS + SMOOTH + FADE },
  bends: 0.3,
  cue: CUE,
  facing: new THREE.Vector3(0, 0, -1),
  notInPicture: (part) =>
    part instanceof THREE.Points || (part instanceof THREE.Mesh && part.geometry instanceof THREE.TorusGeometry),
  play({ common, setSolid, look, set, skins, fine }, uniforms) {
    const { aim, opened, coming, paper, creased, glint, needle, face } = uniforms;
    let [yaw, pitch] = [0, 0];
    function point(dt: number) {
      const { x, y, z } = look();
      const swift = 1 - Math.exp(-dt * 3.4);
      const wanted = Math.atan2(-x, -z);
      yaw += THREE.MathUtils.euclideanModulo(wanted - yaw + Math.PI, Math.PI * 2) * swift - Math.PI * swift;
      pitch += (clamp(Math.asin(clamp(y, -1, 1)), -STEEPEST, STEEPEST) - pitch) * swift;
      const turned = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
      (aim.value as THREE.Matrix3).setFromMatrix4(turned);
    }
    point(Number.POSITIVE_INFINITY);
    if (common.calm.value === 1) {
      uniforms.print.value = foldedMap(fine);
      return stillPicture(() => point(Number.POSITIVE_INFINITY));
    }

    const sheet = createSheet(skins.sheet, fine);
    const scraps = createScraps(skins.scraps, fine);
    set.add(sheet.mesh, scraps);
    sheet.mesh.visible = false;
    scraps.visible = false;

    const middle = new THREE.Matrix4();
    const euler = new THREE.Euler();
    function hover(t: number, gathered: number, over = 0): boolean {
      const g = smoothstep(gathered, 0, 1);
      const lean = -over * Math.PI - g * (0.4 + 0.12 * Math.sin(t * 1.9));
      const reversed = lean < -Math.PI / 2;
      euler.set(
        reversed ? lean + Math.PI : lean,
        g * Math.abs(Math.cos(lean)) * (0.52 + 0.2 * Math.sin(t * 1.35 + 0.6)),
        g * 0.06 * Math.sin(t * 1.1)
      );
      const large = 1 + 0.45 * g;
      middle
        .makeRotationFromEuler(euler)
        .scale(new THREE.Vector3(large, large, large))
        .setPosition(0, AWAY * 0.022 * g * Math.sin(t * 1.6), -AWAY);
      return reversed;
    }

    let ajar = 0;
    function peek(waited: number) {
      const share = clamp((waited % PEEK.every) / PEEK.takes, 0, 1);
      ajar = waited > 0 ? PEEK.opens * Math.sin(Math.PI * share) ** 2 : 0;
    }

    function fold(t: number) {
      const since = t - CRACKLE;
      paper.value = 0.3 * smoothstep(t, PRINTED, CRACKLE) + 0.7 * smoothstep(since, 0, 0.16);
      creased.value.set(Math.max(0, since) * 13, 0);
      glint.value = since < 0 ? -9 : since * 9;
      hover(t, (since - FOLDS + 0.34) / 0.75);
      peek(since - FOLDS - PEEK.after);
      sheet.fold((panel) => closing(panel, since) - (isLid(panel) ? ajar : 0), middle);
    }

    let gone = 0;
    let turning = 0;
    return {
      leave(t, dt) {
        if (t < PRINTED) point(Number.POSITIVE_INFINITY);
        common.level.value = smoothstep(t, 0.3, PRINTED);
        const whole = common.level.value === 1;
        setSolid(whole);
        opened.value = whole ? 1 : 0;
        sheet.mesh.visible = whole;
        scraps.visible = whole;
        gone = t;
        if (whole) fold(t);
        needle.value += dt * 0.4;
      },
      pass(_t, dt) {
        gone += dt;
        fold(gone);
        if (gone > CRACKLE + FOLDS) point(dt);
        turning += (Math.sin(gone * 2.3) + 1.7 * Math.sin(gone * 0.97 + 2) - turning) * (1 - Math.exp(-dt * 2.4));
        needle.value = 0.5 + turning * 1.1;
      },
      arrive(t, dt) {
        const over = smoothstep(t, 0, TURN);
        if (t < TURN) point(dt);
        const since = t - CUE - SPRING;
        if (hover(gone + t, 1 - since / 0.62, over)) {
          coming.value = 1;
          face.value.set(...FACES.after);
        }
        const flat = since - UNFOLDS;
        const smoothed = clamp(flat / SMOOTH, 0, 1);
        paper.value = 1 - smoothstep(smoothed, 0.25, 1);
        creased.value.set(20, smoothed * 3.8);
        glint.value = flat < 0 ? -9 : smoothed * 4;
        ajar *= Math.exp(-dt * 16);
        sheet.fold((panel) => 1 - opening(panel, since) - (isLid(panel) && since < 0 ? ajar : 0), middle);
        if (smoothed < 1) return;
        sheet.mesh.visible = false;
        scraps.visible = false;
        opened.value = 0;
        common.level.value = 1 - smoothstep(flat, SMOOTH, SMOOTH + FADE);
        setSolid(common.level.value === 1);
      },
    };
  },
};

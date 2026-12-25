import * as THREE from 'three';
import { makeRng, pickFloat, pickFrom } from '../rng';
import { CROWN, type Drawing, type Flat, FOX, trace } from './film-pictures';

type Rng = () => number;

const KIND = { lantern: 0, crown: 1, fox: 2 } as const;

interface Spark {
  at: Flat;
  loose: Flat;
  colour: number;
  kind: number;
  seed: number;
  girth: number;
}

const scatter = (rng: Rng, reach: number): Flat => {
  const [turn, out] = [rng() * Math.PI * 2, Math.sqrt(rng()) * reach];
  return [Math.cos(turn) * out, Math.sin(turn) * out];
};

function sparksOf(fine: boolean): Spark[] {
  const rng = makeRng(0xf0c5);
  const picture = (kind: number, drawing: Drawing, count: number, colours: readonly number[]) =>
    trace(drawing, count).map((at) => ({
      at,
      loose: scatter(rng, 0.8),
      colour: pickFrom(rng, colours),
      kind,
      seed: rng(),
      girth: pickFloat(rng, 0.8, 1.25),
    }));
  const lanterns = Array.from({ length: fine ? 150 : 70 }, () => {
    const [turn, out] = [rng() * Math.PI * 2, pickFloat(rng, 1, 1.16)];
    return {
      at: [Math.cos(turn) * 74 * out, Math.sin(turn) * 57 * out] as const,
      loose: scatter(rng, 3),
      colour: pickFrom(rng, [0xffe2a0, 0xfff0c8, 0xbdf3ea]),
      kind: KIND.lantern,
      seed: rng(),
      girth: pickFloat(rng, 0.45, 0.8),
    };
  });
  return [
    ...lanterns,
    ...picture(KIND.crown, CROWN, fine ? 130 : 70, [0xe8dcff, 0xb79cf0]),
    ...picture(KIND.fox, FOX, fine ? 300 : 150, [0xfff1b8, 0xffe07a, 0x9ff5ea]),
  ];
}

const CYCLE = 15;

/**
 * Paper lanterns that rise round the town, and the fireworks. The pictures hang in the corners of the
 * screen: the camera looks down at the end, and a rocket over the mountains would be out of shot.
 */
export function buildSparks(group: THREE.Group, fine: boolean, glow: THREE.Texture) {
  const all = sparksOf(fine);
  const geometry = new THREE.BufferGeometry();
  const tone = new THREE.Color();
  const attribute = (name: string, size: number, of: (spark: Spark) => readonly number[]) =>
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(all.flatMap(of), size));
  attribute('position', 3, ({ at: [x, y] }) => [x, y, 0]);
  attribute('loose', 2, ({ loose }) => loose);
  attribute('tone', 3, ({ colour }) => tone.set(colour).toArray());
  attribute('nature', 3, ({ kind, seed, girth }) => [kind, seed, girth]);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, glow: { value: glow }, tall: { value: 1 } },
    vertexShader: `
      uniform float time;
      uniform float tall;
      attribute vec2 loose;
      attribute vec3 tone;
      attribute vec3 nature;
      varying vec3 vTone;
      void main() {
        vec4 view;
        float light, girth;
        if (nature.x < 0.5) {
          float age = fract(time / 60.0 + nature.y);
          vec3 at = vec3(position.x + loose.x * age, 0.4 + age * 26.0, position.y + loose.y * age);
          at.x += sin(time * 0.3 + nature.y * 40.0) * 0.7;
          view = viewMatrix * vec4(at, 1.0);
          light = smoothstep(0.0, 0.04, age) * (1.0 - smoothstep(0.7, 1.0, age));
          light *= 0.85 + 0.15 * sin(time * 5.0 + nature.y * 60.0);
          girth = nature.z;
        } else {
          float age = mod(time, ${CYCLE.toFixed(1)});
          vec2 at, spot;
          if (nature.x > 1.5) {
            float own = age - 6.2;
            float drawn = smoothstep(0.0, 1.5, own - nature.y * 0.5), gone = smoothstep(6.4, 8.4, own);
            float stride = sin(time * 7.0) * 0.028;
            at = position.xy;
            at.x += step(at.y, -0.05) * sign(at.x) * stride * 2.0;
            at.y += abs(stride) * 0.7;
            at = mix(loose * 0.7, at, drawn) + loose * gone * 0.6 - vec2(0.0, gone * gone * 0.5);
            spot = vec2(0.42 + 0.16 * smoothstep(1.0, 7.0, own), 0.6);
            light = smoothstep(0.0, 0.3, own) * (1.0 - gone) * (0.8 + 0.45 * sin(time * 17.0 + nature.y * 70.0));
          } else {
            float drawn = 1.0 - exp(-age * 2.4), tired = max(age - 1.7, 0.0) * (0.55 + nature.y);
            at = position.xy * drawn * 0.72;
            at += vec2(sin(age * 9.0 + nature.y * 20.0) * 0.012 * tired, -0.16 * tired * tired);
            spot = vec2(-0.56, 0.66);
            light = step(age, 5.2) * (1.0 - smoothstep(0.8, 2.6, tired));
            light *= 0.6 + 0.6 * step(0.35, fract(age * 6.0 + nature.y));
          }
          vec2 lens = vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
          float reach = max(cameraPosition.y * 1.1, 1.0);
          float span = reach * min(0.62 / lens.x, 0.42 / lens.y);
          view = vec4(spot * reach / lens + at * span, -reach, 1.0);
          light *= smoothstep(18.5, 27.0, cameraPosition.y) * 1.5;
          girth = nature.z * span * 0.032;
        }
        vTone = tone * light;
        gl_Position = projectionMatrix * view;
        gl_PointSize = light > 0.004 ? max(1.5, girth * tall * projectionMatrix[1][1] / max(-view.z, 1.0)) : 0.0;
      }`,
    fragmentShader: `
      uniform sampler2D glow;
      varying vec3 vTone;
      void main() {
        gl_FragColor = vec4(vTone * texture2D(glow, gl_PointCoord).a, 1.0);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'sparks';
  points.frustumCulled = false;
  points.renderOrder = 3;
  const size = new THREE.Vector2();
  points.onBeforeRender = (renderer) => {
    material.uniforms.tall.value = renderer.getDrawingBufferSize(size).y * 0.5;
  };
  group.add(points);
  return (t: number) => {
    material.uniforms.time.value = t;
  };
}

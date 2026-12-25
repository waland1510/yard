import * as THREE from 'three';
import type { Road } from '../aerial-plan';
import { type CityPaint, glsl } from '../city-look';
import { hazeUniforms } from '../night-scale';

/**
 * Cobbles over London's tarmac, with coaches where London has cars. The lamp posts stand where
 * aerial-plan.ts puts them: one every 0.62, on alternate sides.
 */
export function layLanes(roads: readonly Road[], { haze, lamplight }: CityPaint) {
  const strips = roads.flatMap((road) => {
    const whole = { road, from: 0, to: road.length, height: 0.062 };
    return road.bridge ? [whole, { road, from: road.bridge[0], to: road.bridge[1], height: 0.17 }] : [whole];
  });
  const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: { time: { value: 0 }, ...hazeUniforms(haze) },
    vertexShader: `
      attribute vec3 stretch;
      varying vec2 vRoad;
      varying vec2 vEnds;
      varying float vSeed;
      varying float vDepth;
      void main() {
        vRoad = vec2(position.x * length(instanceMatrix[0].xyz), stretch.y + (position.z + 0.5) * length(instanceMatrix[2].xyz));
        vEnds = vec2(vRoad.y, stretch.z - vRoad.y);
        vSeed = stretch.x;
        vec4 view = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec3 haze;
      uniform vec2 hazeRange;
      varying vec2 vRoad;
      varying vec2 vEnds;
      varying float vSeed;
      varying float vDepth;
      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float band(float at, float from, float to, float soft) {
        return smoothstep(from - soft, from + soft, at) * (1.0 - smoothstep(to - soft, to + soft, at));
      }
      void main() {
        float grain = fwidth(vRoad.x) + fwidth(vRoad.y), near = 1.0 - smoothstep(0.02, 0.075, grain);
        float row = floor(vRoad.y / 0.034);
        vec2 sett = vec2(vRoad.x / 0.042 + 0.5 * mod(row, 2.0), vRoad.y / 0.034);
        vec2 within = fract(sett) - 0.5;
        float worn = 0.6 + 0.8 * hash(floor(sett) + vSeed * 9.0);
        float stone = mix(0.95, worn * (1.0 - 0.7 * smoothstep(0.32, 0.5, max(abs(within.x), abs(within.y)))), near);
        float kerb = smoothstep(0.15, 0.165, abs(vRoad.x));
        vec3 surface = mix(vec3(0.075, 0.066, 0.082) * stone, vec3(0.12, 0.108, 0.125), kerb);
        float step1 = (vRoad.y - 0.3) / 0.62, post = floor(step1 + 0.5);
        vec2 away = vec2((step1 - post) * 0.62, vRoad.x - (mod(post, 2.0) * 2.0 - 1.0) * -0.2);
        vec3 colour = surface * (vec3(0.13, 0.12, 0.24) + ${glsl(lamplight.roads)} * (0.5 + 4.6 * exp(-dot(away, away) * 34.0)));
        float junction = min(vEnds.x, vEnds.y);
        float open = smoothstep(0.16, 0.42, junction);
        for (int lane = 0; lane < 2; lane++) {
          float way = lane == 0 ? 1.0 : -1.0;
          float travelled = vRoad.y * way - time * (0.2 + 0.12 * vSeed) + vSeed * 40.0;
          float id = floor(travelled / 2.4), nose = travelled - id * 2.4 - 1.6;
          float own = hash(vec2(id, vSeed * 97.0 + float(lane) * 7.0));
          float here = step(own, 0.34) * open;
          float x = vRoad.x * way - 0.07;
          float coach = band(x, -0.034, 0.034, 0.005) * band(nose, -0.17, -0.03, 0.006);
          float horse = band(x, -0.012, 0.012, 0.004) * band(nose, 0.0, 0.075, 0.006);
          vec3 lacquer = own < 0.1 ? vec3(0.1, 0.02, 0.05) : own < 0.22 ? vec3(0.015, 0.06, 0.055) : vec3(0.035, 0.03, 0.08);
          colour = mix(colour, lacquer, coach * here * near);
          colour = mix(colour, vec3(0.02, 0.016, 0.02), horse * here * near);
          vec2 pair = vec2(abs(x) - 0.036, nose + 0.04);
          float lantern = exp(-dot(pair, pair) * 5200.0);
          float spill = exp(-(x * x + nose * nose) * 110.0);
          colour += here * vec3(1.0, 0.52, 0.2) * (lantern * 1.5 * near + spill * 0.09);
        }
        gl_FragColor = vec4(mix(colour, haze, smoothstep(hazeRange.x, hazeRange.y, vDepth)), 1.0);
      }`,
  });
  const lanes = new THREE.InstancedMesh(geometry, material, strips.length);
  const stretch = new Float32Array(strips.length * 3);
  const pose = new THREE.Object3D();
  strips.forEach(({ road, from, to, height }, i) => {
    pose.position
      .copy(road.a)
      .lerp(road.b, (from + to) / 2 / road.length)
      .setY(height);
    pose.rotation.set(0, road.turn, 0);
    pose.scale.set(0.42, 1, to - from);
    pose.updateMatrix();
    lanes.setMatrixAt(i, pose.matrix);
    stretch.set([road.seed, from, road.length], i * 3);
  });
  geometry.setAttribute('stretch', new THREE.InstancedBufferAttribute(stretch, 3));
  lanes.name = 'lanes';
  lanes.frustumCulled = false;
  return lanes;
}

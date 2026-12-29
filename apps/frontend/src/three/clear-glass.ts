import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { patchMaterial } from './material-patch';
import { vehicleNight } from './vehicle-kit';

export function dissolving<T extends THREE.Material>(glass: T, [from, to]: readonly [number, number]): T {
  // Opaque panes would join the outline, whose far side would then fill the windows.
  glass.transparent = true;
  return patchMaterial(glass, `dissolve-${from}-${to}`, (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vPaneLeft;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vPaneLeft = smoothstep(${to.toFixed(2)}, ${from.toFixed(2)}, length((inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xz));`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPaneLeft;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (vPaneLeft <= 0.0) discard;
        diffuseColor.a *= vPaneLeft;`
      );
  });
}

const VERTEX = /* glsl */ `
varying vec3 vFace;
varying vec3 vWay;
varying vec3 vAt;
varying vec2 vSpot;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vFace = mat3(modelMatrix) * normal;
  vWay = world.xyz - cameraPosition;
  vAt = position;
  vSpot = uv;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAGMENT = /* glsl */ `
uniform float night;
varying vec3 vFace;
varying vec3 vWay;
varying vec3 vAt;
varying vec2 vSpot;
float dust(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453);
  return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
}
void main() {
  vec3 way = normalize(vWay);
  vec3 face = normalize(vFace);
  float glance = 0.045 + 0.955 * pow(1.0 - min(1.0, abs(dot(way, face))), 5.0);
  vec3 off = reflect(way, face);
  vec3 sky = mix(vec3(0.6, 0.72, 0.86), vec3(0.06, 0.09, 0.19), night);
  vec3 street = mix(vec3(0.36, 0.34, 0.31), vec3(0.42, 0.27, 0.13), night);
  float run = (vAt.x + vAt.z) * 0.9 + vAt.y * 0.75;
  float streak = smoothstep(0.1, 0.13, fract(run)) * (1.0 - smoothstep(0.3, 0.36, fract(run)));
  streak += 0.6 * smoothstep(0.42, 0.44, fract(run)) * (1.0 - smoothstep(0.47, 0.5, fract(run)));
  vec3 seen = mix(street, sky, smoothstep(-0.05, 0.4, off.y)) * (glance + streak * 0.05);
  vec2 rim = min(vSpot, 1.0 - vSpot);
  float edge = min(rim.x * 1.6, rim.y) + 0.07 * dust(vSpot * 21.0);
  float grime = (1.0 - smoothstep(0.0, 0.17, edge)) * (0.6 + 0.4 * dust(vSpot * 70.0));
  float haze = 0.16 * grime + 0.015;
  gl_FragColor = vec4(seen + mix(vec3(0.5), vec3(0.15, 0.13, 0.11), night) * haze, haze);
}`;

export function clearPanes(patches: readonly THREE.BufferGeometry[]): THREE.Mesh {
  const panes = mergeGeometries([...patches]);
  for (const patch of patches) patch.dispose();
  const glass = new THREE.ShaderMaterial({
    uniforms: { night: vehicleNight },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
  });
  return new THREE.Mesh(panes, glass);
}

/** Gets the glass compiled with the street, or the picture halts at the first vehicle. */
export function sampleOfGlass(): THREE.Mesh {
  const sample = clearPanes([new THREE.PlaneGeometry(0.1, 0.1)]);
  sample.visible = false;
  return sample;
}

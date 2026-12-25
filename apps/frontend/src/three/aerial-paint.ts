import * as THREE from 'three';
import { type CityPaint, glsl } from './city-look';
import { patchMaterial } from './material-patch';
import { hazeUniforms } from './night-scale';

const HAZE = `
  uniform vec3 haze;
  uniform vec2 hazeRange;
  varying float vDepth;
  vec4 hazed(vec3 colour) { return vec4(mix(colour, haze, smoothstep(hazeRange.x, hazeRange.y, vDepth)), 1.0); }
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float band(float at, float from, float to, float soft) {
    return smoothstep(from - soft, from + soft, at) * (1.0 - smoothstep(to - soft, to + soft, at));
  }`;

export function cityMaterial(paint: CityPaint) {
  const { shade, moon, bricks, slates, lamplight, windows, shops, glass, lawns } = paint;
  return new THREE.ShaderMaterial({
    uniforms: hazeUniforms(paint.haze, paint.hazeRange),
    vertexShader: `
      attribute vec3 face;
      attribute vec4 trait;
      varying vec3 vFace;
      varying vec3 vFacing;
      varying vec4 vTrait;
      varying float vDepth;
      void main() {
        float along = length(instanceMatrix[0].xyz), up = length(instanceMatrix[1].xyz), deep = length(instanceMatrix[2].xyz);
        float side = abs(normal.x) > 0.7 ? deep : along;
        float roof = face.z == 4.0 || face.z > 5.5 ? deep : up;
        vFace = vec3(face.x * side, face.y * roof, face.z);
        vFacing = normalize(mat3(instanceMatrix) * (normal / vec3(along * along, up * up, deep * deep)));
        vTrait = trait;
        vec4 view = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec3 vFace;
      varying vec3 vFacing;
      varying vec4 vTrait;
      ${HAZE}
      const vec3 MOON = vec3(-0.46, 0.76, 0.45);
      vec3 lampOf(float luck) {
        return luck < 0.62 ? ${glsl(windows[0])} : luck < 0.88 ? ${glsl(windows[1])} : ${glsl(windows[2])};
      }
      void main() {
        float kind = floor(vFace.z + 0.5), seed = vTrait.x;
        // Multisampling reads past the rim of a wall seen edge-on, where exp(-height) would blow up.
        float height = max(vFace.y, 0.0);
        vec3 facing = normalize(vFacing);
        vec3 light = mix(${glsl(shade[0])}, ${glsl(shade[1])}, facing.y * 0.5 + 0.5);
        light += ${glsl(moon)} * max(0.0, dot(facing, normalize(MOON))) * 0.62;
        vec3 brick = vTrait.z < 0.42 ? ${glsl(bricks[0])} : vTrait.z < 0.78 ? ${glsl(bricks[1])} : ${glsl(bricks[2])};
        vec3 street = ${glsl(lamplight.walls)} * vTrait.y;
        vec3 colour;
        if (kind == 2.0) {
          float house = vFace.x / 0.23, soft = fwidth(house);
          float own = hash(vec2(seed * 91.0, floor(house)));
          vec3 slate = own < 0.72 ? ${glsl(slates[0])} : own < 0.9 ? ${glsl(slates[1])} : ${glsl(slates[2])};
          float wall = (1.0 - band(fract(house), 0.05, 0.95, soft * 0.6)) * (1.0 - smoothstep(0.4, 1.0, soft));
          colour = mix(slate * (0.8 + 0.4 * own), vec3(0.24, 0.2, 0.17), wall * 0.7) * light;
        } else if (kind == 4.0) {
          float fleck = hash(floor(vFace.xy * 14.0) + seed * 40.0);
          colour = mix(vec3(0.13, 0.13, 0.14), vec3(0.2, 0.2, 0.21), fleck) * light;
          colour += vec3(0.9, 0.75, 0.5) * step(0.985, fleck) * 0.5;
        } else if (kind == 5.0) {
          vec2 cell = vFace.xy / vec2(0.075, 0.082), id = floor(cell), soft = fwidth(cell);
          float detail = 1.0 - smoothstep(0.5, 1.6, max(soft.x, soft.y));
          float floorLit = step(0.52, hash(vec2(id.y, seed * 57.0)));
          float lit = step(0.35 + 0.5 * (1.0 - floorLit), hash(id + seed * 31.0)) * (0.35 + 0.65 * hash(id * 1.7 + seed));
          float pane = band(fract(cell.x), 0.1, 0.9, soft.x) * band(fract(cell.y), 0.22, 0.86, soft.y);
          vec3 glow = mix(${glsl(glass[1])}, ${glsl(glass[2])}, step(0.6, fract(seed * 7.0)));
          colour = ${glsl(glass[0])} * light * 1.6 + glow * mix(0.13, lit * pane * 0.72, detail);
          colour += street * exp(-height * 4.0) * 0.1;
        } else if (kind == 6.0) {
          vec2 soft = fwidth(vFace.xy);
          vec2 away = vec2((abs(fract((vFace.x - 0.08) / 1.2) - 0.5)) * 1.2, vFace.y - 0.04);
          float pool = exp(-dot(away, away) * 15.0) + 0.1;
          float path = smoothstep(0.108, 0.116, vFace.y);
          vec3 stone = mix(vec3(0.055, 0.055, 0.062), vec3(0.15, 0.142, 0.13), path);
          float slot = vFace.x / 0.17, own = hash(vec2(floor(slot), seed * 83.0));
          float car = band(fract(slot), 0.1, 0.88, soft.x * 5.0) * band(vFace.y, 0.052, 0.1, soft.y) * step(0.4, own);
          vec3 paint = own < 0.6 ? vec3(0.045) : own < 0.76 ? vec3(0.34, 0.35, 0.37) : own < 0.9 ? vec3(0.05, 0.07, 0.15) : vec3(0.25, 0.035, 0.03);
          colour = mix(stone, paint, car) * (light * 0.75 + ${glsl(lamplight.kerbs)} * vTrait.y * pool * 2.4);
        } else if (kind == 7.0) {
          float plot = vFace.x / 0.23, soft = fwidth(plot), own = hash(vec2(floor(plot), seed * 47.0));
          vec3 lawn = own < 0.6 ? ${glsl(lawns[0])} : own < 0.85 ? ${glsl(lawns[1])} : ${glsl(lawns[2])};
          float fence = (1.0 - band(fract(plot), 0.05, 0.95, soft * 0.6)) * (1.0 - smoothstep(0.4, 1.0, soft));
          colour = mix(lawn, vec3(0.15, 0.115, 0.08), fence) * light * 0.8;
          colour += lawn * vec3(1.0, 0.7, 0.4) * step(0.78, own) * smoothstep(0.1, 0.23, vFace.y) * 1.1;
        } else {
          colour = brick * light;
          if (kind == 0.0) colour += brick * street * exp(-height * 5.2) * 1.5;
          if (kind < 1.5) {
            vec2 cell = vFace.xy / vec2(0.115, 0.105), id = floor(cell), soft = fwidth(cell);
            float detail = 1.0 - smoothstep(0.55, 1.7, max(soft.x, soft.y));
            float pane = band(fract(cell.x), 0.3, 0.72, soft.x * 0.7) * band(fract(cell.y), 0.26, 0.82, soft.y * 0.7);
            float luck = hash(id + seed * 73.0);
            float lit = step(0.69, luck) * (0.3 + 1.5 * pow(hash(id * 1.3 + seed * 11.0), 2.0));
            colour = mix(colour, vec3(0.012, 0.016, 0.03), pane * detail * 0.8);
            colour += mix(vec3(1.0, 0.68, 0.36) * 0.052, lampOf(hash(id + seed * 19.0)) * lit * pane, detail);
            if (kind == 0.0 && vTrait.w > 0.5) {
              float shop = vFace.x / 0.27, unit = floor(shop), blur = fwidth(shop);
              float open = step(0.3, hash(vec2(unit, seed * 13.0)));
              float front = band(fract(shop), 0.08, 0.92, blur) * band(vFace.y, 0.012, 0.094, fwidth(vFace.y));
              float hue = hash(vec2(unit + 3.0, seed * 29.0));
              vec3 glow = hue < 0.7 ? ${glsl(shops[0])} : hue < 0.8 ? ${glsl(shops[1])} : hue < 0.9 ? ${glsl(shops[2])} : ${glsl(shops[3])};
              colour = mix(colour, glow * (0.12 + 0.95 * open * (0.5 + 0.5 * hue)), front);
            }
          }
        }
        gl_FragColor = hazed(colour);
      }`,
  });
}

export function roadMaterial({ haze, hazeRange, lamplight, streets }: CityPaint) {
  const { tarmac, kerb, lit, cars, keepsRight } = streets;
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, ...hazeUniforms(haze, hazeRange) },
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
      varying vec2 vRoad;
      varying vec2 vEnds;
      varying float vSeed;
      ${HAZE}
      void main() {
        float grain = fwidth(vRoad.y), near = 1.0 - smoothstep(0.04, 0.16, grain);
        float kerb = smoothstep(0.125, 0.14, abs(vRoad.x));
        vec3 surface = mix(${glsl(tarmac)}, ${glsl(kerb)}, kerb);
        float step1 = (vRoad.y - 0.3) / 0.62, post = floor(step1 + 0.5);
        vec2 away = vec2((step1 - post) * 0.62, vRoad.x - (mod(post, 2.0) * 2.0 - 1.0) * -0.2);
        vec3 colour = surface * (vec3(0.1, 0.12, 0.22) + ${glsl(lamplight.roads)} * (${lit[0].toFixed(2)} + ${lit[1].toFixed(2)} * exp(-dot(away, away) * 26.0)));
        float junction = min(vEnds.x, vEnds.y);
        colour += vec3(0.3, 0.29, 0.26) * near * band(abs(vRoad.x), -1.0, 0.006, 0.004) * step(0.5, fract(vRoad.y * 5.5)) * step(0.34, junction) * 0.5;
        float open = smoothstep(0.16, 0.42, junction);
        for (int lane = 0; lane < 2; lane++) {
          float way = lane == 0 ? 1.0 : -1.0;
          float travelled = vRoad.y * way - time * (0.42 + 0.2 * vSeed) + vSeed * 40.0;
          float id = floor(travelled / 1.5), nose = travelled - id * 1.5 - 1.0;
          float here = step(hash(vec2(id, vSeed * 97.0 + float(lane) * 7.0)), 0.36) * open;
          float x = vRoad.x * way ${keepsRight ? '+' : '-'} 0.066;
          float beam = exp(-x * x * 420.0) * smoothstep(-0.01, 0.03, nose) * exp(-max(nose, 0.0) * 8.0);
          float body = band(x, -0.032, 0.032, 0.006) * band(nose, -0.15, 0.0, 0.01);
          vec3 painted = ${glsl(cars.paint)} + ${cars.variety.toFixed(2)} * cos(vec3(0.0, 2.1, 4.2) + id * 1.7);
          colour = mix(colour, painted, body * here * near);
          vec2 pair = vec2(abs(x) - 0.021, 0.0);
          float lamps = exp(-(pair.x * pair.x + nose * nose) * 9000.0);
          float tails = exp(-(pair.x * pair.x + (nose + 0.15) * (nose + 0.15)) * 9000.0);
          colour += here * mix(vec3(0.05, 0.035, 0.025), vec3(1.0, 0.92, 0.76) * (lamps * 3.2 + beam * 0.5) + vec3(1.0, 0.05, 0.03) * tails * 2.6, near);
        }
        gl_FragColor = hazed(colour);
      }`,
  });
}

export function speckled(options: THREE.PointsMaterialParameters) {
  const material = new THREE.PointsMaterial({ vertexColors: true, ...options });
  patchMaterial(material, 'speckled', (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float girth;')
      .replace('gl_PointSize = size;', 'gl_PointSize = size * girth;');
  });
  return material;
}

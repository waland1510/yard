import * as THREE from 'three';
import type { Stage } from '../world-set';

type Way = readonly (readonly [x: number, z: number])[];

const STRIDE = 0.52;

interface Steps {
  way: Way;
  colour: number;
  /** Drawn in a square of -1 to 1 with the toes up: how far inside the print a point is. `odd` is 1 for every other foot. */
  print: string;
  size: number;
  additive?: boolean;
  /** How much of a print is left before its turn comes, 0 to 1. */
  faint?: number;
}

/** Footprints that somebody unseen is leaving on the pavement, one drawing call. */
export function unseenSteps(
  { group, onTick }: Stage,
  { way, colour, print, size, additive = true, faint = 0.16 }: Steps
) {
  const [position, uv, step, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  let [count, left] = [0, 0];
  for (let i = 1; i < way.length; i++) {
    const [[x0, z0], [x1, z1]] = [way[i - 1], way[i]];
    const long = Math.hypot(x1 - x0, z1 - z0);
    const [dx, dz] = [(x1 - x0) / long, (z1 - z0) / long];
    for (; left < long; left += STRIDE) {
      const side = count % 2 ? 1 : -1;
      const [x, z] = [x0 + dx * left - dz * side * 0.14, z0 + dz * left + dx * side * 0.14];
      const base = position.length / 3;
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        position.push(x + (-dz * a * 0.55 + dx * b) * size, 0, z + (dx * a * 0.55 + dz * b) * size);
        uv.push(a * side, b);
        step.push(count);
      }
      index.push(base, base + 2, base + 1, base, base + 3, base + 2);
      count++;
    }
    left -= long;
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shape.setAttribute('pace', new THREE.Float32BufferAttribute(step, 1));
  shape.setIndex(index);
  const time = { value: 0 };
  const trail = new THREE.Mesh(
    shape,
    new THREE.ShaderMaterial({
      uniforms: {
        time,
        colour: { value: new THREE.Color(colour).multiplyScalar(additive ? 2 : 1) },
        count: { value: count },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `
      attribute float pace;
      uniform float time,count;
      varying vec2 p;
      varying float shown;
      varying float odd;
      void main(){
        p=uv;
        odd=mod(pace,2.);
        float age=mod(time*1.7+count*.8-pace,count+7.);
        shown=mix(${faint.toFixed(2)},1.,smoothstep(0.,.35,age)*(1.-smoothstep(count*.55,count+3.,age)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      uniform vec3 colour;
      varying vec2 p;
      varying float shown;
      varying float odd;
      float oval(vec2 at,vec2 size){ return 1.-length((p-at)/size); }
      void main(){
        float inside=${print};
        float ink=smoothstep(0.,.14,inside);
        gl_FragColor=vec4(colour,ink*shown);
      }`,
    })
  );
  trail.name = 'unseen-steps';
  trail.position.y = 0.09;
  group.add(trail);
  onTick((t) => {
    time.value = t;
  });
}

export const BOOT = 'max(oval(vec2(.05,.3),vec2(.62,.66)),oval(vec2(0.,-.68),vec2(.46,.3)))';
/** A high heel, and a bare foot. */
export const HEEL = 'max(oval(vec2(.04,.3),vec2(.5,.62)),oval(vec2(0.,-.78),vec2(.16,.15)))';
export const BARE =
  'max(max(oval(vec2(.05,.16),vec2(.5,.44)),oval(vec2(0.,-.42),vec2(.36,.44))),max(oval(vec2(-.36,.76),vec2(.2,.2)),max(oval(vec2(0.,.82),vec2(.16,.16)),oval(vec2(.34,.72),vec2(.15,.14)))))';

import * as THREE from 'three';
import { noise } from './night-shaders';
import { makeRng } from './rng';

/** `start` and `end` are radii, `y` and `landing` heights, and `lift` the rise above `y`. */
export interface Jets {
  count: number;
  start: number;
  end: number;
  y: number;
  landing: number;
  lift: number;
}

export interface JetLight {
  hue: THREE.Color;
  /** Unit vector to the sun in the fountain's own axes, not the world's. */
  sun?: THREE.Vector3;
}

const GRAVITY = 9.81;
const SUNLIGHT = new THREE.Color(1.5, 1.16, 0.78);
const STEPS = 14;
const THREADS = 3;

function threads(rings: readonly Jets[]): THREE.BufferGeometry {
  const rng = makeRng(311);
  const [position, heading, strand, index]: number[][] = [[], [], [], []];
  for (const { count, start, end, y, landing, lift } of rings) {
    const rise = Math.sqrt(2 * GRAVITY * lift);
    const flight = (rise + Math.sqrt(rise ** 2 + 2 * GRAVITY * (y - landing))) / GRAVITY;
    for (let jet = 0; jet < count * THREADS; jet++) {
      const angle = ((Math.floor(jet / THREADS) + (rng() - 0.5) * 0.3) / count) * Math.PI * 2;
      const [x, z, seed] = [Math.sin(angle), Math.cos(angle), rng() * 97];
      const outward = (end - start) * (0.9 + rng() * 0.16);
      for (let step = 0; step <= STEPS; step++) {
        const share = step / STEPS;
        const t = share * flight;
        const out = start + outward * share;
        const first = position.length / 3;
        for (const side of [-1, 1]) {
          position.push(x * out, y + rise * t - (GRAVITY / 2) * t * t, z * out);
          heading.push((x * outward) / flight, rise - GRAVITY * t, (z * outward) / flight);
          strand.push(side, share, t, seed);
        }
        if (step < STEPS) index.push(first, first + 1, first + 3, first, first + 3, first + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('heading', new THREE.Float32BufferAttribute(heading, 3));
  geometry.setAttribute('strand', new THREE.Float32BufferAttribute(strand, 4));
  geometry.setIndex(index);
  return geometry;
}

export function waterJets(rings: readonly Jets[], { hue, sun }: JetLight) {
  const spray = new THREE.Mesh(
    threads(rings),
    new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        hue: { value: hue },
        sunWay: { value: sun ?? new THREE.Vector3(0, 1, 0) },
        sunHue: { value: sun ? SUNLIGHT : new THREE.Color(0) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
      attribute vec3 heading;
      attribute vec4 strand;
      uniform vec3 sunWay;
      varying vec4 thread;
      varying float backlit;
      void main(){
        thread=strand;
        vec4 seen=modelViewMatrix*vec4(position,1.);
        vec3 across=normalize(cross(mat3(modelViewMatrix)*heading,seen.xyz));
        seen.xyz+=across*strand.x*mix(.016,.055,strand.y);
        backlit=pow(max(dot(normalize(seen.xyz),mat3(modelViewMatrix)*sunWay),0.),6.);
        gl_Position=projectionMatrix*seen;
      }`,
      fragmentShader: `
      uniform float time;
      uniform vec3 hue, sunHue;
      varying vec4 thread;
      varying float backlit;
      ${noise}
      void main(){
        float drop=thread.z-time;
        float rope=noiseAt(vec2(drop*24.,thread.w+thread.x*.9));
        float fine=noiseAt(vec2(drop*71.,thread.w*3.+thread.x*2.3));
        float body=mix(1.,smoothstep(.3,.74,rope*.7+fine*.3),smoothstep(.1,.8,thread.y));
        float edge=max(0.,1.-thread.x*thread.x);
        float alpha=edge*body*mix(.55,.38,thread.y)*(1. - smoothstep(.88, 1., thread.y));
        vec3 sunlit=sunHue*backlit;
        vec3 color=hue*(.6+.5*rope)+sunlit*(.45+edge*.5+1.6*smoothstep(.7,.95,fine));
        gl_FragColor=vec4(color,alpha);
      }`,
    })
  );
  spray.name = 'fountain-spray';
  return spray;
}

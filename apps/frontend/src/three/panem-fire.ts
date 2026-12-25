import * as THREE from 'three';
import { DRUM } from './front-shapes';
import { lathed } from './lathe';
import { noise } from './night-shaders';
import { lit, type Point, type StreetKit } from './street-kit';

export interface Flame {
  /** The foot of the fire. */
  at: Point;
  /** Its height in metres. */
  size: number;
  /** How far the tip is blown along x and z, as a share of the height. */
  lean?: readonly [x: number, z: number];
}

const vertexShader = `
attribute vec4 flicker;
varying vec2 vUv;
varying float vSeed;
uniform float time;
void main(){
  vUv=uv;
  vSeed=flicker.x;
  vec3 at=position;
  float bend=uv.y*uv.y;
  at.xz+=flicker.yz*bend*flicker.w;
  at.x+=sin(time*3.1+vSeed*20.+uv.y*2.)*.07*bend*flicker.w;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
}`;

const fragmentShader = `
varying vec2 vUv;
varying float vSeed;
uniform float time;
${noise}
void main(){
  float up=vUv.y;
  float across=(vUv.x-.5)*2.;
  float slow=noiseAt(vec2(across*1.6+vSeed*31.,up*2.1-time*1.9));
  float quick=noiseAt(vec2(across*4.2-vSeed*13.,up*4.6-time*3.7));
  across+=(slow-.5)*1.05*up+(quick-.5)*.34*up;
  float wide=.98*sqrt(max(up,0.)+.05)*(1.-up)*1.75;
  float edge=abs(across)/max(wide,.001);
  float body=1.-smoothstep(.5,1.,edge+(quick-.5)*.42);
  body*=1.-smoothstep(.5,.96,up+(slow-.5)*.62);
  if(body<.02)discard;
  float heat=body*(1.15-up);
  vec3 paint=mix(vec3(1.25,.16,.03),vec3(1.9,.62,.08),smoothstep(.12,.5,heat));
  paint=mix(paint,vec3(2.5,1.75,.62),smoothstep(.5,.98,heat));
  gl_FragColor=vec4(paint,min(1.,body*1.35));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function sheets(flames: readonly Flame[], planes: number) {
  const [position, uv, flicker, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  flames.forEach(({ at: [x, y, z], size, lean: [lx, lz] = [0, 0] }, i) => {
    const seed = (i * 0.618 + 0.13) % 1;
    for (let plane = 0; plane < planes; plane++) {
      const turn = ((plane + seed) / planes) * Math.PI;
      const [dx, dz] = [Math.cos(turn) * size * 0.4, Math.sin(turn) * size * 0.4];
      const first = position.length / 3;
      const rows = 4;
      for (let row = 0; row <= rows; row++)
        for (const side of [-1, 1]) {
          position.push(x + dx * side, y + (row / rows) * size, z + dz * side);
          uv.push((side + 1) / 2, row / rows);
          flicker.push(seed, lx, lz, size);
        }
      for (let row = 0; row < rows; row++) {
        const a = first + row * 2;
        index.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('flicker', new THREE.Float32BufferAttribute(flicker, 4));
  geometry.setIndex(index);
  return geometry;
}

/** Synthetic fire, in one drawing call however many flames there are. */
export function flames(group: THREE.Object3D, fires: readonly Flame[], fine: boolean) {
  const time = { value: 0 };
  const fire = new THREE.Mesh(
    sheets(fires, fine ? 3 : 2),
    new THREE.ShaderMaterial({
      uniforms: { time },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  fire.name = 'synthetic-fire';
  fire.renderOrder = 2;
  group.add(fire);
  return (t: number) => {
    time.value = t;
  };
}

export const BRONZE = 0x6b4a26;
export const GOLD = 0xd2a03c;

const STEM = lathed(
  [
    [0.21, 0],
    [0.21, 0.04],
    [0.12, 0.07],
    [0.062, 0.14],
    [0.05, 0.6],
    [0.06, 0.88],
    [0.1, 1],
  ],
  10
);
const BOWL = lathed(
  [
    [0.05, 0],
    [0.2, 0.06],
    [0.38, 0.2],
    [0.46, 0.38],
    [0.5, 0.4],
    [0.47, 0.42],
    [0.36, 0.3],
    [0, 0.26],
  ],
  14
);

/** A bronze torch standing on `at`. Hand the flame it returns to `flames`. */
export function torch(kit: StreetKit, [x, y, z]: Point, height: number, size = 1): Flame {
  kit.shape(STEM, 'trim', BRONZE, [x, y, z], [size, height, size]);
  kit.shape(BOWL, 'trim', GOLD, [x, y + height * 0.98, z], [size, size, size]);
  kit.shape(DRUM, 'trim', GOLD, [x, y + height * 0.62, z], [size * 0.1, 0.07, size * 0.1]);
  kit.shape(
    DRUM,
    'glow',
    lit(0xff9a3c, 1.7),
    [x, y + height * 0.98 + size * 0.24, z],
    [size * 0.36, 0.05, size * 0.36]
  );
  kit.light({ colour: 0xffa04a, intensity: 1, reach: 10 }, [x, y + height + size * 0.7, z]);
  return { at: [x, y + height * 0.98 + size * 0.26, z], size: size * 1.35 };
}

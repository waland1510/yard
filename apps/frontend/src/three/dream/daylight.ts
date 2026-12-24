import * as THREE from 'three';
import { type Paint, repaint } from '../repaint';

type Hsl = readonly [h: number, s: number, l: number];

interface Daylight {
  /** The new colour of a part whose night lighting is painted in, or nothing when it may stay. */
  sunlit: (h: number, s: number, l: number) => Hsl | undefined;
  /** Rewrites the last line of the river's shader. */
  water: (shader: string) => string;
  railings?: Hsl;
  crowns?: readonly number[];
}

const hsl = { h: 0, s: 0, l: 0 };

/** Turquoise, under pink stone. */
export const LAGOON: Daylight = {
  sunlit: (h, s, l) => {
    if (l > 0.78) return undefined;
    if (h > 0.45 && h < 0.75) return [0.53, Math.min(0.45, s), 0.54 + l * 0.42];
    if (h > 0.05 && h < 0.11 && s < 0.56) return [0.95, 0.52, 0.62 + l * 0.33];
    return undefined;
  },
  water: (shader) =>
    shader.replace(
      /gl_FragColor=vec4\([^;]*;/,
      `float shine=smoothstep(.02,.5,dot(max(c,vec3(0.)),vec3(.3,.5,.2)));
    gl_FragColor=vec4(vec3(.05,.42,.47)*(.75+.5*swell)+vec3(.62,.42,.5)*shine*.7,1.);`
    ),
};

/** Sky blue with pink on the waves, between lilac roofs and green trees. */
export const SEASIDE: Daylight = {
  sunlit: (h, s, l) => {
    if (l > 0.62) return undefined;
    if (h > 0.68 && h < 0.73) return [0.36, 0.34, 0.52 + l * 0.3];
    if (h > 0.5 && h <= 0.68) return [0.68, 0.42, 0.74 + l * 0.2];
    if (h > 0.2 && h <= 0.5) return [0.46, 0.34, 0.66 + l * 0.24];
    return [0.945, Math.min(0.62, 0.3 + s * 0.4), 0.7 + l * 0.26];
  },
  water: (shader) =>
    shader.replace(
      /gl_FragColor=vec4\((.*),1\.\);/,
      `vec3 evening=$1;
    float shine=smoothstep(.015,.5,dot(evening,vec3(.3,.5,.2)));
    gl_FragColor=vec4(mix(vec3(.12,.3,.5),vec3(.86,.62,.8),shine),1.);`
    ),
  railings: [0.945, 0.55, 0.86],
  crowns: [0x8fcf96, 0x74bd86, 0xa6dba4],
};

const isLamp = ({ r, g, b }: THREE.Color) => Math.max(r, g, b) > 1;

/**
 * Phones get London's stone with its night lighting painted in and no light of its own, which the world's paint takes
 * for lamps. This turns such stone, and the river, into daytime pastels.
 */
export function daylight(london: THREE.Object3D, river: string, { sunlit, water, railings, crowns = [] }: Daylight) {
  repaint(london, (colour, { glows, pictured }) => {
    if (pictured || isLamp(colour)) return;
    const { h, s, l } = colour.getHSL(hsl, THREE.SRGBColorSpace);
    const isIron = !glows && h > 0.55 && h < 0.7;
    const day = glows ? sunlit(h, s, l) : isIron ? railings : undefined;
    if (day) colour.setHSL(...day, THREE.SRGBColorSpace);
  });
  const greens = [...crowns];
  london.traverse((crown) => {
    if (crowns.length === 0 || !(crown instanceof THREE.Mesh)) return;
    if (!(crown.geometry instanceof THREE.IcosahedronGeometry)) return;
    crown.material = new THREE.MeshBasicMaterial({ color: greens.pop() ?? crowns[0] });
  });
  const surface = london.getObjectByName(river);
  if (!(surface instanceof THREE.Mesh) || !(surface.material instanceof THREE.ShaderMaterial)) return;
  surface.material.fragmentShader = water(surface.material.fragmentShader);
}

/** For the squares: their stone is unlit on phones as well, and would come out brown. */
export const rosyStone: Paint = (colour, { glows }) => {
  if (!glows || isLamp(colour)) return;
  const { h, l } = colour.getHSL(hsl, THREE.SRGBColorSpace);
  if (h > 0.03 && h < 0.15 && l < 0.86) colour.setHSL(0.93, 0.48, 0.5 + l * 0.42, THREE.SRGBColorSpace);
};

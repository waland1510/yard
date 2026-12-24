import * as THREE from 'three';
import { patchMaterial } from '../material-patch';

const glsl = (colour: number, strength: number) => {
  const { r, g, b } = new THREE.Color(colour).multiplyScalar(strength);
  return `vec3(${r.toFixed(3)},${g.toFixed(3)},${b.toFixed(3)})`;
};

const PALETTE = /vec3 palette\(float phase\)\{[^}]*\}/;
const FESTIVAL = /vec3 festival\(vec2 p,float blur\)\{[^}]*\}/;

/** Each chimney is lit from within by its own brew, in the order in which London numbers them. */
export function dyeChimneys(london: THREE.Object3D, brews: readonly number[]) {
  const [first, second, third, fourth] = brews.map((brew) => glsl(brew, 1.5));
  for (const stack of london.getObjectsByProperty('name', 'fluted-chimney')) {
    if (!(stack instanceof THREE.Mesh) || !(stack.material instanceof THREE.ShaderMaterial)) continue;
    stack.material.fragmentShader = stack.material.fragmentShader.replace(
      PALETTE,
      `vec3 palette(float phase){ return phase<.5?${first}:phase<1.5?${second}:phase<2.4?${third}:${fourth}; }`
    );
  }
}

export interface Reflected {
  x: number;
  y: number;
  colour: number;
  strength: number;
  /** One over its size. */
  tight: number;
}

/** What the water shows of the station: `lights` in front of the wall, and one light above the roof. */
export function dyeRiver(
  london: THREE.Object3D,
  [left, right]: readonly [number, number],
  lights: readonly Reflected[],
  above: Reflected
) {
  const river = london.getObjectByName('battersea-thames');
  if (!(river instanceof THREE.Mesh) || !(river.material instanceof THREE.Material)) return;
  const spots = lights
    .map(({ x, y, colour, strength, tight }) => {
      const at = `(p-vec2(${x.toFixed(2)},${(y - 8.261).toFixed(2)}))*${tight.toFixed(3)}`;
      return `+${glsl(colour, strength)}*exp(-dot(${at},${at}))`;
    })
    .join('');
  const dye = (source: string) =>
    source
      .replace(PALETTE, `vec3 palette(float phase){ return phase<0.?${glsl(left, 1.3)}:${glsl(right, 1.3)}; }`)
      .replace(FESTIVAL, `vec3 festival(vec2 p,float blur){ return vec3(0.)${spots}; }`)
      .replace(
        /vec3 glow = palette\(on/,
        `vec3 glow = ${glsl(above.colour, above.strength)} * exp(-length((on - vec2(${above.x.toFixed(1)}, ${above.y.toFixed(1)})) * vec2(1., .8)) * ${above.tight.toFixed(3)}) + palette(on`
      );
  const { material } = river;
  if (material instanceof THREE.ShaderMaterial) material.fragmentShader = dye(material.fragmentShader);
  else
    patchMaterial(material, 'station-lights', (shader) => {
      shader.fragmentShader = dye(shader.fragmentShader);
    });
}

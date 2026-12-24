import type * as THREE from 'three';
import { groundRelief } from './ground-surfaces';
import { patchMaterial } from './material-patch';
import { driftTexture, holdTextures } from './relief-shader';

/** The vertex colour sets the gloss, and flat faces below y = 0.035 wear away like road paint. */
export function paintedParts(material: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const [stones, wide] = [groundRelief('asphalt'), driftTexture()];
  holdTextures(material, { partStones: stones, partDrift: wide });
  return patchMaterial(material, 'surface:parts', (shader) => {
    Object.assign(shader.uniforms, { partStones: { value: stones }, partDrift: { value: wide } });
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 partSpot;\nvarying vec3 partFace;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\npartSpot = position;\npartFace = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `uniform sampler2D partStones;
        uniform sampler2D partDrift;
        varying vec3 partSpot;
        varying vec3 partFace;
        void main() {`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float level = step(.9, partFace.y);
        float marking = level * step(partSpot.y, .035);
        vec2 partAt = mix(vec2(partSpot.x + partSpot.z, partSpot.y), partSpot.xz, level);
        vec4 partWide = texture2D(partDrift, partAt * .11);
        vec4 partNear = texture2D(partDrift, partAt.yx * .83 + .29);
        float stone = texture2D(partStones, partSpot.xz / 1.6).a;
        float brightest = max(vColor.r, max(vColor.g, vColor.b));
        float vivid = 1. - min(vColor.r, min(vColor.g, vColor.b)) / max(brightest, .001);
        float earthy = step(vColor.b, vColor.g) * step(vColor.g, vColor.r) * smoothstep(.22, .34, vColor.g / max(vColor.r, .001));
        float leafy = step(vColor.r, vColor.g) * step(vColor.b, vColor.g);
        float iron = 1. - smoothstep(.03, .09, brightest);
        float gloss = max(iron * .9, smoothstep(.55, .8, vivid) * (1. - earthy) * (1. - leafy * .8));
        float worn = marking * smoothstep(.49, .66, partNear.r * .32 + partWide.g * .24 + stone * .44);
        diffuseColor.rgb *= 1. + (partWide.r - .5) * .3 + (partNear.g - .5) * .2;
        diffuseColor.rgb *= 1. - marking * (.1 + .34 * (1. - smoothstep(.3, .62, stone)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075) + diffuseColor.rgb * .12, worn * .85);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(.86, .36, gloss) + (partNear.b - .5) * .34 + (partWide.b - .5) * .16;
        roughnessFactor = clamp(roughnessFactor * mix(1., roughness, marking), .2, 1.);`
      );
  });
}

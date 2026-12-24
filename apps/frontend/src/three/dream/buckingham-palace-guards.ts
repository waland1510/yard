import * as THREE from 'three';
import { DISC, RING } from '../front-shapes';
import { patchMaterial } from '../material-patch';
import { modelled } from '../modelled';

const FLUFF = new THREE.Color(0xff7fbe);
const INK = 0.06;

/** London's guards march on, in this world's uniform: what was red turns pink and what was black turns cream. */
export function pinkGuards(london: THREE.Group, fine: boolean) {
  const mesh = (name: string) => {
    const part = london.getObjectByName(name);
    return part instanceof THREE.Mesh ? part : null;
  };
  const tunic = mesh('life-tunic');
  if (tunic)
    patchMaterial(tunic.material, 'royal:pink', (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 dye = diffuseColor.rgb;
        float strong = max(dye.r, max(dye.g, dye.b));
        float red = (1.-smoothstep(.12,.22,dye.g / max(dye.r, 1e-4))) * smoothstep(.02, .05, dye.r);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .16, .42) * dye.r * 2.9, red);
        diffuseColor.rgb = mix(vec3(.93, .8, .84) * min(1., .25 + strong * 60.), diffuseColor.rgb, smoothstep(.018, .032, strong));`
      );
    });

  const hat = mesh('life-bearskin');
  if (hat) {
    const { position, color } = hat.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      const tone = color.getX(i);
      if (tone > INK) {
        if (x > 0.1) position.setX(i, x + 0.07);
        continue;
      }
      const wide = 1 + 0.62 * THREE.MathUtils.smoothstep(y, 0.08, 0.2);
      const tuft = 0.012 * Math.sin(i * 2.7);
      position.setXYZ(i, x * (wide + tuft), y * 1.1 + tuft, z * (wide + tuft));
      const light = 0.5 + tone * 18;
      color.setXYZ(i, FLUFF.r * light, FLUFF.g * light, FLUFF.b * light);
    }
    hat.geometry.computeVertexNormals();
  }

  const rifle = mesh('life-guard-rifle');
  if (!rifle) return;
  rifle.geometry.dispose();
  rifle.geometry = modelled((kit) => {
    const stripes = fine ? 9 : 3;
    for (let i = 0; i < stripes; i++)
      kit.rod(
        'solid',
        i % 2 ? 0xff5fa8 : 0xfff6f0,
        [0, (i * 1.08) / stripes, 0],
        [0, ((i + 1) * 1.08) / stripes, 0],
        0.018
      );
    const swirls = fine ? 5 : 3;
    kit.shape(RING, 'solid', 0xff4f9e, [0, 1.24, 0], [0.18, 0.18, 0.5], [0, Math.PI / 2, 0]);
    for (const face of [0, Math.PI]) {
      if (face && !fine) continue;
      kit.at(0, 1.24, 0, Math.PI / 2 + face, () => {
        for (let i = 0; i < swirls; i++) {
          const r = 0.19 * (1 - i / swirls);
          kit.shape(DISC, 'solid', i % 2 ? 0xfff6f0 : 0xff4f9e, [0, 0, 0.03 + i * 0.002], [r, r, 1]);
        }
      });
    }
  });
}

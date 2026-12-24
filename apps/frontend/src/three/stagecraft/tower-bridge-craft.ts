import * as THREE from 'three';
import { patchMaterial } from '../material-patch';
import { markRestless } from '../mesh-flags';
import { makeRng } from '../rng';
import { type Layer, LIT_LAYERS, StreetKit } from '../street-kit';

/** Whatever layer is asked for, it draws one lit coat and one that glows. */
class TwoCoats extends StreetKit {
  override layer(name: Layer) {
    return super.layer(LIT_LAYERS.has(name) ? 'glow' : 'solid');
  }
}

export interface Coats {
  body: THREE.BufferGeometry;
  lamps: THREE.BufferGeometry;
}

export function coats(fine: boolean, draw: (kit: StreetKit) => void): Coats {
  const kit = new TwoCoats(fine, makeRng(4711));
  draw(kit);
  return { body: kit.layer('solid').geometry(), lamps: kit.layer('glow').geometry() };
}

/** `inner` is the share of its own colour that a thing shows in the dark. */
export function coat(inner = 0, options: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...options });
  material.userData.surface = 'none';
  if (inner === 0) return material;
  return patchMaterial(material, `inner-light:${inner}`, (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * ${inner.toFixed(3)};`
    );
  });
}

export const lampCoat = () => new THREE.MeshBasicMaterial({ vertexColors: true });

/** Something that moves in one piece: two drawing calls. */
export function craft(
  name: string,
  fine: boolean,
  inner: number,
  draw: (kit: StreetKit) => void,
  options: THREE.MeshStandardMaterialParameters = {}
): THREE.Group {
  const group = new THREE.Group();
  group.name = name;
  const { body, lamps } = coats(fine, draw);
  for (const [geometry, material] of [
    [body, coat(inner, { side: THREE.DoubleSide, ...options })],
    [lamps, lampCoat()],
  ] as const) {
    if (geometry.attributes.position.count === 0) {
      geometry.dispose();
      material.dispose();
      continue;
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    group.add(mesh);
  }
  markRestless(group);
  return group;
}

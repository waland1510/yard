import * as THREE from 'three';
import { patchMaterial } from './material-patch';

interface Oddment {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  colours: readonly THREE.Color[];
}

const SLOT = /* glsl */ `
attribute float slot;
uniform highp sampler2D slots;
mat4 slotMatrix() {
  int row = int(slot + 0.5);
  return mat4(
    texelFetch(slots, ivec2(0, row), 0),
    texelFetch(slots, ivec2(1, row), 0),
    texelFetch(slots, ivec2(2, row), 0),
    texelFetch(slots, ivec2(3, row), 0)
  );
}
`;

function placed(material: THREE.Material, slots: THREE.DataTexture) {
  patchMaterial(material, 'oddments', (shader) => {
    shader.uniforms.slots = { value: slots };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${SLOT}`)
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
         mat3 turned = mat3(slotMatrix());
         objectNormal = turned * (objectNormal / max(vec3(dot(turned[0], turned[0]), dot(turned[1], turned[1]), dot(turned[2], turned[2])), 1e-12));`
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed = (slotMatrix() * vec4(transformed, 1.0)).xyz;'
      );
  });
}

function joined(oddments: readonly Oddment[], first: number) {
  const [places, normals, tones, rows, faces]: number[][] = [[], [], [], [], []];
  let slot = first;
  for (const { geometry, colours } of oddments) {
    const { position, normal, color } = geometry.attributes;
    const order = geometry.index;
    for (const { r, g, b } of colours) {
      const from = rows.length;
      for (let i = 0; i < position.count; i++) {
        places.push(position.getX(i), position.getY(i), position.getZ(i));
        normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
        tones.push(color.getX(i) * r, color.getY(i) * g, color.getZ(i) * b);
        rows.push(slot);
      }
      for (let i = 0; i < (order?.count ?? position.count); i++) faces.push(from + (order?.getX(i) ?? i));
      slot++;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  geometry.setAttribute('slot', new THREE.Float32BufferAttribute(rows, 1));
  geometry.setIndex(faces);
  return geometry;
}

/** One mesh for each material: instancing would cost a draw call for every one of the many shapes. */
export class Oddments {
  readonly meshes: THREE.Mesh[] = [];
  /** Index-aligned with the oddments passed in. */
  readonly matrices: Float32Array[];
  private readonly slots: THREE.DataTexture;
  private readonly shadow = new THREE.MeshDepthMaterial();

  constructor(oddments: readonly Oddment[]) {
    const byMaterial = [...new Set(oddments.map(({ material }) => material))];
    const sorted = byMaterial.map((material) => oddments.filter((oddment) => oddment.material === material));
    const count = oddments.reduce((sum, { colours }) => sum + colours.length, 0);
    const pages = new Float32Array(count * 16);
    this.slots = new THREE.DataTexture(pages, 4, count, THREE.RGBAFormat, THREE.FloatType);
    placed(this.shadow, this.slots);

    const starts = new Map<Oddment, number>();
    let slot = 0;
    for (const same of sorted) {
      const { material } = same[0];
      placed(material, this.slots);
      const mesh = new THREE.Mesh(joined(same, slot), material);
      mesh.name = 'life-oddments';
      mesh.customDepthMaterial = this.shadow;
      mesh.frustumCulled = false;
      this.meshes.push(mesh);
      for (const oddment of same) {
        starts.set(oddment, slot * 16);
        slot += oddment.colours.length;
        oddment.geometry.dispose();
      }
    }
    this.matrices = oddments.map((oddment) => {
      const start = starts.get(oddment) ?? 0;
      return pages.subarray(start, start + oddment.colours.length * 16);
    });
    // A landmark set frees the meshes it finds in its group and knows nothing of what they share.
    this.meshes[0]?.geometry.addEventListener('dispose', () => {
      this.shadow.dispose();
      this.slots.dispose();
    });
  }

  commit() {
    this.slots.needsUpdate = true;
  }

  dispose() {
    for (const { geometry } of this.meshes) geometry.dispose();
  }
}

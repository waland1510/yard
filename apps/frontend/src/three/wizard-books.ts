import * as THREE from 'three';
import { darker, WHOLE } from './court-kit';
import { patchMaterial } from './material-patch';
import { modelled } from './modelled';
import { bevelled } from './street-furniture';
import type { StreetKit } from './street-kit';

const [PAGE, INK, RUBRIC] = [0xfff3d0, 0x6a5a44, 0xa8433a];
const ARCH = [0.012, 0.06, 0.082, 0.078, 0.05];

function leaves(kit: StreetKit) {
  kit.shape(bevelled(0.55, 0.026, 0.76, 0.01), 'solid', 0xffffff, [0.275, -0.04, 0], WHOLE);
  const step = 0.5 / (ARCH.length - 1);
  for (let i = 1; i < ARCH.length; i++) {
    const [x, low, high] = [(i - 1) * step, ARCH[i - 1], ARCH[i]];
    kit.sheet('solid', PAGE, [x, low, 0.345], [step, high - low, 0], [0, 0, -0.69]);
    for (const side of [-1, 1])
      kit.sheet(
        'solid',
        darker(PAGE, 0.8),
        [side > 0 ? x : x + step, -0.03, side * 0.345],
        [side * step, 0, 0],
        [0, (low + high) / 2 + 0.03, 0]
      );
  }
  kit.sheet('solid', darker(PAGE, 0.86), [0.5, -0.03, 0.345], [0, 0, -0.69], [0, 0.08, 0]);
  for (let i = 0; i < 9; i++) {
    const to = i === 8 ? 0.27 : 0.43;
    for (const [from, until] of [
      [i < 3 ? 0.22 : 0.09, 0.25],
      [0.25, to],
    ])
      if (until > from) kit.sheet('solid', INK, [from, 0.085, -0.26 + i * 0.065], [until - from, 0, 0], [0, 0, -0.018]);
  }
  kit.sheet('solid', RUBRIC, [0.09, 0.085, -0.12], [0.1, 0, 0], [0, 0, -0.15]);
}

export function openPages(kit: StreetKit) {
  for (const side of [-1, 1]) kit.within(new THREE.Matrix4().makeScale(side, 1, 1), () => leaves(kit));
  kit.shape(bevelled(0.07, 0.03, 0.76, 0.012), 'solid', 0xc8c8c8, [0, -0.045, 0], WHOLE);
}

function openBook() {
  const made = modelled(openPages);
  const { position } = made.attributes;
  const side = Float32Array.from({ length: position.count }, (_, i) => {
    const x = position.getX(i);
    return Math.abs(x) > 0.05 ? Math.sign(x) : 0;
  });
  return made.setAttribute('leaf', new THREE.BufferAttribute(side, 1));
}

/** Must do the same sum as `FLAP`. */
export const beatOf = (t: number, i: number) => t * (5.1 + (i % 3) * 0.85) + i * 1.9;
const FLAP = `float turn = leaf * (.28 + .68 * sin(air * (5.1 + mod(float(gl_InstanceID), 3.) * .85) + float(gl_InstanceID) * 1.9));
mat2 swing = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));`;

export function bookFlock(
  group: THREE.Group,
  count: number,
  covers: readonly number[],
  place: (t: number, i: number, book: THREE.Object3D) => void
) {
  const air = { value: 0 };
  const paper = patchMaterial(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: 0x5a4a30, emissiveIntensity: 0.35 }),
    'flying-books',
    (shader) => {
      shader.uniforms.air = air;
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', `attribute float leaf;\nuniform float air;\nvoid main() {\n${FLAP}`)
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\nobjectNormal.xy = swing * objectNormal.xy;'
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xy = swing * transformed.xy;')
        .replace(
          '#include <color_vertex>',
          '#include <color_vertex>\nif (color.r > color.b * 1.02) vColor.rgb = color.rgb;'
        );
    }
  );
  paper.userData.surface = 'none';
  const flock = new THREE.InstancedMesh(openBook(), paper, count);
  flock.name = 'flying-books';
  flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flock.frustumCulled = false;
  for (let i = 0; i < count; i++) flock.setColorAt(i, new THREE.Color(covers[i % covers.length]));
  group.add(flock);
  const book = new THREE.Object3D();
  return (t: number) => {
    air.value = t;
    for (let i = 0; i < count; i++) {
      place(t, i, book);
      book.updateMatrix();
      flock.setMatrixAt(i, book.matrix);
    }
    flock.instanceMatrix.needsUpdate = true;
  };
}

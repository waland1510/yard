import * as THREE from 'three';
import { patchesOn, patchMaterial, type ShaderPatch } from './material-patch';

type Shader = Parameters<ShaderPatch>[0];

function compile(material: THREE.Material): string {
  const shader = { vertexShader: 'void main() {}', fragmentShader: '', uniforms: {} } as unknown as Shader;
  material.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
  return shader.vertexShader;
}

describe('patchMaterial', () => {
  it('patchMaterial_withTwoEdits_appliesBothInTheOrderAdded', () => {
    const material = new THREE.MeshStandardMaterial();
    patchMaterial(material, 'first', (shader) => {
      shader.vertexShader += '// first';
    });
    patchMaterial(material, 'second', (shader) => {
      shader.vertexShader += '// second';
    });

    expect(compile(material)).toBe('void main() {}// first// second');
    expect(patchesOn(material)).toEqual(['first', 'second']);
  });

  it('patchMaterial_withTheSameKeyTwice_keepsOnlyTheLaterEdit', () => {
    const material = new THREE.MeshStandardMaterial();
    patchMaterial(material, 'wet', (shader) => {
      shader.vertexShader += '// old';
    });
    patchMaterial(material, 'wet', (shader) => {
      shader.vertexShader += '// new';
    });

    expect(compile(material)).toBe('void main() {}// new');
  });

  it('patchMaterial_onTwoMaterials_givesMatchingKeysOnlyToMatchingEdits', () => {
    const [a, b, c] = [0, 1, 2].map(() => new THREE.MeshStandardMaterial());
    const noop: ShaderPatch = () => undefined;
    patchMaterial(a, 'detail:brick', noop);
    patchMaterial(b, 'detail:brick', noop);
    patchMaterial(c, 'detail:stone', noop);

    expect(a.customProgramCacheKey()).toBe(b.customProgramCacheKey());
    expect(a.customProgramCacheKey()).not.toBe(c.customProgramCacheKey());
  });

  it('patchMaterial_onAnUntouchedMaterial_reportsNoEdits', () => {
    expect(patchesOn(new THREE.MeshStandardMaterial())).toEqual([]);
  });
});

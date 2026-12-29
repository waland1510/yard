import * as THREE from 'three';
import { fountainSpray } from './fountain-spray';

const JET = { count: 6, start: 0.4, end: 2, y: 1.2, landing: 0.5, lift: 0.9 };

function drops() {
  const group = new THREE.Group();
  const tick = fountainSpray(group, [JET], { quality: 'low' });
  const { position } = (group.children[0] as THREE.Points<THREE.BufferGeometry>).geometry.attributes;
  return { tick, at: () => Array.from(position.array) };
}

it('fountainSpray_onHigh_leavesTheMovementToTheShader', () => {
  const group = new THREE.Group();
  const tick = fountainSpray(group, [JET], { quality: 'high' });
  const jets = group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  const before = Array.from(jets.geometry.attributes.position.array);
  tick(7.3);
  expect(Array.from(jets.geometry.attributes.position.array)).toEqual(before);
  expect(jets.material.uniforms.time.value).toBeCloseTo(7.3);
});

it('fountainSpray_onLow_movesItsDropsAlongTheirArcs', () => {
  const [one, two] = [drops(), drops()];
  let before: number[] = [];
  for (const time of [0, 0.4, 7.3]) {
    one.tick(time);
    two.tick(time);
    const at = one.at();
    expect(at).toEqual(two.at());
    expect(at).not.toEqual(before);
    before = at;
    const heights = at.filter((_, i) => i % 3 === 1);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(JET.landing - 1e-4);
    expect(Math.max(...heights)).toBeLessThanOrEqual(JET.y + JET.lift + 1e-4);
  }
});

it('fountainSpray_onLow_drawsDropsAndNoSquares', () => {
  const group = new THREE.Group();
  fountainSpray(group, [JET], { quality: 'low' });
  const { material } = group.children[0] as THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  const { vertexShader, fragmentShader } = THREE.ShaderLib.points;
  const shader = { vertexShader, fragmentShader, uniforms: {} } as THREE.WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
  expect(shader.fragmentShader).toMatch(/gl_PointCoord[\s\S]*diffuseColor\.a\*=drop/);
});

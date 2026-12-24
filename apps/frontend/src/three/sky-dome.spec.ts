import * as THREE from 'three';
import { atmosphereNamed } from './atmospheres';
import { createSkyDome } from './sky-dome';
import { skyPalette } from './sky-palette';

function dressed(name: string) {
  const sky = createSkyDome({} as THREE.WebGLRenderer);
  const atmosphere = atmosphereNamed(name);
  sky.dress(atmosphere, skyPalette(atmosphere));
  const { material, geometry } = sky.dome;
  if (!(material instanceof THREE.ShaderMaterial)) throw new Error('the sky has no shader');
  return { sky, material, geometry };
}

it('skyDome_dress_drawsTheSunOnlyWhereNoLandmarkHangsOne', () => {
  expect(dressed('kensington').material.uniforms.disc.value).toBe(1);
  expect(dressed('st-pauls').material.uniforms.disc.value).toBe(0);
});

it('skyDome_dispose_freesItsGeometryMaterialAndTextures', () => {
  const { sky, material, geometry } = dressed('city');
  const { ramp, cloudNoise, roofs } = material.uniforms;
  const held = [material, geometry, ramp.value, cloudNoise.value, roofs.value];
  const freed = vi.fn();
  for (const thing of held) thing.addEventListener('dispose', freed);
  sky.dispose();
  expect(freed).toHaveBeenCalledTimes(held.length);
});

it('skyDome_overAStreet_isDrawnLastAndNeverInFrontOfIt', () => {
  const { sky, material } = dressed('city');
  expect(sky.dome.renderOrder).toBeGreaterThan(100);
  expect(material.vertexShader).toContain('at.xyww');
  expect(material.depthWrite).toBe(false);
});

it('skyDome_roofsInTheFog_areDrawnOverTheStreetAndUnderTheSky', () => {
  const { sky } = dressed('westminster');
  const [veils] = sky.dome.children;
  if (!(veils instanceof THREE.Mesh)) throw new Error('nothing carries the roofs into the fog');
  expect(veils.renderOrder).toBeGreaterThan(100);
  expect(veils.renderOrder).toBeLessThan(sky.dome.renderOrder);
  expect(veils.material).toMatchObject({ depthTest: true, depthWrite: false, transparent: false });
  const freed = vi.fn();
  for (const held of [veils.geometry, veils.material]) held.addEventListener('dispose', freed);
  sky.dispose();
  expect(freed).toHaveBeenCalledTimes(2);
});

it('skyDome_stars_hangAboveTheRoofs', () => {
  const { position } = createSkyDome({} as THREE.WebGLRenderer).stars.geometry.attributes;
  expect(position.count).toBeGreaterThan(300);
  for (let i = 0; i < position.count; i++) {
    const star = new THREE.Vector3().fromBufferAttribute(position, i);
    expect(star.length()).toBeCloseTo(1, 5);
    expect(star.y).toBeGreaterThan(0.08);
  }
});

it('skyDome_pictureForThePlainTier_leavesTheStarsToThePoints', () => {
  const { sky, material } = dressed('westminster');
  const strength = material.uniforms.stars.value;
  let painted = -1;
  vi.spyOn(THREE.CubeCamera.prototype, 'update').mockImplementation(() => {
    painted = material.uniforms.stars.value;
  });
  const picture = sky.picture();
  expect(painted).toBe(0);
  expect(material.uniforms.stars.value).toBe(strength);
  expect(strength).toBeGreaterThan(0);
  const { material: points } = sky.stars;
  if (!(points instanceof THREE.ShaderMaterial)) throw new Error('the stars have no shader');
  expect(points.uniforms.still.value).toBe(picture);
});

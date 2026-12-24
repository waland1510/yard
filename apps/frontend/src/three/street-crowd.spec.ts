import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { streetCrowd } from './street-crowd';

function commuters(count: number) {
  const group = new THREE.Group();
  const tick = streetCrowd(group, {
    seed: 67,
    count,
    quality: 'high',
    umbrellas: true,
    path: (_, lane) => ({ depth: 12 + lane, slope: 0 }),
  });
  return { group, tick, part: (name: string) => group.getObjectByName(name) as THREE.InstancedMesh };
}

describe('landmark commuters', () => {
  it('keeps the number of batches fixed as more people join the street', () => {
    const busy = commuters(78);
    expect(busy.group.children).toHaveLength(commuters(12).group.children.length);
    expect(busy.group.children.every((mesh) => mesh instanceof THREE.InstancedMesh)).toBe(true);
    expect(busy.part('crowd-faces').count).toBe(78);
    expect(busy.part('commuter-umbrellas').count).toBe(78);
  });

  it('animates detailed faces and keeps coat shadows on the moving figures', () => {
    const { part, tick } = commuters(12);
    const faces = part('crowd-faces');
    const coats = part('night-crowd');
    const before = faces.instanceMatrix.array.slice();
    tick(1);
    expect(faces.instanceMatrix.array).not.toEqual(before);
    expect(new Set(faces.geometry.getAttribute('color').array).size).toBeGreaterThan(1);
    expect(faces.receiveShadow).toBe(true);
    expect(coats.castShadow).toBe(true);
    expect(coats.receiveShadow).toBe(true);
  });

  it('fades pavement shadows to a clear edge without occluding other transparent surfaces', () => {
    const shade = commuters(12).part('crowd-contact');
    expect(shade.material).toMatchObject({ vertexColors: true, transparent: true, depthWrite: false });
    const colours = shade.geometry.getAttribute('color');
    const alpha = Array.from({ length: colours.count }, (_, i) => colours.getW(i));
    expect(alpha[0]).toBe(1);
    expect(alpha.at(-1)).toBeCloseTo(0);
    expect(alpha.some((value) => value > 0 && value < 1)).toBe(true);
  });
});

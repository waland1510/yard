import * as THREE from 'three';
import { figureHead } from './figure-heads';
import type { Grain } from './figure-sculpt';
import { type Haircut, type Hat, hairUnder, SHAPES } from './street-puppet-shapes';

const GRAINS: readonly Grain[] = ['near', 'far'];
const CUTS: readonly Haircut[] = ['crop', 'bob', 'long', 'bun', 'tail', 'curls'];
const HATS: readonly Hat[] = ['bowler', 'brim', 'beanie', 'cap', 'wizard', 'helmet'];
const WORN = 1.06;

const WAYS = Array.from({ length: 1400 }, (_, i) => {
  const up = -0.75 + (i / 1400) * 1.74;
  const turn = i * 2.39996;
  const wide = Math.sqrt(1 - Math.min(1, up) ** 2);
  return new THREE.Vector3(Math.sin(turn) * wide, Math.min(1, up), Math.cos(turn) * wide);
});

function outline(geometry: THREE.BufferGeometry, size = 1) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  mesh.scale.setScalar(size);
  mesh.updateMatrixWorld();
  const ray = new THREE.Raycaster();
  return WAYS.map((way) => {
    ray.set(new THREE.Vector3(0, 0.1, 0), way);
    return (
      ray
        .intersectObject(mesh)
        .filter(({ face }) => !face || face.normal.y > -0.6)
        .pop() ?? null
    );
  });
}

const isEar = ({ x, y }: THREE.Vector3) => Math.abs(x) > 0.076 && y > 0.03 && y < 0.105;

describe.each(GRAINS)('people drawn %s', (grain) => {
  it.each([...CUTS, 'hood', 'cowl'] as const)('head_under_%s_showsNoScalp', (cover) => {
    const [skull, over] = [outline(figureHead(grain)), outline(SHAPES[cover](grain))];
    const bare = skull.map((skin, i) => {
      const lock = over[i];
      return skin && lock && !isEar(skin.point) ? skin.distance - lock.distance : 0;
    });
    expect(Math.max(...bare)).toBeLessThan(0.0025);
  });

  it.each(HATS.flatMap((hat) => CUTS.map((cut) => [hat, cut] as const)))('hat_%sOver_%s_letsNoHairOut', (hat, cut) => {
    const [felt, hair] = [outline(SHAPES[hat](grain), WORN), outline(hairUnder(hat, cut).model(grain))];
    const out = hair.map((lock, i) => {
      const over = felt[i];
      return lock && over ? lock.distance - over.distance : 0;
    });
    expect(Math.max(...out)).toBeLessThan(0.002);
  });
});

import * as THREE from 'three';
import { paperLantern } from './paper-lanterns';
import { StreetKit } from './street-kit';

function lowest(fine: boolean, reach: 'near' | 'middle') {
  const kit = new StreetKit(fine);
  paperLantern(kit, [0, 3, 0], 0.3, reach);
  const box = new THREE.Box3();
  for (const batch of kit.layers.values()) {
    const position = batch.geometry().attributes.position as THREE.BufferAttribute;
    box.union(new THREE.Box3().setFromBufferAttribute(position));
  }
  return box.min.y;
}

it.each(['near', 'middle'] as const)('paperLantern_%s_keepsItsTasselOnAPhone', (reach) => {
  expect(lowest(false, reach)).toBeCloseTo(lowest(true, reach), 2);
});

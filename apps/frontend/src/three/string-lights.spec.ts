// @vitest-environment jsdom
import * as THREE from 'three';
import { type Layer, StreetKit } from './street-kit';
import { stringLamp } from './string-lights';

const WIRE = 5;

function hung(close: boolean, drop: number) {
  const kit = new StreetKit(true);
  stringLamp(kit, close, [0, WIRE, 0], { colour: 0xffd08a, drop });
  const reach = (layer: Layer) => {
    const at = kit.layers.get(layer)?.geometry().attributes.position;
    return at ? new THREE.Box3().setFromBufferAttribute(at as THREE.BufferAttribute) : null;
  };
  return { lamp: reach('glow'), cord: reach('trim') };
}

it.each([true, false])('stringLamp_hungLowerWithClose=%s_isTiedToTheWire', (close) => {
  const { lamp, cord } = hung(close, 0.3);
  expect(cord?.max.y).toBeCloseTo(WIRE, 1);
  expect(cord?.min.y).toBeLessThan((lamp?.max.y ?? 0) + 0.02);
  expect(lamp?.max.y).toBeLessThan(WIRE - 0.25);
});

// @vitest-environment jsdom
import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { installFakeCanvas } from '../test/fake-canvas';
import { londonWindows } from './vehicle-windows';

afterEach(() => vi.restoreAllMocks());

it('shares the lit cabin across buses and shows different seats through neighbouring panes', () => {
  installFakeCanvas();
  const group = new THREE.Group();
  const pane = londonWindows(group, 'bus');
  const origin = new THREE.Vector3();
  pane(1, 1, origin, 0);
  pane(1, 1, origin, 0);
  londonWindows(group, 'bus')(2, 1, origin, 0);
  londonWindows(group, 'taxi')(2, 1, origin, 0);
  const [left, right, rear, cab] = group.children as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>[];
  expect(left.material).toBe(right.material);
  expect(left.material.emissiveMap).toBeInstanceOf(THREE.Texture);
  expect(rear.material.emissiveMap).toBe(left.material.emissiveMap);
  expect(cab.material.emissiveMap).not.toBe(left.material.emissiveMap);
  expect(left.geometry.attributes.uv.array).not.toEqual(right.geometry.attributes.uv.array);
});

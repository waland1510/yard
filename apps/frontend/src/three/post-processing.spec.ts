import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { installMatchMedia } from '../test/match-media';
import { ContactShadows } from './contact-shadows';
import { createPostProcessing } from './post-processing';
import { StreetBloom } from './street-bloom';

function stage(width = 1440, height = 900) {
  const live = new Set<THREE.WebGLRenderTarget>();
  const passes: (THREE.WebGLRenderTarget | null)[] = [];
  let bound: THREE.WebGLRenderTarget | null = null;
  const renderer = {
    getDrawingBufferSize: (size: THREE.Vector2) => size.set(width, height),
    setRenderTarget: (target: THREE.WebGLRenderTarget | null) => {
      bound = target;
      if (!target || live.has(target)) return;
      live.add(target);
      target.addEventListener('dispose', () => live.delete(target));
    },
    render: () => passes.push(bound),
  } as unknown as THREE.WebGLRenderer;
  return { renderer, live, passes };
}

beforeEach(() => installMatchMedia());

it('postProcessing_lowTier_drawsTheStreetAndOneFullPass', () => {
  const { renderer, passes, live } = stage();
  const post = createPostProcessing(renderer, new THREE.Scene(), new THREE.PerspectiveCamera(), 'low');
  post.resize();
  post.render();
  expect(passes).toHaveLength(2);
  expect([...live].every(({ samples, depthTexture }) => samples === 0 && depthTexture === null)).toBe(true);
  post.dispose();
  expect(live.size).toBe(0);
});

it('postProcessing_highTier_drawsTheStreetOnceAndFreesEveryTarget', () => {
  const { renderer, passes, live } = stage();
  const post = createPostProcessing(renderer, new THREE.Scene(), new THREE.PerspectiveCamera(), 'high');
  post.resize();
  post.render();
  const full = [...live].filter(({ width }) => width === 1440);
  expect(full).toHaveLength(1);
  expect(passes.filter((target) => target === full[0])).toHaveLength(1);
  const before = [...live];
  post.setQuality('low');
  expect(before.filter((target) => live.has(target))).toEqual([]);
  post.dispose();
  expect(live.size).toBe(0);
});

it('postProcessing_compile_preparesEveryPassTheWayItIsDrawn', () => {
  const { renderer } = stage();
  const compiled: THREE.Mesh[] = [];
  renderer.compile = (root) => {
    root.traverse((part) => part instanceof THREE.Mesh && compiled.push(part));
    return new Set();
  };
  const passes = createPostProcessing(renderer, new THREE.Scene(), new THREE.PerspectiveCamera(), 'high').compile();
  expect(passes.length).toBeGreaterThan(3);
  expect(compiled.map(({ material }) => material)).toEqual(passes);
  expect(compiled.every(({ geometry }) => geometry.hasAttribute('position'))).toBe(true);
});

it.each([
  [1440, 900],
  [2880, 1800],
  [390, 844],
])('contactShadows_%ix%i_workAtHalfSizeOrLess', (width, height) => {
  const { renderer, live } = stage();
  const contact = new ContactShadows(new THREE.DepthTexture(1, 1), new THREE.PerspectiveCamera());
  contact.setSize(width, height);
  contact.cast(renderer, new FullScreenQuad());
  for (const target of live) {
    expect(target.width).toBeLessThanOrEqual(width / 2 + 1);
    expect(target.width * target.height).toBeLessThan(340_000);
    expect(target.width / target.height).toBeCloseTo(width / height, 1);
  }
  contact.dispose();
  expect(live.size).toBe(0);
});

it('streetBloom_glow_endsInTheTextureItOffersAndFreesEveryLevel', () => {
  const { renderer, passes, live } = stage();
  const bloom = new StreetBloom();
  bloom.setSize(1440, 900);
  bloom.glow(renderer, new FullScreenQuad(), new THREE.WebGLRenderTarget(1440, 900));
  expect(passes.at(-1)?.texture).toBe(bloom.texture);
  bloom.dispose();
  expect(live.size).toBe(0);
});

import { landmarkScene } from '../core/map-data';
import { getActiveDirections } from '../game/connections';
import { buildIntersection } from './intersection';
import { LANDMARKS } from './landmarks';
import type { QualityTier } from './post-processing';
import { createWorld } from './world';

/** Each briefing is a live establishing shot. These streets have no link to the game's hidden positions. */
export function midnightScene(
  canvas: HTMLCanvasElement,
  node: number,
  quality: QualityTier,
  still: boolean,
  ready: () => void
) {
  const landmark = landmarkScene(node);
  if (!landmark) return;
  const world = createWorld(canvas, { quality, reflections: quality === 'high' });
  const { camera, scene } = world;
  world.setPaused(true);
  world.setAtmosphere(landmark);
  const set = buildIntersection(scene, node, getActiveDirections(node), undefined, undefined, undefined, landmark, {
    quality,
    wet: quality === 'high',
  });
  const { yaw, pitch, height = 1.7 } = LANDMARKS[landmark].view;
  let disposed = false;
  let timer = 0;
  function frame(t: number) {
    const wide = camera.aspect > 1.12;
    const dolly = still ? 0 : Math.sin(t * 0.115 - 0.86);
    const slide = dolly * 0.8;
    const push = dolly * 1.12;
    camera.position.set(
      Math.cos(yaw) * slide - Math.sin(yaw) * push,
      height + 0.11 * dolly,
      -Math.sin(yaw) * slide - Math.cos(yaw) * push
    );
    camera.rotation.set(pitch - (wide ? 0 : 0.22), yaw + (wide ? 0.27 : 0) + dolly * 0.026, 0, 'YXZ');
    camera.fov = (wide ? 55 : 68) - dolly * 2;
    camera.updateProjectionMatrix();
    set.tick(still ? 6 : t + 4);
  }
  frame(0);
  const stop = world.addTick((_dt, t) => frame(t));
  function dispose() {
    if (disposed) return;
    disposed = true;
    window.clearTimeout(timer);
    stop();
    set.dispose();
    world.destroy();
    world.renderer.forceContextLoss();
  }
  async function prepare() {
    try {
      await world.prepare();
      if (disposed) return;
      world.setPaused(false);
      ready();
      if (still) timer = window.setTimeout(() => world.setPaused(true), 1600);
    } catch {
      dispose();
    }
  }
  void prepare();
  return dispose;
}

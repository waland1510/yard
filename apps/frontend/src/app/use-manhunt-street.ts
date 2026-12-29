import { type RefObject, useEffect, useRef } from 'react';
import { SIGNALS } from '../core/chase-pressure';
import { getNode } from '../core/map-data';
import type { ThemeName } from '../core/theme-registry';
import { getActiveDirections } from '../game/connections';
import { selectHunted, useManhuntStore } from '../stores/manhunt-store';
import { useRunnerStore } from '../stores/runner-store';
import { DIRECTION_FORWARD, type Direction } from '../three/intersection';
import { createPoliceLights, type PoliceLights } from '../three/police-lights';
import type { World } from '../three/world';

const LEVEL: Record<number, number> = { 1: 1, 2: 0.55 };
const SWEEP_MS = 10_000;
const LINGER = 0.3;
const CALM_SPIN = 0;
const SLOW_PACE = 0.18;
const SLOW_MS = 2400;

/** The road out of `node` that points most nearly at `target`. */
export function roadTowards(node: number, target: number): Direction | null {
  const here = getNode(node);
  const there = getNode(target);
  if (!here || !there) return null;
  const heading = ({ x, z }: { x: number; z: number }) => x * (there.x - here.x) + z * (there.y - here.y);
  const roads = [...getActiveDirections(node)];
  return roads.sort((a, b) => heading(DIRECTION_FORWARD[b]) - heading(DIRECTION_FORWARD[a]))[0] ?? null;
}

/** Brings the manhunt into the street: police lights on the walls, and time slowing at a close call. */
export function useManhuntStreet(worldRef: RefObject<World | null>, node: number | null, theme: ThemeName) {
  const lightsRef = useRef<PoliceLights | null>(null);
  const hunted = useRunnerStore(selectHunted);
  const danger = useManhuntStore((s) => s.danger);
  const alarms = useManhuntStore((s) => s.alarms);
  const closeCall = useManhuntStore((s) => s.closeCall);

  useEffect(() => {
    const world = worldRef.current;
    if (!world || !hunted) return;
    const { beam, flare } = SIGNALS[theme];
    const lights = createPoliceLights(world.scene, beam, theme === 'classic' ? beam : flare);
    lightsRef.current = lights;
    const steady = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stop = world.addTick((dt) => lights.tick(dt, steady ? CALM_SPIN : 1, world.daylight));
    return () => {
      stop();
      lights.dispose();
      lightsRef.current = null;
    };
  }, [worldRef, hunted, theme]);

  const stops = danger?.stops ?? null;
  const road = danger && node !== null ? roadTowards(node, danger.node) : null;
  useEffect(() => {
    const lights = lightsRef.current;
    if (!lights || stops === null || !road) return;
    const level = LEVEL[stops] ?? 1;
    lights.aim(road, level);
    const timer = window.setTimeout(() => lights.aim(road, stops === 1 ? level * LINGER : 0), SWEEP_MS);
    return () => {
      window.clearTimeout(timer);
      lights.aim(road, 0);
    };
  }, [stops, road, alarms, hunted, theme]);

  useEffect(() => {
    const world = worldRef.current;
    if (!world || !hunted || !closeCall || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    world.setPace(SLOW_PACE);
    const timer = window.setTimeout(() => world.setPace(1), SLOW_MS);
    return () => {
      window.clearTimeout(timer);
      world.setPace(1);
    };
  }, [worldRef, hunted, closeCall]);
}

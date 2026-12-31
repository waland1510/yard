import { type RefObject, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { wording } from '../i18n/wording';
import { entryOf, exitOf } from '../three/boarding';
import type { VehicleHandle } from '../three/vehicles';
import type { World } from '../three/world';

const { away } = wording().tour.walk;

const OUTSIDE = 0.6;
const IN_VIEW = 0.9;
const TOP_ROOM = 120;
const BOTTOM_ROOM = 110;

export interface Goal {
  vehicle: VehicleHandle;
  /** Whether the way leads into the vehicle or out of it. */
  way: 'in' | 'out';
}

interface WaypointProps {
  world: World;
  goal: RefObject<Goal | null>;
  touch: boolean;
  /** The vehicle that E would board. It has a sign of its own. */
  getAimed: () => VehicleHandle | null;
}

/** A gold sign over a vehicle's door, or at the edge of the screen on the side to turn to. */
export function Waypoint({ world, goal, getAimed, touch }: WaypointProps) {
  const markRef = useRef<HTMLDivElement>(null);
  const awayRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mark = markRef.current;
    const distance = awayRef.current;
    if (!mark || !distance) return;
    const { camera } = world;
    const [eyes, seen] = [new THREE.Vector3(), new THREE.Vector3()];
    let metres = -1;
    return world.addTick(() => {
      if (!goal.current) {
        mark.dataset.shown = 'false';
        return;
      }
      const { vehicle, way } = goal.current;
      camera.getWorldPosition(eyes);
      const door = way === 'in' ? entryOf(vehicle, eyes) : exitOf(vehicle);
      const gap = Math.hypot(door.x - eyes.x, door.z - eyes.z);
      mark.dataset.shown = String(way === 'in' ? touch || getAimed() !== vehicle : gap > OUTSIDE);

      if (Math.round(gap) !== metres) {
        metres = Math.round(gap);
        distance.textContent = away(metres);
      }
      const { innerWidth, innerHeight } = window;
      seen.copy(door).applyMatrix4(camera.matrixWorldInverse);
      const bearing = Math.atan2(seen.x, -seen.z);
      const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
      const aside = Math.abs(bearing) > half * IN_VIEW;
      mark.dataset.aside = aside ? (bearing < 0 ? 'left' : 'right') : '';
      seen.copy(door).project(camera);
      const projected = (seen.x * 0.5 + 0.5) * innerWidth;
      const x = aside ? (bearing < 0 ? 0 : innerWidth) : THREE.MathUtils.clamp(projected, 28, innerWidth - 28);
      // Keep the marker between the instructions and the thumb controls on a phone.
      const top = touch ? Math.min(190, innerHeight * 0.5) : TOP_ROOM;
      const bottom = touch ? Math.max(top, innerHeight - 240) : innerHeight - BOTTOM_ROOM;
      const y = aside ? innerHeight / 2 : THREE.MathUtils.clamp((-seen.y * 0.5 + 0.5) * innerHeight, top, bottom);
      mark.style.transform = `translate(${x}px, ${y}px)`;
    });
  }, [world, goal, getAimed, touch]);

  return (
    <div ref={markRef} className="waypoint" data-touch={touch} data-shown="false" aria-hidden="true">
      <div className="waypoint-sign">
        <i />
        <span ref={awayRef} />
      </div>
    </div>
  );
}

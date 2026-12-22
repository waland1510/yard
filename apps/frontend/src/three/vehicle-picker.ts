import * as THREE from 'three';
import type { VehicleHandle } from './vehicles';

/** A still camera needs no new answer, except now and then in case the street changed around it. */
const RECHECK_MS = 250;
/** Views open tilted up at the landmark with the vehicles low in the frame, so height counts for less. */
const VERTICAL_SHARE = 0.3;
const AHEAD = new THREE.Vector2(0, 0);

export interface VehiclePicker {
  /** The vehicle under a point of the screen, from -1 to 1 both ways. */
  at: (point: THREE.Vector2) => VehicleHandle | null;
  /** The vehicle in the middle of the view, or else the nearest to it within about `reach` radians. */
  ahead: (reach?: number) => VehicleHandle | null;
}

export function createVehiclePicker(
  camera: THREE.PerspectiveCamera,
  getVehicles: () => VehicleHandle[]
): VehiclePicker {
  const raycaster = new THREE.Raycaster();
  const hits: THREE.Intersection[] = [];
  const look = new THREE.Quaternion();
  const forward = new THREE.Vector3();
  const toward = new THREE.Vector3();
  let fleet: VehicleHandle[] | null = null;
  let targets: THREE.Mesh[] = [];
  let checkedAt = Number.NEGATIVE_INFINITY;
  let seen: VehicleHandle | null = null;

  function refresh(): boolean {
    const vehicles = getVehicles();
    if (vehicles === fleet) return false;
    fleet = vehicles;
    targets = vehicles.map(({ hitMesh }) => hitMesh);
    return true;
  }

  function at(point: THREE.Vector2): VehicleHandle | null {
    refresh();
    raycaster.setFromCamera(point, camera);
    hits.length = 0;
    raycaster.intersectObjects(targets, false, hits);
    const mesh = hits[0]?.object;
    return fleet?.find(({ hitMesh }) => hitMesh === mesh) ?? null;
  }

  function nearest(reach: number): VehicleHandle | null {
    camera.getWorldDirection(forward);
    const yaw = Math.atan2(forward.x, forward.z);
    const pitch = Math.asin(forward.y);
    const halfView = THREE.MathUtils.degToRad(camera.fov / 2);
    let best: VehicleHandle | null = null;
    let smallest = reach;
    for (const vehicle of fleet ?? []) {
      vehicle.hitMesh.getWorldPosition(toward).sub(camera.position).normalize();
      const below = Math.abs(Math.asin(toward.y) - pitch);
      const turn = Math.atan2(toward.x, toward.z) - yaw;
      const aside = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
      const distance = Math.hypot(aside, below * VERTICAL_SHARE);
      if (below < halfView && distance < smallest) {
        smallest = distance;
        best = vehicle;
      }
    }
    return best;
  }

  return {
    at,
    ahead: (reach = 0) => {
      const now = performance.now();
      const changed = refresh();
      if (!changed && look.equals(camera.quaternion) && now - checkedAt < RECHECK_MS) return seen;
      look.copy(camera.quaternion);
      checkedAt = now;
      seen = at(AHEAD) ?? (reach > 0 ? nearest(reach) : null);
      return seen;
    },
  };
}

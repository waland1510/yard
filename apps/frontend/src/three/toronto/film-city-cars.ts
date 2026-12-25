import * as THREE from 'three';
import { modelled } from '../modelled';
import { RIVER, RIVER_HALF_WIDTH } from '../night-river';
import { cityPosition } from '../night-scale';
import { lit } from '../street-kit';
import { CAR_LINES } from './film-city-map';
import { CAR_RED, CREAM, DARK } from './pieces';

const STEP = 0.2;
const LENGTH = 0.72;
const PACE = 0.55;
const LANE = -0.066;
const [ROAD, DECK] = [0.055, 0.165];
const HEADWAYS = [0, 0.95, 17];

const body = () =>
  modelled((kit) => {
    const [w, half] = [0.115, LENGTH / 2];
    kit.slab('solid', DARK, [0, 0.014, 0], [w * 0.86, 0.028, LENGTH * 0.94]);
    kit.slab('solid', lit(CAR_RED, 0.75), [0, 0.055, 0], [w, 0.06, LENGTH]);
    kit.slab('solid', lit(CREAM, 0.5), [0, 0.112, 0], [w, 0.056, LENGTH * 0.99]);
    kit.slab('solid', lit(CAR_RED, 0.6), [0, 0.146, 0], [w * 0.96, 0.014, LENGTH * 0.98]);
    for (const side of [-1, 1])
      for (let i = 0; i < 8; i++)
        kit.slab(
          'solid',
          lit(0xffd79a, 1.7),
          [side * (w / 2 + 0.001), 0.113, (i - 3.5) * 0.084],
          [0.003, 0.034, 0.062]
        );
    for (const end of [-1, 1]) {
      kit.slab('solid', lit(0xffe2ac, 1.5), [0, 0.112, end * (half + 0.001)], [w * 0.8, 0.036, 0.003]);
      kit.ball('solid', lit(0xfff2d0, 3), [0, 0.05, end * (half + 0.004)], [0.014, 0.014, 0.006]);
    }
    kit.rod('solid', DARK, [0, 0.15, -half * 0.3], [0, 0.23, -half * 0.8], 0.004);
  });

interface Track {
  points: readonly THREE.Vector3[];
  length: number;
}

function track(stops: readonly number[], bridges: boolean): Track {
  const water = RIVER.getSpacedPoints(400);
  const curve = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 1; i < stops.length; i++)
    curve.add(new THREE.LineCurve3(cityPosition(stops[i - 1]), cityPosition(stops[i])));
  const length = curve.getLength();
  const points = curve.getSpacedPoints(Math.round(length / STEP));
  const overWater = (at: THREE.Vector3) =>
    water.some(({ x, z }) => Math.hypot(at.x - x, at.z - z) < RIVER_HALF_WIDTH + 0.4);
  for (const at of points) at.y = bridges && overWater(at) ? DECK : ROAD;
  return { points, length };
}

export function buildStreetcars(group: THREE.Group, bridges: boolean) {
  const tracks = CAR_LINES.map((stops) => track(stops, bridges));
  const cars = tracks.flatMap((line, i) => HEADWAYS.map((behind) => ({ line, from: i * 11 - behind })));
  const fleet = new THREE.InstancedMesh(body(), new THREE.MeshBasicMaterial({ vertexColors: true }), cars.length);
  fleet.name = 'streetcars';
  fleet.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fleet.frustumCulled = false;
  group.add(fleet);
  const pose = new THREE.Object3D();
  const [nose, tail] = [new THREE.Vector3(), new THREE.Vector3()];
  const on = ({ points, length }: Track, along: number, to: THREE.Vector3) => {
    const place = (THREE.MathUtils.clamp(along, 0, length) / length) * (points.length - 1);
    const before = Math.min(points.length - 2, Math.floor(place));
    return to.lerpVectors(points[before], points[before + 1], place - before);
  };
  return (t: number) => {
    cars.forEach(({ line, from }, i) => {
      const trip = THREE.MathUtils.euclideanModulo(t * PACE + from, line.length * 2);
      const way = trip < line.length ? 1 : -1;
      const along = way > 0 ? trip : line.length * 2 - trip;
      const middle = THREE.MathUtils.clamp(along, LENGTH / 2, line.length - LENGTH / 2);
      on(line, middle + (way * LENGTH) / 2, nose);
      on(line, middle - (way * LENGTH) / 2, tail);
      pose.position.lerpVectors(tail, nose, 0.5);
      pose.rotation.set(0, Math.atan2(nose.x - tail.x, nose.z - tail.z), 0);
      pose.translateX(LANE);
      pose.updateMatrix();
      fleet.setMatrixAt(i, pose.matrix);
    });
    fleet.instanceMatrix.needsUpdate = true;
  };
}

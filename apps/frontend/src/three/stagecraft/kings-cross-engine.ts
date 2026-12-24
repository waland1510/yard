import * as THREE from 'three';
import { smooth } from '../figure-sculpt';
import { steamEngine } from '../steam-engine';
import { StreetKit } from '../street-kit';

/** The left hall of the station: a half circle on its spring line, filled by a picture. */
export const HALL = { x: -8.2, spring: 4.7, reach: 6.05 };
export const WALL = -28;
export const TRACK = 4.95;
/** Middle of the hole the engine comes through, above the spring line. */
export const BREACH = 2.95;

const SIZE = 1.15;
const NOSE = WALL + 6.2;
const HIDDEN = -8.4;

type Livery = Parameters<typeof steamEngine>[1];

/** Its uvs are metres from the middle of the spring line. */
export function hallPicture(fine: boolean, material: THREE.Material) {
  const { reach, spring, x } = HALL;
  const shape = new THREE.Shape();
  shape.moveTo(-reach, -0.4);
  shape.lineTo(reach, -0.4);
  shape.lineTo(reach, 0);
  shape.absarc(0, 0, reach, 0, Math.PI, false);
  shape.closePath();
  const picture = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), material);
  picture.position.set(x, spring, fine ? WALL - 0.7 : WALL + 0.12);
  return picture;
}

/** How far the engine has come, from 0 in the dark to 1 at the buffers. */
export const arrived = (visitSeconds = 99) => smooth(0.5, 3.4, visitSeconds);

/** An engine that comes through the wall when somebody arrives, and stands there out of breath. */
export function engine(group: THREE.Group, fine: boolean, livery: Livery, dress?: (kit: StreetKit) => void) {
  const kit = new StreetKit(fine);
  kit.layers.set('trim', kit.layer('solid'));
  if (!fine) kit.layers.set('glow', kit.layer('solid'));
  steamEngine(kit, livery);
  dress?.(kit);
  const iron = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15 });
  iron.userData.surface = 'none';
  const whole = new THREE.Group();
  whole.name = 'engine';
  whole.add(new THREE.Mesh(kit.layer('solid').geometry(), iron));
  if (fine)
    whole.add(new THREE.Mesh(kit.layer('glow').geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })));
  whole.scale.setScalar(SIZE);
  group.add(whole);
  return (t: number, visitSeconds?: number) => {
    const here = arrived(visitSeconds);
    whole.position.set(
      HALL.x,
      TRACK + 0.012 * Math.sin(t * 9) + 0.02 * Math.sin(t * 2.3),
      NOSE + HIDDEN * (1 - here) + 0.07 * Math.sin(t * 1.15)
    );
  };
}

export const FUNNEL = [HALL.x, TRACK + 4.5 * SIZE, NOSE - 1.05 * SIZE] as const;

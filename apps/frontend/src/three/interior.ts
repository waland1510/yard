import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CloseUp } from './close-up';
import { atOnce, type Steps } from './in-turns';
import { markShared } from './mesh-flags';
import { glowMesh, looseParts, TubeKit, type TubeLight, tubeMesh, tubePrints } from './tube-light';
import { type Room, vehicleNight } from './vehicle-kit';

interface Part {
  light: () => TubeLight;
  outside?: readonly number[];
  daylight?: number;
  build: (kit: TubeKit, fine: boolean) => void;
  prints?: () => THREE.BufferGeometry[];
}

interface Stirring {
  parts: number;
  start: (poses: readonly THREE.Matrix4[], lights: readonly TubeLight[]) => (seconds: number, metres: number) => void;
}

export interface Interior {
  key: string;
  reach: number;
  print?: { picture: () => THREE.Texture; gloss: number };
  parts: readonly Part[];
  /** With it, all shapes and prints in `parts` need the attribute of `loose` or `loosely`. */
  stir?: Stirring;
}

export interface Carriage {
  interior: Interior;
  room: Room;
}

interface Shapes {
  solid: THREE.BufferGeometry;
  shining: THREE.BufferGeometry;
  prints: THREE.BufferGeometry | null;
}

const built = new Map<string, Shapes[]>();
const underWay = new Map<string, Shapes[]>();

const nameOf = ({ key }: Interior, fine: boolean) => `${key}-${fine ? 'fine' : 'plain'}`;

function shapesOfPart({ build, prints }: Part, fine: boolean): Shapes {
  const kit = new TubeKit(fine);
  build(kit, fine);
  const [solid, shining] = kit.geometries();
  const sheets = prints?.() ?? [];
  const joined = sheets.length > 0 ? mergeGeometries(sheets) : null;
  for (const sheet of sheets) sheet.dispose();
  for (const shape of [solid, shining, joined]) if (shape) markShared(shape);
  return { solid, shining, prints: joined };
}

function shapesOf(interior: Interior, fine: boolean): Shapes[] {
  atOnce(shapedAhead(interior, fine));
  return built.get(nameOf(interior, fine)) ?? [];
}

export function* shapedAhead(interior: Interior, fine: boolean): Steps<void> {
  const id = nameOf(interior, fine);
  while (!built.has(id)) {
    const made = underWay.get(id) ?? [];
    const next = interior.parts[made.length];
    if (next) {
      underWay.set(id, made);
      made.push(shapesOfPart(next, fine));
      yield;
    } else {
      underWay.delete(id);
      built.set(id, made);
    }
  }
}

export interface Furnished {
  inside: CloseUp;
  roll: (metres: number) => void;
}

export function furnished(interior: Interior, fine: boolean, instead?: THREE.Object3D): Furnished {
  const { reach, print, parts, stir } = interior;
  const lights = parts.map(({ light, outside = [], daylight }) => {
    const lit = light();
    return { lit, outside, first: lit.rowAt.value.map(({ w }) => w), dark: lit.dim.value.clone(), daylight };
  });
  const [spot, bright] = [new THREE.Vector3(), new THREE.Color()];
  const loose = stir && looseParts(stir.parts);
  const move =
    loose &&
    stir.start(
      loose.poses.value,
      lights.map(({ lit }) => lit)
    );
  let rolled = 0;

  function stirred() {
    const now = performance.now() / 1000;
    if (!loose || now - loose.seconds.value < 0.004) return;
    loose.seconds.value = now;
    move?.(now, rolled);
  }

  const inside = new CloseUp(
    reach,
    () =>
      shapesOf(interior, fine).flatMap(({ solid, shining, prints }, i) => {
        const { lit, dark, daylight } = lights[i];
        const walls = tubeMesh(solid, lit, loose);
        walls.onBeforeRender = (_, __, camera) => {
          stirred();
          lit.eye.value.copy(walls.worldToLocal(spot.setFromMatrixPosition(camera.matrixWorld)));
          if (daylight !== undefined)
            lit.dim.value.copy(dark).lerp(bright.set(daylight), 1 - THREE.MathUtils.clamp(vehicleNight.value, 0, 1));
        };
        const made: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = [walls, glowMesh(shining, loose)];
        if (prints && print) made.push(tubePrints(print.picture(), prints, lit, print.gloss, loose));
        for (const { material } of made) Object.assign(material, { fog: false });
        return made;
      }),
    instead,
    () => shapedAhead(interior, fine)
  );
  return {
    inside,
    roll(metres) {
      rolled = metres;
      for (const { lit, outside, first } of lights)
        for (const row of outside) lit.rowAt.value[row].w = first[row] - metres;
    },
  };
}

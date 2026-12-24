import * as THREE from 'three';
import { smooth } from '../figure-sculpt';
import type { Stage } from '../world-set';
import type { Flamingo } from './trafalgar-square-flamingos';

const WHITES = 14;
const WIDE = 1.12;
const [NEAR, FAR] = [-5.35, -9.15];
const FLOOR = 0.085;
const SHARPS = [0, 1, 3, 4, 5];
const TINTS = [0xff4fa0, 0xffb02e, 0x2fd0a8, 0xa06bff, 0x38b6f0].map((colour) => new THREE.Color(colour));
/** White keys, one to a beat. A rest holds the bird where it stands. */
const TUNE = [3, 5, 7, 7, 8, 7, 5, 3, 4, 6, 6, 5, 4, 2, 3, 3, 5, 7, 9, 10, 9, 7, 8, 6, 7, 5, 6, 4, 5, 3, 2, 2];
const BEAT = 0.62;

const place = (key: number) => (key - (WHITES - 1) / 2) * WIDE;

/** A keyboard in the pavement, and a flamingo that plays it with its feet. */
export function piano({ group, fine, onTick }: Stage, player: Flamingo) {
  const ivory = new THREE.MeshStandardMaterial({ roughness: 0.22, envMapIntensity: 1.2 });
  ivory.userData.surface = 'none';
  const sharps = Array.from({ length: WHITES - 1 }, (_, i) => i).filter((i) => SHARPS.includes(i % 7));
  const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), ivory, WHITES + sharps.length + 1);
  keys.name = 'piano-keys';
  keys.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  keys.frustumCulled = false;
  keys.receiveShadow = fine;
  const spot = new THREE.Object3D();
  const lay = (slot: number, x: number, y: number, z: number, w: number, h: number, d: number) => {
    spot.position.set(x, y, z);
    spot.scale.set(w, h, d);
    spot.updateMatrix();
    keys.setMatrixAt(slot, spot.matrix);
  };
  const [middle, deep] = [(NEAR + FAR) / 2, NEAR - FAR];
  const frame = WHITES + sharps.length;
  lay(frame, 0, FLOOR - 0.045, middle - 0.1, WHITES * WIDE + 0.5, 0.05, deep + 0.5);
  keys.setColorAt(frame, new THREE.Color(0xf0408f));
  sharps.forEach((i, k) => {
    lay(WHITES + k, place(i) + WIDE / 2, FLOOR + 0.02, FAR + deep * 0.3, WIDE * 0.5, 0.06, deep * 0.6);
    keys.setColorAt(WHITES + k, new THREE.Color(0x7a2f86));
  });
  group.add(keys);
  const [plain, colour] = [new THREE.Color(0xfff4ee), new THREE.Color()];

  onTick((t) => {
    const beat = t / BEAT;
    const now = Math.floor(beat);
    const share = beat - now;
    const note = (i: number) => TUNE[((i % TUNE.length) + TUNE.length) % TUNE.length];
    for (let key = 0; key < WHITES; key++) {
      let ring = 0;
      let last = 0;
      for (let back = 0; back < 6; back++)
        if (note(now - back) === key && ring === 0) {
          ring = 1 - smooth(0.6, 6, share + back);
          last = now - back;
        }
      lay(key, place(key), FLOOR - 0.012 * ring, middle, WIDE - 0.05, 0.05, deep);
      const tint = TINTS[((last % TINTS.length) + TINTS.length) % TINTS.length];
      keys.setColorAt(key, colour.copy(plain).lerp(tint, ring));
    }
    keys.instanceMatrix.needsUpdate = true;
    if (keys.instanceColor) keys.instanceColor.needsUpdate = true;

    const [from, to] = [place(note(now)), place(note(now + 1))];
    const hop = smooth(0.42, 1, share);
    const air = Math.sin(hop * Math.PI);
    player.at[0] = from + (to - from) * hop;
    player.at[1] = FLOOR + 0.02 + air * (0.12 + 0.12 * Math.abs(to - from));
    player.at[2] = NEAR - 1.15 - 0.25 * Math.sin(now * 1.9 + hop);
    player.yaw = 0.75 * Math.sin(t * 0.23) + 0.5 * Math.sign(to - from) * hop;
    player.lean = 0.12 * Math.sin(beat * Math.PI * 2);
    player.dip = 0.14 + 0.12 * Math.sin(beat * Math.PI * 2 + 0.6);
  });
}

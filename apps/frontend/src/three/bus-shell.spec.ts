import * as THREE from 'three';
import { FRONT, REAR } from './bus-plan';
import { BUS_BODY } from './bus-shell';
import { busInterior } from './room-bus';
import { TubeKit } from './tube-light';

const FROM_AFAR = 6;
const ENDS = [
  ['front', FRONT + FROM_AFAR, -1],
  ['rear', REAR - FROM_AFAR, 1],
] as const;

function bodywork(): THREE.Mesh {
  const skin = BUS_BODY.skin({ x: [], y: [2.6, 3.1, 3.5], z: [], curve: 4 });
  return new THREE.Mesh(skin, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
}

function lining(fine: boolean): THREE.Mesh[] {
  return busInterior.parts.map(({ build }) => {
    const kit = new TubeKit(fine);
    build(kit, fine);
    return new THREE.Mesh(kit.geometries()[0], new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  });
}

describe('bus lining', () => {
  const body = bodywork();
  const across = Array.from({ length: 25 }, (_, i) => -1.2 + i * 0.1);
  const up = Array.from({ length: 24 }, (_, i) => 0.5 + i * 0.16);

  it.each([true, false])('busInterior_seenFromOutside_staysBehindTheBodywork (fine: %s)', (fine) => {
    const inside = lining(fine);
    const ray = new THREE.Raycaster();
    const out: string[] = [];
    for (const [end, from, way] of ENDS)
      for (const x of across)
        for (const y of up) {
          ray.set(new THREE.Vector3(x, y, from), new THREE.Vector3(0, 0, way));
          const [skin] = ray.intersectObject(body);
          const [found] = ray.intersectObjects(inside);
          const reach = skin?.distance ?? Number.POSITIVE_INFINITY;
          if (found && found.distance < reach - 0.002) out.push(`${end} ${x.toFixed(1)}, ${y.toFixed(2)}`);
        }
    expect(out).toEqual([]);
  });

  it('busInterior_fromTheTopDeck_leavesNoSlitUnderTheRoof', () => {
    const inside = lining(true);
    const ray = new THREE.Raycaster();
    const eye = new THREE.Vector3(0, 3.6, 1.5);
    const open: string[] = [];
    for (let turn = -25; turn <= 25; turn += 1)
      for (let lift = 4; lift <= 30; lift += 1) {
        const [yaw, pitch] = [THREE.MathUtils.degToRad(turn), THREE.MathUtils.degToRad(lift)];
        ray.set(
          eye,
          new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
        );
        if (ray.intersectObjects(inside).length === 0) open.push(`${turn}, ${lift}`);
      }
    expect(open).toEqual([]);
  });
});

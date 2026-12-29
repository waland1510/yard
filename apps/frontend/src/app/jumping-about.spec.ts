// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { roam, romp, wander } from '../test/on-foot';
import type { Footing } from '../three/footing';
import { atOnce } from '../three/in-turns';
import { createRoomFooting } from '../three/room-footing';
import type { Room } from '../three/vehicle-kit';
import { loadWorld } from '../three/worlds';
import { raiseStreet } from './street-works';

const WORLDS = ['classic', 'harry-potter', 'barbie', 'hunger-games', 'toronto'] as const;
const styles = { taxi: 'standard', bus: 'standard', underground: 'standard', river: 'standard' } as const;
const STOPS = [46, 115];
const [UPRIGHT, JUMP, SECONDS, WALKERS] = [1.7, 0.7, 30, 6];
const PACES = [0.1, 0.05];

beforeAll(async () => {
  installMatchMedia();
  installFakeCanvas();
  await Promise.all(WORLDS.map(loadWorld));
});

function street(theme: (typeof WORLDS)[number], nodeId: number) {
  const raised = atOnce(
    raiseStreet(new THREE.Scene(), { nodeId, theme, quality: 'low', river: true, time: null, styles })
  );
  const ground = raised.ground();
  while (!ground.ready) ground.survey(1000);
  return { ...raised, ground };
}

const floorsUnder = (footing: Footing, { x, y, z }: THREE.Vector3) =>
  [1.7, 1.3, 1.16, 1.05].flatMap((tall) => footing.floorAt(x, z, y - tall, 0.2) ?? []);

const isOver = ({ bounds: { min, max } }: Room, { x, z }: THREE.Vector3) =>
  x > min.x - 0.05 && x < max.x + 0.05 && z > min.z - 0.05 && z < max.z + 0.05;

describe.each(WORLDS)('jumping about in %s', (theme) => {
  it.each(STOPS)('everyRoom_ofStop%i_keepsTheHeadInAndLetsOneGoOn', (nodeId) => {
    const { vehicles, ground } = street(theme, nodeId);
    const troubles: string[] = [];
    for (const kind of ['taxi', 'bus', 'underground', 'river']) {
      const vehicle = vehicles.find((one) => one.kind === kind);
      if (!vehicle?.room) continue;
      const { group, room } = vehicle;
      const riding = createRoomFooting([...room.solids, ...(room.gates ?? [])], room.seats);
      const start = vehicle.entrance?.inside(new THREE.Vector3(3, UPRIGHT, 0)).at(-1) ?? new THREE.Vector3();
      const parked = group.localToWorld(start.clone());
      for (let seed = 1; seed <= WALKERS; seed++) {
        const eye = start.clone();
        const seen = romp(riding, eye, SECONDS, seed);
        const out = seen.find((at) => !isOver(room, at));
        if (out) troubles.push(`${group.name} riding ${seed}: out at ${out.toArray().map((v) => v.toFixed(2))}`);
        const goesOn = floorsUnder(riding, eye).some((floor) =>
          PACES.some((pace) =>
            roam(riding, eye.clone().setY(floor), pace).some(([x, z]) => Math.hypot(x - start.x, z - start.z) < 0.3)
          )
        );
        if (!goesOn) troubles.push(`${group.name} riding ${seed}: caught at ${eye.toArray().map((v) => v.toFixed(2))}`);

        const there = parked.clone();
        const over = romp(ground, there, SECONDS, seed + 50)
          .map((at) => group.worldToLocal(at))
          .find((at) => at.y > room.bounds.max.y + JUMP && isOver(room, at));
        if (over) troubles.push(`${group.name} parked ${seed}: over it at ${over.toArray().map((v) => v.toFixed(2))}`);
      }
    }
    expect(troubles).toEqual([]);
  });
});

it.each([157, 93])(
  'everyJump_inTheStreetOfStop%i_endsWhereOneGetsOutOfAgain',
  (nodeId) => {
    const { ground } = street('classic', nodeId);
    const crossing = new THREE.Vector3(0, UPRIGHT, 0);
    const onFoot = wander(ground, crossing.clone().setY(0));
    const getsBack = (eye: THREE.Vector3) =>
      onFoot(eye) !== null ||
      floorsUnder(ground, eye).some((floor) =>
        roam(ground, eye.clone().setY(floor)).some(([x, z]) => Math.hypot(x, z) < 0.3)
      );
    const caught: string[] = [];
    for (let seed = 1; seed <= 60; seed++) {
      const eye = crossing.clone();
      romp(ground, eye, SECONDS, seed);
      if (!getsBack(eye)) caught.push(`${seed}: at ${eye.toArray().map((v) => v.toFixed(2))}`);
    }
    expect(caught).toEqual([]);
  },
  60_000
);

import * as THREE from 'three';
import { block, type Entrance, type Room } from '../vehicle-kit';
import { leadAround } from './room-bodywork';
import { Doorman } from './room-doorman';
import { COCKPIT, ROADSTER, ROADSTER_DOOR, ROADSTER_FLOOR } from './room-roadster-plan';

const { rear: DOOR_REAR, front: DOOR_FRONT } = ROADSTER_DOOR;
const FLOOR = ROADSTER_FLOOR;
const [SIDE, WAIST] = [0.93, 0.95];
const LOW = -0.4;
const SWING = THREE.MathUtils.degToRad(66);
const LID = 1.42;

const DOORSTEP = new THREE.Vector3(1.75, 1.66, 0.1);
const SHUT = block(0.74, 0, DOOR_REAR - 0.04, 1.0, WAIST, DOOR_FRONT + 0.04);

const SOLIDS = [
  block(-0.75, LOW, COCKPIT.rear, 0.8, FLOOR, 0.62),
  // An unseen half step, because the floor is too high to be climbed at once.
  block(0.8, LOW, DOOR_REAR, 1.04, FLOOR / 2, DOOR_FRONT),
  block(0.8, LOW, -1.6, 2, 0, 1.2),
  block(0.69, LOW, -2.3, SIDE, WAIST, DOOR_REAR),
  block(0.69, LOW, DOOR_FRONT, SIDE, WAIST, 2.35),
  block(-SIDE, LOW, 0.44, SIDE, WAIST, 2.35),
  block(-SIDE, LOW, -2.3, SIDE, 1, COCKPIT.rear + 0.14),
  block(-SIDE, LOW, -2.3, -0.08, 1.5, 2.35),
];

const ROOM: Omit<Room, 'solids'> = {
  bounds: block(-0.3, LOW, -1.15, 1.35, 2.2, DOOR_FRONT + 0.06),
  seats: [block(-0.3, FLOOR, COCKPIT.rear, 0.8, LID, 0.62), block(0.8, 0, DOOR_REAR, 1.06, 1.62, DOOR_FRONT)],
  gates: [SHUT],
  gait: 'road',
};

const ENTRANCE: Entrance = {
  way: leadAround([-3.1, 3.1], 1.75, DOORSTEP),
  inside: () => [
    new THREE.Vector3(0.95, 1.5, 0.12),
    new THREE.Vector3(0.55, 1.36, 0.08),
    // 0.12 must match `OVER_HEAD` in stroll.ts, or the view shifts at the first step.
    new THREE.Vector3(0.33, LID - 0.12, -0.04),
  ],
  solids: [block(-SIDE, 0, -2.28, SIDE, 1.1, 2.32)],
};

export function roadsterDoor(hang: (leaf: THREE.Group) => void) {
  const hinge = new THREE.Vector3(ROADSTER.at('left', DOOR_FRONT, 0.7).x, 0, DOOR_FRONT);
  const hung = new THREE.Group();
  hung.position.copy(hinge);
  const leaf = new THREE.Group();
  leaf.position.copy(hinge).negate();
  hang(leaf);
  hung.add(leaf);

  const gate = SHUT.clone();
  const doorman = new Doorman(DOORSTEP, (open) => {
    hung.rotation.y = -SWING * open;
    if (open > 0.6) gate.makeEmpty();
    else gate.copy(SHUT);
  });
  doorman.add(hung);
  const entrance: Entrance = {
    ...ENTRANCE,
    open: () => {
      const from = doorman.opened;
      return (t) => doorman.hold(Math.max(from, t));
    },
  };
  const room: Room = { ...ROOM, solids: [...SOLIDS, gate], doors: (open) => doorman.hold(open) };
  return { entrance, room, doorman };
}

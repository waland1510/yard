import * as THREE from 'three';
import type { Vec } from '../figure-maths';
import { CONE, DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { flock } from '../stagecraft/camden-market-tools';
import type { StreetKit } from '../street-kit';
import { Mannequin } from '../street-mannequin';
import { type Prop, Puppets } from '../street-puppets';
import { castAs, type Stance, strike } from '../street-stance';
import type { Stage } from '../world-set';

const STALL = { x: 5.205, z: -12.663, rail: 0.98 } as const;

/** One and three quarter metres, nose along +z, balanced at the origin. */
function broom(kit: StreetKit) {
  kit.rod('solid', 0x7a4c2a, [0, 0, -0.35], [0, 0.02, 0.4], 0.024);
  kit.rod('solid', 0x7a4c2a, [0, 0.02, 0.4], [0, 0.075, 0.98], 0.021);
  kit.ball('solid', 0xd9a441, [0, 0.077, 0.99], [0.028, 0.028, 0.035]);
  kit.shape(CONE, 'solid', 0xa87a3c, [0, 0, -0.86], [0.15, 0.62, 0.13], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    const [dx, dy] = [Math.cos(angle) * 0.12, Math.sin(angle) * 0.1];
    kit.rod(
      'solid',
      i % 2 ? 0xc79a52 : 0x8f642e,
      [dx * 0.25, dy * 0.25, -0.36],
      [dx * 1.25, dy * 1.25, -0.92 - (i % 3) * 0.06],
      0.014
    );
  }
  for (const z of [-0.4, -0.52])
    kit.shape(
      DRUM,
      'solid',
      0x8a2430,
      [0, 0, z],
      [0.052 + (-0.4 - z) * 0.25, 0.035, 0.052 + (-0.4 - z) * 0.25],
      [Math.PI / 2, 0, 0]
    );
}

const LEAD: readonly (readonly [dx: number, height: number, dz: number, yaw: number])[] = [
  [-1.62, 1.3, 1.75, 0.75],
  [-0.95, 1.85, 2.1, 0.5],
  [-0.3, 1.25, 2.0, 0.35],
  [0.38, 1.8, 2.3, -0.25],
  [1.02, 1.3, 1.9, -0.55],
  [1.66, 1.9, 2.05, -0.85],
];

/** Tied to the rail of the stall like dogs outside a shop, and pulling just as hard. */
export function tetheredBrooms({ kit, group, fine, onTick }: Stage) {
  const { x, z, rail } = STALL;
  const leads = LEAD.slice(0, fine ? 6 : 5);
  kit.rod('solid', 0xb98d42, [x - 1.9, rail, z + 0.98], [x + 1.9, rail, z + 0.98], 0.035);
  for (const dx of [-1.9, 0, 1.9])
    kit.rod('solid', 0x5a3f2a, [x + dx, 0.079, z + 0.98], [x + dx, rail, z + 0.98], 0.04);
  for (let i = 0; i < 3; i++) {
    kit.shape(DRUM, 'solid', 0x5a3f2a, [x - 1.1 + i * 1.1, 0.92, z - 0.1], [0.21, 0.4, 0.21]);
    for (let k = 0; k < 5; k++) {
      const [lean, turn] = [0.12 + (k % 3) * 0.05, k * 1.3 + i];
      const foot = [x - 1.1 + i * 1.1, 1.05, z - 0.1] as const;
      kit.rod('solid', 0x7a4c2a, foot, [foot[0] + Math.cos(turn) * lean, 2.05, foot[2] + Math.sin(turn) * lean], 0.018);
    }
  }
  kit.light({ colour: 0xffc27a, intensity: 0.55, reach: 7, size: 1.4 }, [x, 1.9, z + 1.1]);

  const brooms = flock(group, 'tethered-brooms', leads.length, broom);
  const cords = flock(group, 'broom-leads', leads.length, (own) =>
    own.rod('solid', 0xd8c090, [0, 0, 0], [0, 1, 0], 0.009)
  );
  const up = new THREE.Vector3(0, 1, 0);
  const [from, to] = [new THREE.Vector3(), new THREE.Vector3()];
  const place = (each: THREE.Object3D, i: number, t: number) => {
    const [dx, height, dz, yaw] = leads[i];
    const tug = Math.max(0, Math.sin(t * 0.9 + i * 1.9)) ** 8;
    each.position.set(
      x + dx + 0.1 * Math.sin(t * 0.8 + i * 2),
      height + 0.09 * Math.sin(t * 1.3 + i) + 0.16 * tug,
      z + dz + 0.08 * Math.cos(t * 0.9 + i) + 0.18 * tug
    );
    each.rotation.set(
      -0.42 - 0.3 * tug + 0.1 * Math.sin(t * 1.7 + i),
      yaw + 0.2 * Math.sin(t * 0.7 + i),
      0.14 * Math.sin(t * 2.1 + i),
      'YXZ'
    );
  };
  const spot = new THREE.Object3D();
  onTick((t) => {
    brooms.pose((each, i) => place(each, i, t));
    cords.pose((each, i) => {
      place(spot, i, t);
      from.set(x + leads[i][0] * 0.92, rail, z + 0.98);
      to.copy(spot.position).sub(from);
      each.position.copy(from);
      each.scale.set(1, to.length(), 1);
      each.quaternion.setFromUnitVectors(up, to.normalize());
    });
  });
}

const BROOM: Prop = { name: 'learner-broom', model: () => modelled(broom) };
const PLATE: Prop = {
  name: 'learner-plate',
  model: () =>
    modelled((kit) => {
      kit.slab('solid', 0xffffff, [0, 0, 0], [0.24, 0.24, 0.012]);
      kit.slab('solid', 0xc42a30, [0.045, 0.01, -0.008], [0.045, 0.16, 0.012]);
      kit.slab('solid', 0xc42a30, [0, -0.05, -0.008], [0.135, 0.042, 0.012]);
      kit.slab('solid', 0xffffff, [0, 0, 0], [0.24, 0.24, 0.012]);
    }),
};

const LEARNER = castAs('woman', {
  cut: 'coat',
  coat: 0x7a2436,
  trim: 0xd9ab52,
  legs: 0x2a2236,
  shoes: 0x2a1a14,
  skin: 0xe4b896,
  hair: 0xb0552a,
  hairstyle: 'long',
  scarf: 0xd9ab52,
  hat: { kind: 'wizard', colour: 0x4a1c2e },
});

function astride(t: number): Stance {
  const fright = 0.5 + 0.5 * Math.sin(t * 0.9);
  return {
    hips: [0, 0.02, -0.12],
    pelvis: [0.12, 0, 0],
    chest: [0.3, 0, 0.06 * Math.sin(t * 1.9)],
    head: [-0.1, -0.35 + 0.4 * Math.sin(t * 0.8), 0],
    feet: [
      { at: [0.16, 0.42, 0.08 + 0.09 * Math.sin(t * 5)], toe: 0.5, pole: [0.4, 0.2, 1] },
      { at: [-0.16, 0.36, 0.02 - 0.09 * Math.sin(t * 5)], toe: 0.5, pole: [-0.4, 0.2, 1] },
    ],
    hands: [
      { at: [0.05, 0.98, 0.44], still: true, curl: 1.2 },
      { at: [-0.05, 0.96 + 0.05 * fright, 0.3], still: true, curl: 1.2 },
    ],
  };
}

const [LANE, SPEED, LOOP] = [-7.6, 1.9, 26];

/** Down the middle of the market, not quite in a straight line. */
export function learner({ london, fine, onTick }: Stage) {
  const puppets = new Puppets();
  const figure = new Mannequin(puppets, LEARNER);
  const mount = puppets.piece(BROOM, 0xffffff);
  const plate = puppets.piece(PLATE, 0xffffff);
  puppets.raise(london, fine ? 'near' : 'far', { mixed: true });
  onTick((t, seconds = t) => {
    const since = ((((seconds - 1.7 + LOOP / 2) % LOOP) + LOOP) % LOOP) - LOOP / 2;
    const travel = SPEED * since;
    const size = 1 - THREE.MathUtils.smoothstep(Math.abs(travel), 18, 22);
    const y = 0.42 + 0.2 * Math.sin(seconds * 1.7) + 0.1 * Math.sin(seconds * 3.1);
    const swerve = 0.25 * Math.sin(seconds * 1.1);
    figure.stand(travel, y, LANE + swerve * 0.8, Math.PI / 2 - swerve * 0.6, size);
    strike(figure, astride(seconds));
    const seat: Vec = [0, 0.87, 0.02];
    puppets.put(mount, ...seat, 1, -0.1);
    puppets.put(plate, -0.02, 0.58, -0.82, 1.35, 0, Math.PI / 2, 0.1 * Math.sin(seconds * 4));
    figure.darken(0, 0, 0.3, 0.8, y / figure.outfit.scale - 0.08);
    puppets.commit();
  });
}

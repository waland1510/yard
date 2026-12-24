import * as THREE from 'three';
import { PIAZZA_BEAT } from '../../core/piazza-waltz';
import type { Vec } from '../figure-maths';
import { mix, smooth } from '../figure-sculpt';
import { DISC, DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { makeRng } from '../rng';
import { createDresser, WARDROBES } from '../street-cast';
import type { StreetKit } from '../street-kit';
import { lit } from '../street-kit';
import { Mannequin } from '../street-mannequin';
import { Onlookers, type Place } from '../street-onlookers';
import { type Prop, Puppets } from '../street-puppets';
import { castAs, type Stance, strike } from '../street-stance';
import type { Stage } from '../world-set';
import { type Berth, flight, trial } from './covent-garden-carpets';
import { podiumRug } from './covent-garden-signs';

const GROUND = 0.092;
const PODIUM = { z: -8.3, top: 0.4 };

const SPOTS: readonly Omit<Place, 'facing'>[] = [
  { x: -2.45, z: -9.95, manner: 'rest' },
  { x: -1.75, z: -10.65, child: true, manner: 'clap' },
  { x: 2.45, z: -10.1, manner: 'clap' },
  { x: 1.7, z: -10.9, manner: 'fold' },
  { x: 0.75, z: -11.45, child: true, manner: 'wave' },
  { x: -0.8, z: -11.5, manner: 'rest' },
  { x: -2.5, z: -11.2, manner: 'pockets' },
  { x: 2.7, z: -11.4, manner: 'rest' },
];

const RUG = new THREE.CircleGeometry(1, 48);

const WAND: Prop = {
  name: 'conducting-wand',
  model: () =>
    modelled((kit) => {
      kit.rod('solid', 0x6a3c20, [0, -0.12, 0], [0, 0.26, 0], 0.016);
      kit.rod('solid', 0x8a5630, [0, 0.24, 0], [0, 1, 0], 0.01);
      kit.ball('solid', 0xe2b660, [0, 0.26, 0], [0.021, 0.03, 0.021]);
    }),
};

const CONDUCTOR = castAs('man', {
  cut: 'tails',
  coat: 0x4a2a72,
  legs: 0x1c1826,
  shirt: 0xf0e8d6,
  trim: 0xd9ab52,
  skin: 0xd8a684,
  hair: 0xe6e2da,
  beard: true,
  hat: { kind: 'wizard', colour: 0x4a2a72 },
});

/** A bar of the waltz: down, out, and up again. */
const BAR: readonly Vec[] = [
  [0.2, 1.05, 0.42],
  [0.56, 1.32, 0.32],
  [0.34, 1.68, 0.28],
];

function conducting(beat: number): Stance {
  const u = ((beat % 3) + 3) % 3;
  const [from, to] = [BAR[Math.floor(u)], BAR[(Math.floor(u) + 1) % 3]];
  const by = smooth(0.1, 1, u % 1);
  const hand = (side: number, size: number): Vec => [
    side * mix(from[0], to[0], by),
    1.25 + (mix(from[1], to[1], by) - 1.25) * size,
    mix(from[2], to[2], by),
  ];
  const sway = Math.sin((beat / 6) * Math.PI * 2);
  return {
    hips: [0.03 * sway, -0.01, 0],
    pelvis: [0, 0.08 * sway, -0.03 * sway],
    chest: [-0.08, 0.16 * sway, 0.03 * sway],
    head: [-0.28, -0.2 * sway, 0],
    hands: [
      { at: hand(1, 0.75), curl: 0.15, pole: [1, -0.5, -0.4] },
      { at: hand(-1, 1), curl: 0.8, pole: [-1, -0.5, -0.4] },
    ],
  };
}

function crossLegged(t: number, hold: 'edge' | 'wave'): Stance {
  const wave = 0.08 * Math.sin(t * 6);
  return {
    hips: [0, -0.79, -0.12],
    pelvis: [0.02, 0, 0],
    chest: [0.1, 0.08 * Math.sin(t * 0.8), 0.04 * Math.sin(t * 1.3)],
    head: [-0.06, 0.3 * Math.sin(t * 0.5), 0],
    feet: [
      { at: [-0.1, 0.09, 0.24], toe: 0.4, out: 1.1, pole: [1, 0.35, 0.5] },
      { at: [0.1, 0.09, 0.32], toe: 0.4, out: 1.1, pole: [-1, 0.35, 0.5] },
    ],
    hands: [
      hold === 'edge'
        ? { at: [0.26, 0.3, 0.5], still: true, curl: 0.8 }
        : { at: [0.42 + wave, 1.02, 0.12], still: true, curl: 0.1, pole: [1, -0.3, 0] },
      { at: [-0.3, 0.3, 0.42], still: true, curl: 0.8 },
    ],
  };
}

function podium(kit: StreetKit, rug: Parameters<StreetKit['shape']>[6]) {
  const { z, top } = PODIUM;
  const disc = [-Math.PI / 2, 0, 0] as const;
  kit.shape(RUG, 'pane', 0xffffff, [0, GROUND + 0.012, z], [2.5, 1.45, 1], disc, rug);
  kit.shape(DRUM, 'solid', 0x4a2a1c, [0, GROUND, z], [0.72, top - GROUND, 0.72]);
  kit.shape(DRUM, 'trim', 0xd9ab52, [0, top - 0.05, z], [0.76, 0.055, 0.76]);
  kit.shape(DRUM, 'trim', 0xd9ab52, [0, GROUND, z], [0.76, 0.05, 0.76]);
  kit.shape(DISC, 'trim', 0x6a2434, [0, top + 0.004, z], [0.75, 0.75, 1], disc);
  kit.at(0.95, GROUND, z + 0.45, -0.55, () => {
    kit.post('trim', 0xc89a4a, [0, 0, 0], 0.022, 1.15);
    for (const turn of [0, 2.1, 4.2])
      kit.rod('trim', 0xc89a4a, [0, 0.16, 0], [Math.cos(turn) * 0.22, 0, Math.sin(turn) * 0.22], 0.016);
    kit.slab('solid', 0x4a2a1c, [0, 1.2, 0], [0.62, 0.03, 0.42], [-0.7, 0, 0]);
    for (const side of [-1, 1])
      kit.slab('trim', 0xf1e6c8, [side * 0.14, 1.225, 0], [0.27, 0.02, 0.36], [-0.7, 0, side * 0.12]);
  });
}

export function candleConcert(stage: Stage) {
  const { kit, london, atlas, fine, onTick } = stage;
  podium(kit, atlas.cell('podium rug', 500, 290, podiumRug));
  kit.light({ colour: 0xffc27a, intensity: 0.5, reach: 7, key: true }, [0, 3.4, PODIUM.z + 1.4]);

  const puppets = new Puppets();
  const wardrobe = WARDROBES['harry-potter'];
  const conductor = new Mannequin(puppets, CONDUCTOR);
  const wand = puppets.piece(WAND, 0xffffff);
  const spark = puppets.piece('ball', lit(0xffe0a0, 3), 'glow');
  const audience = new Onlookers(
    puppets,
    (fine ? SPOTS : SPOTS.slice(0, 4)).map((spot): Place => ({ ...spot, facing: { x: 0, z: PODIUM.z } })),
    { seed: 88, wardrobe }
  );
  const dresser = createDresser(makeRng(881), wardrobe);
  const plain = { umbrella: undefined, bag: undefined, phone: false } as const;
  const pilot = new Mannequin(
    puppets,
    dresser.dress(
      { ...plain, cut: 'coat', coat: 0x8a2430, scarf: 0xe2b660, hat: { kind: 'wizard', colour: 0x5a1c28 } },
      false
    )
  );
  const buyer = new Mannequin(
    puppets,
    dresser.dress({ ...plain, cut: 'coat', coat: 0x2d5a6a, hat: { kind: 'wizard', colour: 0x1f3c4a } }, true)
  );
  puppets.raise(london, fine ? 'near' : 'far', { mixed: true });

  const seat = (figure: Mannequin, { x, y, z, yaw }: Berth, pose: Stance) => {
    figure.stand(x, y - 0.02, z, yaw);
    strike(figure, pose);
    figure.darken(0, 0, 0, 0);
  };
  onTick((t, seconds = t) => {
    const beat = seconds / PIAZZA_BEAT;
    conductor.stand(0, PODIUM.top + 0.005, PODIUM.z, 0);
    const [, palm] = strike(conductor, conducting(beat));
    const tip: Vec = [palm[0] - 0.1, palm[1] + 0.4, palm[2] + 0.17];
    puppets.rod(wand, palm, tip, 1);
    puppets.put(spark, tip[0], tip[1], tip[2], 0.024);
    conductor.darken(0, 0, 0.36, 0.36);
    seat(pilot, flight(t), crossLegged(t, 'wave'));
    seat(buyer, trial(t), crossLegged(t + 2, 'edge'));
    audience.pose(t, GROUND);
    puppets.commit();
  });
}

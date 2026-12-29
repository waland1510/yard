import * as THREE from 'three';
import { nameBoard } from '../name-board';
import { dyeChimneys, dyeRiver } from '../stagecraft/battersea-river';
import { craft } from '../stagecraft/tower-bridge-craft';
import { lamplight, prune, type Spire, spires } from '../stagecraft/tower-bridge-skyline';
import type { Restyle } from '../world-set';
import { potionBarge } from './battersea-barge';
import { bubbles } from './battersea-bubbles';
import { cauldron, POT } from './battersea-cauldron';
import { billows } from './battersea-smoke';
import { apparatus, DIAL, dialFace, needle, temper } from './battersea-works';

const [LIME, VIOLET, AMBER, TEAL] = [0x7fe03a, 0xa24bea, 0xff8a24, 0x22c6cc];
/** From the front left chimney round the back to the front right one, as London numbers them. */
const BREWS = [LIME, VIOLET, AMBER, TEAL];
const STACKS = [
  [-14, -43],
  [-14, -63],
  [14, -63],
  [14, -43],
] as const;
const FRONT = 43;

const CASTLE: readonly Spire[] = [
  [-78, -92, 22, 3.2],
  [-66, -96, 30, 4],
  [-55, -90, 19, 2.8],
  [-41, -94, 25, 3.2],
  [38, -92, 21, 3],
  [50, -96, 31, 4.2],
  [63, -90, 23, 3.2],
  [76, -94, 27, 3.6],
];

type Bargain = THREE.Material & { uniforms?: Record<string, THREE.IUniform> };

export const battersea: Restyle = {
  without: ['turbine-projection', 'power-spotlights', 'station-name'],
  atlas: [2048, 512],
  *add({ kit, atlas, group, london, fine, rng, onTick }) {
    prune(london, (x, _, z) => Math.abs(x) > 25 && z < -60);
    yield;
    if (!fine) lamplight(london, 0.045, 0.4);
    spires(kit, rng, CASTLE);

    const name = atlas.cell(
      'works-name',
      1500,
      108,
      nameBoard({
        text: 'BATTERSEA  POTION  STATION',
        field: '#1d1424',
        ink: '#f6cf7c',
        edge: '#9a7434',
        font: '700 {} Georgia, "Times New Roman", serif',
        size: 0.72,
      })
    );
    kit.pane(name, 0, 2.95, -42.55, 19.4, 1.4);
    apparatus(
      kit,
      [
        { x: -9.6, colour: LIME },
        { x: -5.7, colour: VIOLET },
        { x: 5.7, colour: AMBER },
        { x: 9.6, colour: TEAL },
      ],
      atlas.cell('dial', 480, 480, dialFace)
    );
    const pointer = craft('brew-needle', fine, 0.2, needle);
    pointer.position.set(DIAL.x, DIAL.y, DIAL.z + 0.42);
    group.add(pointer);
    yield;

    const simmer = cauldron(group, fine);
    const float = bubbles(
      group,
      fine,
      [LIME, 0xd6ff8a, TEAL].map((colour) => new THREE.Color(colour))
    );
    dyeChimneys(london, BREWS);
    const puffs = fine ? 30 : 16;
    const blowing = billows(group, [
      ...[1, 2, 0, 3].map((i) => ({
        from: [STACKS[i][0], 29.7, STACKS[i][1]] as const,
        colour: new THREE.Color(BREWS[i]),
        size: [0.8, i === 1 || i === 2 ? 5 : 3.8] as const,
        climb: i === 1 || i === 2 ? 10 : 6.5,
        drift: 21 + i * 1.5,
        puffs,
      })),
      {
        from: [POT.x, POT.brim, POT.z - 1],
        colour: new THREE.Color(0xb9f58a),
        size: [2.6, 4.5],
        climb: 7,
        drift: 6,
        puffs: 9,
      },
    ]);
    dyeRiver(
      london,
      [LIME, TEAL],
      [
        { x: -9.6, y: 7.6, colour: LIME, strength: 2.4, tight: 0.55 },
        { x: -5.7, y: 7.6, colour: VIOLET, strength: 2.4, tight: 0.55 },
        { x: 0, y: 9.1, colour: 0xffcf86, strength: 0.7, tight: 0.36 },
        { x: 5.7, y: 7.6, colour: AMBER, strength: 2.2, tight: 0.55 },
        { x: 9.6, y: 7.6, colour: TEAL, strength: 2.4, tight: 0.55 },
      ],
      { x: 0, y: 24, colour: LIME, strength: 1.5, tight: 0.2 }
    );

    const boat = london.getObjectByName('battersea-river-bus');
    boat?.clear();
    const barge = craft('potion-barge', fine, 0.24, (own) => potionBarge(own, BREWS));
    barge.rotation.y = Math.PI / 2;
    barge.scale.setScalar(0.88);
    boat?.add(barge);
    const river = london.getObjectByName('battersea-thames') as THREE.Mesh<THREE.BufferGeometry, Bargain>;
    const { busPaint, busCabin } = river.material.uniforms ?? {};
    busPaint?.value.set(0x4a2f20);
    busCabin?.value.setRGB(0.75, 0.4, 0.9);

    const station = london.getObjectByName('battersea-power-station');
    onTick((t) => {
      const size = station?.scale.x ?? 1;
      group.scale.setScalar(size);
      group.position.z = -FRONT * (1 - size);
      simmer(t);
      float(t);
      blowing.value = t;
      pointer.rotation.z = temper(t);
    });
  },
};

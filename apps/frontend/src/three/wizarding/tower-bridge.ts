import * as THREE from 'three';
import { DISC, DRUM, FINE_RING } from '../front-shapes';
import { craft } from '../stagecraft/tower-bridge-craft';
import { lamplight, prune, type Spire, spires } from '../stagecraft/tower-bridge-skyline';
import { lit, type StreetKit } from '../street-kit';
import { BRIDGE_DEPTH } from '../tower-bridge-ships';
import type { Restyle } from '../world-set';
import { flotilla } from './tower-bridge-flotilla';
import { churn, falls, voyage } from './tower-bridge-river';
import { drownedShip } from './tower-bridge-ship';
import { squid } from './tower-bridge-squid';

const [ACROSS, MOORED, HEADING, SIZE] = [-2.7, -37, -0.98, 1.06] as const;
const LIFTED = 1.24;
const CASTLE: readonly Spire[] = [
  [-58, -84, 17, 2.4],
  [-46.5, -82, 23, 1.8],
  [-40, -86, 29, 3.4],
  [-33, -80, 21, 2.2],
  [-26.5, -84, 25, 1.7],
  [-20, -82, 14, 1.9],
  [21, -84, 16, 1.6],
  [44, -86, 24, 2.6],
  [51, -82, 17, 1.8],
  [60, -84, 21, 2.3],
];
const GILT = 0xd2a349;

type River = THREE.Mesh<THREE.BufferGeometry, THREE.Material & { uniforms: Record<string, THREE.IUniform> }>;

const officeTower = (x: number, y: number, z: number, meshWidth: number) =>
  meshWidth > 150 && z > -91 && ((z < -75.5 && Math.abs(x) < 66) || (z < -69.4 && y > 8 && Math.abs(x + 33) < 5));
const cityFlag = (x: number, y: number, z: number) =>
  y > 32.3 && y < 33.2 && Math.abs(Math.abs(x) - 11.6) < 2.4 && z < -50 && z > -54;
const cityShield = (x: number, y: number, z: number) =>
  Math.abs(x) < 1.3 && y > 18.4 && y < 21 && z > -49.36 && z < -49.15;

function pennants(kit: StreetKit) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      kit.slab(
        'trim',
        i % 2 ? GILT : [0x7a2430, 0x2c4f86][side < 0 ? 0 : 1],
        [side * 11.55 + 0.42 + i * 0.72, 32.95 - i * 0.05, -BRIDGE_DEPTH + Math.sin(i * 1.3) * 0.12],
        [0.74, 0.94 - i * 0.2, 0.05],
        [0, Math.sin(i * 1.3 + 0.8) * 0.18, -0.06]
      );
  }
}

function crest(kit: StreetKit) {
  kit.at(0, 19.65, -BRIDGE_DEPTH + 2.72, 0, () => {
    kit.shape(DRUM, 'solid', 0x1f1a3a, [0, 0, -0.1], [1.5, 0.2, 1.5], [Math.PI / 2, 0, 0]);
    kit.shape(DISC, 'solid', 0x1f1a3a, [0, 0, 0.1], [1.5, 1.5, 1]);
    kit.shape(FINE_RING, 'trim', GILT, [0, 0, 0.12], [1.46, 1.46, 0.9]);
    kit.shape(DISC, 'glow', lit(0xffd98a, 1.7), [0, 0, 0.13], [0.98, 0.98, 1]);
    kit.shape(DISC, 'solid', 0x1f1a3a, [0.36, 0.2, 0.15], [0.84, 0.84, 1]);
    for (const [x, y, size] of [
      [0.62, 0.36, 0.16],
      [0.3, -0.12, 0.1],
      [0.74, -0.3, 0.08],
    ])
      kit.bud('glow', lit(0xffe3a0, 2.4), [x, y, 0.18], size, 0.4);
  });
}

export const towerBridge: Restyle = {
  without: ['thames-steamer', 'river-launch'],
  *add({ kit, group, london, fine, rng, onTick, keep }) {
    prune(london, (x, y, z, width) => officeTower(x, y, z, width) || cityFlag(x, y, z) || cityShield(x, y, z));
    yield;
    if (!fine) lamplight(london);
    pennants(kit);
    crest(kit);
    spires(kit, rng, CASTLE);

    const ship = craft('drowned-ship', fine, 0.2, drownedShip);
    ship.scale.setScalar(SIZE);
    group.add(ship);
    const wet = falls(group, ship, fine, rng);
    const { foam, uniforms } = churn(group, [11.4, 3.5]);
    const wave = squid(
      group,
      fine,
      [
        { at: [-16.4, -26], high: 7.4, thick: 0.62, way: 0.3, from: 0 },
        { at: [-20, -29.5], high: 5.4, thick: 0.5, way: 2.8, from: 2 },
      ],
      keep
    );
    const cross = flotilla(group, fine, [
      { z: 24, speed: 0.8, from: 9 },
      { z: 26.4, speed: 0.8, from: 14.5 },
      { z: 23.4, speed: 0.8, from: 20 },
      { z: 25.6, speed: 0.8, from: -28 },
    ]);

    const river = london.getObjectByName('bridge-river') as River;
    const hull = new THREE.Vector4(ACROSS, -MOORED, HEADING, 1.4);
    river.material.uniforms.steamer = { value: hull };
    river.material.uniforms.launch = { value: new THREE.Vector4(0, 400, 0, 0) };
    const leaves = london.getObjectsByProperty('name', 'bascule');
    yield;
    onTick((t) => {
      const { y, pitch, pour, stir } = voyage(t);
      const swell = Math.sin(t * 0.7) * 0.12;
      ship.position.set(ACROSS, y + swell, MOORED);
      ship.rotation.set(-pitch + Math.sin(t * 0.55) * 0.014, HEADING, Math.sin(t * 0.43) * 0.035, 'YXZ');
      foam.position.set(ACROSS, foam.position.y, MOORED);
      foam.rotation.y = HEADING - Math.PI / 2;
      uniforms.time.value = t;
      uniforms.stir.value = stir;
      hull.w = 1.4 * THREE.MathUtils.smoothstep(y, -12, -3);
      wet(t, pour);
      wave(t);
      cross(t);
      river.material.uniforms.angle.value = LIFTED;
      leaves.forEach((leaf, i) => {
        leaf.rotation.z = i ? -LIFTED : LIFTED;
      });
    });
  },
};

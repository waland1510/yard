import * as THREE from 'three';
import { POWER_BEAT } from '../../core/battersea-score';
import { markRestless } from '../mesh-flags';
import { nameBoard } from '../name-board';
import { dyeRiver } from '../stagecraft/battersea-river';
import { craft } from '../stagecraft/tower-bridge-craft';
import { prune } from '../stagecraft/tower-bridge-skyline';
import type { Restyle } from '../world-set';
import { heartBulbs, marqueeHeart, smallHeart } from './battersea-heart';
import { type Lipstick, lipsticks } from './battersea-lipsticks';
import { BALL, dancers, mirrorBall, partyBoat } from './battersea-party';
import { dressingTable, scentOnAHook, type Thing, vanityMirror } from './battersea-vanity';
import { daylight, LAGOON } from './daylight';

const FRONT = 43;
const STICKS: readonly Lipstick[] = [
  { at: [-14, 17.35, -43], enamel: 0xfff2f6, shade: 0xf0186f, turn: 0.35 },
  { at: [14, 17.35, -43], enamel: 0xfff2f6, shade: 0xff5a4e, turn: Math.PI - 0.35 },
  { at: [-14, 17.35, -63], enamel: 0xffa9cf, shade: 0xb02a86, turn: 0.35 },
  { at: [14, 17.35, -63], enamel: 0xffa9cf, shade: 0xff86b4, turn: Math.PI - 0.35 },
];
const HORIZON: readonly Thing[] = [
  [-82, -90, 5.4, 1],
  [-70, -94, 5.8, 2],
  [-57, -88, 5, 0],
  [-45, -92, 5.6, 1],
  [-34, -90, 4.6, 2],
  [34, -90, 4.4, 0],
  [45, -92, 5.8, 2],
  [57, -88, 5.4, 1],
  [70, -94, 5.6, 0],
  [82, -90, 5.8, 2],
];
const HEART_AT = { x: 0, y: 9.75, z: -42.7, half: 4.4 };
const KISSES = 16;
const PINKS = [0xff4f9e, 0xffb3d3, 0xf0186f, 0xff7a6e];
const hsl = { h: 0, s: 0, l: 0 };

function blownKisses(group: THREE.Group, fine: boolean) {
  const satin = new THREE.MeshStandardMaterial({ emissive: 0x5a1238, roughness: 0.35 });
  const hearts = new THREE.InstancedMesh(smallHeart(fine), satin, KISSES);
  for (let i = 0; i < KISSES; i++) hearts.setColorAt(i, new THREE.Color(PINKS[i % PINKS.length]));
  hearts.name = 'blown-kisses';
  hearts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  hearts.frustumCulled = false;
  markRestless(hearts);
  group.add(hearts);
  const kiss = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < KISSES; i++) {
      const age = (t * 0.055 + i * 0.618) % 1;
      const [side, sway] = [i % 2 ? 1 : -1, Math.sin(t * 0.9 + i * 1.7)];
      kiss.position.set(
        HEART_AT.x + side * (1.5 + age * (3 + (i % 5) * 2.4)) + sway * 0.7,
        HEART_AT.y + 1 + age * (15 + (i % 4) * 2.5),
        HEART_AT.z + 2 + Math.sin(age * Math.PI) * 9
      );
      kiss.rotation.set(0, sway * 0.7, sway * 0.25);
      kiss.scale.setScalar(Math.min(1, age * 6, (1 - age) * 7) * (0.42 + (i % 4) * 0.17) + 0.001);
      kiss.updateMatrix();
      hearts.setMatrixAt(i, kiss.matrix);
    }
    hearts.instanceMatrix.needsUpdate = true;
  };
}

function boatParty(london: THREE.Object3D, fine: boolean) {
  const boat = london.getObjectByName('battersea-river-bus');
  const party = craft('party-boat', fine, 0.12, partyBoat, { roughness: 0.5 });
  const crowd = craft('party-dancers', fine, 0.12, dancers);
  const ball = craft('mirror-ball', fine, 0, mirrorBall);
  ball.position.set(0, BALL.y, BALL.z);
  ball.scale.setScalar(0.46);
  party.rotation.y = Math.PI / 2;
  party.scale.setScalar(0.95);
  party.add(crowd, ball);
  boat?.clear();
  boat?.add(party);
  return (t: number) => {
    const beat = t / POWER_BEAT;
    crowd.position.y = 0.2 * Math.abs(Math.sin(beat * Math.PI));
    crowd.rotation.z = 0.02 * Math.sin(beat * Math.PI);
    ball.rotation.y = t * 0.8;
  };
}

export const battersea: Restyle = {
  without: ['turbine-projection', 'power-spotlights', 'station-name', 'fluted-chimney'],
  atlas: [2048, 256],
  paint: (colour, part) => {
    if (part.name === 'battersea-thames') colour.set(0x1fa9b8);
    if (part.glows) return;
    colour.getHSL(hsl, THREE.SRGBColorSpace);
    if (hsl.s > 0.15 && (hsl.h < 0.1 || (part.pictured && hsl.h > 0.9)))
      colour.setHSL(0.925, Math.min(0.85, hsl.s + 0.35), Math.min(0.88, hsl.l * 1.3), THREE.SRGBColorSpace);
  },
  *add({ kit, atlas, group, london, fine, onTick }) {
    prune(london, (x, _, z) => Math.abs(x) > 25 && z < -60);
    if (!fine) daylight(london, 'battersea-thames', LAGOON);
    yield;
    dressingTable(kit, HORIZON);
    vanityMirror(kit, [0, 16.8, -47.4], 3.3);
    scentOnAHook(kit, [-36.3, 5.9, -36.71], 0xff9cc6);
    scentOnAHook(kit, [36.3, 5.9, -36.71], 0xc7a8f0);
    group.add(craft('lipsticks', fine, 0.14, (own) => lipsticks(own, STICKS), { roughness: 0.28 }));

    const name = atlas.cell(
      'powder-name',
      1700,
      148,
      nameBoard({
        text: '♥  Battersea Powder Station  ♥',
        field: '#e0207c',
        ink: '#ffffff',
        edge: '#ffd9ea',
        font: 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive',
        size: 0.78,
        glow: 0.4,
      })
    );
    kit.slab('trim', 0xf6c35c, [0, 3.66, -42.62], [19.8, 1.86, 0.1]);
    kit.pane(name, 0, 2.84, -42.54, 19.4, 1.64);
    yield;

    const { x, y, z, half } = HEART_AT;
    const heart = craft('marquee-heart', fine, 0.16, (own) => marqueeHeart(own, half), { roughness: 0.35 });
    const bulbs = ([0, 1] as const).map((first) =>
      craft('heart-bulbs', fine, 0, (own) => heartBulbs(own, half, first))
    );
    heart.add(...bulbs);
    heart.position.set(x, y, z);
    group.add(heart);

    dyeRiver(london, [0xf0186f, 0xff5a4e], [{ x: 0, y: 9, colour: 0xff4f9e, strength: 0.5, tight: 0.2 }], {
      x: 0,
      y: 22,
      colour: 0xffffff,
      strength: 0.05,
      tight: 0.3,
    });
    const blow = blownKisses(group, fine);
    const dance = boatParty(london, fine);
    const station = london.getObjectByName('battersea-power-station');
    onTick((t) => {
      const size = station?.scale.x ?? 1;
      group.scale.setScalar(size);
      group.position.z = -FRONT * (1 - size);
      const beat = t / POWER_BEAT;
      heart.scale.setScalar(1 + 0.045 * Math.exp(-4 * (beat % 1)) * (1 - Math.exp(-30 * (beat % 1))));
      bulbs.forEach((ring, i) => {
        ring.visible = Math.floor(beat) % 2 === i || t === 0;
      });
      blow(t);
      dance(t);
    });
  },
};

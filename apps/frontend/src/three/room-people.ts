import * as THREE from 'three';
import type { Grain } from './figure-sculpt';
import { neighbour } from './neighbour';
import { type StillLook, type StillPose, seated } from './still-figure';
import type { Spot, TubeKit } from './tube-light';

const COMMUTERS: readonly StillLook[] = [
  {
    skin: 0xd9a27e,
    hair: 0x6d6a66,
    hairstyle: 'crop',
    cut: 'coat',
    coat: 0x3a3f45,
    legs: 0x23252b,
    shoes: 0x15110f,
    shirt: 0xe9e2d2,
    hat: { kind: 'cap', colour: 0x4b4238 },
    scarf: 0x8a2f2a,
  },
  {
    skin: 0xb98363,
    hair: 0x2a211c,
    hairstyle: 'bob',
    cut: 'coat',
    coat: 0x7a3b3f,
    legs: 0x2a2a33,
    shoes: 0x1c1512,
    shirt: 0xe6dfd0,
    hat: { kind: 'beanie', colour: 0x2f4a58 },
    scarf: 0xc7a24a,
  },
  {
    skin: 0x8a5a3c,
    hair: 0x17120f,
    hairstyle: 'crop',
    cut: 'jacket',
    coat: 0x2f4a3c,
    legs: 0x3b3a36,
    shoes: 0x1a1512,
    shirt: 0xf0e9da,
    beard: true,
  },
  {
    skin: 0xe6b48f,
    hair: 0xb06a3a,
    hairstyle: 'bun',
    cut: 'coat',
    coat: 0xb98a3c,
    legs: 0x39303a,
    shoes: 0x241a16,
    shirt: 0xefe7d8,
    scarf: 0x35607a,
  },
  {
    skin: 0xcf9a78,
    hair: 0xd9d4c8,
    hairstyle: 'crop',
    cut: 'coat',
    coat: 0x51402f,
    legs: 0x2b2826,
    shoes: 0x17120f,
    shirt: 0xe9e2d2,
    hat: { kind: 'bowler', colour: 0x1b1a1c },
  },
];

const POSES: readonly Partial<StillPose>[] = [
  { nod: 0.5, glance: 0.1 },
  { nod: 0.05, glance: 0.7 },
  { nod: 0.25, glance: -0.35 },
  { nod: 0.1, glance: -0.75 },
  { nod: 0.62, glance: 0.2 },
];

export function rider(
  kit: TubeKit,
  who: number,
  high: number,
  at: Spot,
  turn = 0,
  looks = COMMUTERS,
  grain: Grain = 'far'
) {
  const pose = POSES[who % POSES.length];
  const place = new THREE.Matrix4().makeRotationY(turn).setPosition(...at);
  for (const part of neighbour(looks[who % looks.length], seated(high, pose), grain))
    kit.painted(part.applyMatrix4(place), { ground: 'cloth', gloss: 0.05 });
}

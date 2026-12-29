import * as THREE from 'three';
import type { Grain } from '../figure-sculpt';
import { neighbour } from '../neighbour';
import { type Finish, ShowKit } from '../panem-vehicles';
import type { StillLook, StillPose } from '../still-figure';
import type { Spot, TubeKit } from '../tube-light';

export const LOCALS: readonly StillLook[] = [
  {
    skin: 0xe0ac88,
    hair: 0x8a4b2a,
    hairstyle: 'bob',
    cut: 'coat',
    coat: 0x2d5f8a,
    legs: 0x25272e,
    shoes: 0x2a1c14,
    shirt: 0xe9e2d2,
    hat: { kind: 'beanie', colour: 0xb3202a },
    scarf: 0xf1e6cc,
  },
  {
    skin: 0x8f5d3f,
    hair: 0x17120f,
    hairstyle: 'crop',
    cut: 'jacket',
    coat: 0x8c2a26,
    legs: 0x3a3f4a,
    shoes: 0x1a1512,
    shirt: 0x2b2c30,
    hat: { kind: 'beanie', colour: 0x2f6d4f },
    beard: true,
  },
  {
    skin: 0xf0c4a4,
    hair: 0xe6e2d8,
    hairstyle: 'bun',
    cut: 'coat',
    coat: 0xc89a3a,
    legs: 0x4a3a44,
    shoes: 0x3a221a,
    shirt: 0xf0e9da,
    scarf: 0x2c7f83,
  },
  {
    skin: 0xc58e6b,
    hair: 0x2a211c,
    hairstyle: 'crop',
    cut: 'coat',
    coat: 0x3f5a3a,
    legs: 0x2d2b2a,
    shoes: 0x15110f,
    shirt: 0xe6dfd0,
    hat: { kind: 'cap', colour: 0x5b3a26 },
    scarf: 0xb3202a,
  },
  {
    skin: 0x6d4530,
    hair: 0x17120f,
    hairstyle: 'bun',
    cut: 'coat',
    coat: 0x7a3f72,
    legs: 0x23252b,
    shoes: 0x241a16,
    shirt: 0xefe7d8,
    scarf: 0xe8b23c,
  },
];

export const CREW: StillLook = {
  skin: 0xcf9a78,
  hair: 0x5a4a3c,
  hairstyle: 'crop',
  cut: 'jacket',
  coat: 0x3a1c22,
  legs: 0x1c1d24,
  shoes: 0x120f0d,
  shirt: 0xefe8d8,
  hat: { kind: 'cap', colour: 0x5e1a22 },
  beard: true,
};

export function figure(
  look: StillLook,
  pose: StillPose,
  at: Spot,
  turn: number,
  grain: Grain = 'far'
): THREE.BufferGeometry[] {
  const place = new THREE.Matrix4().makeRotationY(turn).setPosition(...at);
  return neighbour(look, pose, grain).map((part) => part.applyMatrix4(place));
}

export const upright = (changes: Partial<StillPose> = {}): StillPose => ({
  hips: 0.92,
  feet: [
    [0.1, 0.08, 0.02],
    [-0.1, 0.08, -0.03],
  ],
  hands: [
    [0.2, 0.8, 0.08],
    [-0.2, 0.8, 0.08],
  ],
  ...changes,
});

const LOOKS = {
  satin: { ground: 'cloth', gloss: 0.06 },
  lacquer: { gloss: 0.6 },
  metal: { ground: 'steel', gloss: 0.8 },
} as const;

export function bring(kit: TubeKit, fine: boolean, at: Spot, turn: number, draw: (show: ShowKit) => void, size = 1) {
  const show = new ShowKit(fine);
  draw(show);
  for (const [finish, geometry] of Object.entries(show.done()) as [Finish, THREE.BufferGeometry][]) {
    const place = new THREE.Matrix4()
      .makeRotationY(turn)
      .scale(new THREE.Vector3(size, size, size))
      .setPosition(...at);
    geometry.applyMatrix4(place);
    if (finish === 'glow') kit.glow(geometry, 0xffffff, 1, [0, 0, 0]);
    else kit.painted(geometry, LOOKS[finish]);
  }
}

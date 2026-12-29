import * as THREE from 'three';
import { installMatchMedia } from '../test/match-media';
import { GUESTS, inHand, steering, toasting } from './capitol/room-guests';
import type { Cut } from './figure-bodies';
import { DYES } from './figure-bones';
import type { Vec } from './figure-maths';
import type { Grain } from './figure-sculpt';
import { keptFaces } from './kept-faces';
import { grip, holdingAPaper, reaching, type StillLook, type StillPose, seated, stillFigure } from './still-figure';

installMatchMedia();

const SOMEBODY: StillLook = {
  skin: 0xd9a27e,
  hair: 0x2a211c,
  hairstyle: 'crop',
  cut: 'jacket',
  coat: 0x34506b,
  legs: 0x23252b,
  shoes: 0x15110f,
  shirt: 0xe9e2d2,
};

const apart = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function fromTheSkin(look: StillLook, pose: StillPose, to: Vec) {
  const { position } = stillFigure(look, pose, 'near').body.attributes;
  const [here, spot] = [new THREE.Vector3(), new THREE.Vector3(...to)];
  let nearest = Number.POSITIVE_INFINITY;
  for (let i = 0; i < position.count; i++)
    nearest = Math.min(nearest, here.fromBufferAttribute(position, i).distanceTo(spot));
  return nearest;
}

describe('reaching', () => {
  it.each([
    ['a pole', 0.019, [0.24, 1.28, 0.3]],
    ['a rim', 0.016, [0.18, 1.05, 0.36]],
  ] as const)('reaching_for %s_closesTheHandRoundIt', (_, round, spot) => {
    const standing: StillPose = {
      hips: 0.93,
      feet: [
        [0.1, 0.08, 0],
        [-0.1, 0.08, 0],
      ],
      hands: [spot, [-0.2, 0.8, 0.06]],
      holds: [{ round }],
    };
    const held = reaching(standing, [spot, undefined]);
    expect(apart(grip(held, 0), spot)).toBeLessThan(0.003);
    const gap = fromTheSkin(SOMEBODY, held, spot);
    expect(gap).toBeGreaterThan(round * 0.5);
    expect(gap).toBeLessThan(round + 0.015);
  });
});

describe('holdingAPaper', () => {
  it('holdingAPaper_ofASitter_putsAHandAtEitherEdge', () => {
    const paper = { wide: 0.6, high: 1.1, out: 0.4, lean: 0.12 };
    const reading = holdingAPaper(seated(0.42), paper);
    for (const [i, side] of [1, -1].entries()) {
      const [x, y, z] = grip(reading, i);
      expect(x).toBeCloseTo((side * paper.wide) / 2, 2);
      expect(Math.abs(y - paper.high)).toBeLessThan(paper.wide / 4);
      expect(Math.abs(z - paper.out)).toBeLessThan(0.02);
    }
  });
});

describe('inHand', () => {
  it('inHand_ofAGlassAtATable_hasItsStemBetweenTheFingers', () => {
    const pose = toasting(0.44);
    const [x, foot, z] = inHand(pose, [0, 0, 0]);
    expect(fromTheSkin(GUESTS.dandy, pose, [x, foot + 0.047, z])).toBeLessThan(0.02);
  });
});

describe('steering', () => {
  it('steering_aWheel_holdsItsRimWithBothHands', () => {
    const wheel = { at: [0, 1.12, 0.45], radius: 0.25, thick: 0.019, tilt: -0.3 } as const;
    const pose = steering(wheel);
    const face = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(wheel.tilt, 0, 0));
    for (const i of [0, 1]) {
      const held = new THREE.Vector3(...grip(pose, i)).sub(new THREE.Vector3(...wheel.at));
      expect(Math.abs(held.dot(face))).toBeLessThan(0.01);
      expect(held.length()).toBeCloseTo(wheel.radius, 2);
    }
  });
});

const SEAT = 0.45;
const DOWN = new THREE.Vector3(0, -1, 0);
const CUTS: readonly Cut[] = ['coat', 'jacket', 'parka', 'dress', 'robe', 'gown', 'skater', 'tee', 'tails', 'tunic'];
const GRAINS: readonly Grain[] = ['near', 'far'];
const CLOTHES: ReadonlySet<number> = new Set([DYES.coat, DYES.legs, DYES.shirt, DYES.trim]);

const dressedIn = (cut: Cut): StillLook => ({
  skin: 0xb98363,
  hair: 0x2a211c,
  hairstyle: 'bob',
  cut,
  coat: 0x7a3b3f,
  legs: 0x2a2a33,
  shoes: 0x1c1512,
  shirt: 0xe6dfd0,
});

it.each(CUTS.flatMap((cut) => GRAINS.map((grain) => [cut, grain] as const)))(
  'stillFigure_seatedIn%s_%s_hasALapFromHipsToKnees',
  (cut, grain) => {
    const { body, dye } = stillFigure(dressedIn(cut), seated(SEAT), grain);
    const clothes = new THREE.Mesh(
      keptFaces(body, (corner) => CLOTHES.has(dye.getX(corner))),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
    );
    for (const side of [1, -1])
      for (let ahead = 0.16; ahead < 0.39; ahead += 0.02) {
        const [top] = new THREE.Raycaster(new THREE.Vector3(side * 0.1, SEAT + 0.4, ahead), DOWN).intersectObject(
          clothes
        );
        expect(top?.point.y ?? 0, `${side} ${ahead.toFixed(2)}`).toBeGreaterThan(SEAT + 0.07);
      }
  }
);

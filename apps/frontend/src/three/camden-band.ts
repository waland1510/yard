import * as THREE from 'three';
import { BEAT } from '../core/camden-set';
import { AMPLIFIER, CABLE, CARPET, CREST, DRUMS, GUITAR, MICROPHONE, RIDE, SNARE, STRAP, TAKINGS } from './camden-gear';
import { bearing, carried, type Vec } from './figure-maths';
import { hill, smooth } from './figure-sculpt';
import type { QualityTier } from './post-processing';
import { WARDROBES } from './street-cast';
import { Mannequin } from './street-mannequin';
import { Onlookers, type Place } from './street-onlookers';
import { Puppets } from './street-puppets';
import { castAs, strike } from './street-stance';

const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);
const STAGE = { y: 0.085, z: -8.25 };
const RUG_TOP = 0.012;
const SINGER_X = -0.91;
const KIT = { x: 1.075, z: -0.55 };

const SINGER = castAs('man', {
  cut: 'jacket',
  coat: 0x1b1a1f,
  shirt: 0x7c1a26,
  trim: 0x7c1a26,
  legs: 0x232f45,
  shoes: 0x141216,
  skin: 0xd9ab8c,
  hair: 0x1c1512,
  hat: { kind: CREST, colour: 0xffffff, look: 'hair' },
});

const DRUMMER = castAs('man', {
  cut: 'tee',
  coat: 0x23605e,
  legs: 0x20293a,
  shoes: 0xc9c2b2,
  skin: 0x8a5a3e,
  hair: 0x140f0d,
  beard: true,
  hat: { kind: 'beanie', colour: 0xb07a22 },
});

const AUDIENCE = (
  [
    { x: -3.25, z: -7.7, manner: 'film' },
    { x: -3.95, z: -8.35, manner: 'fold' },
    { x: 3.35, z: -7.6, manner: 'clap' },
    { x: 4.0, z: -8.2, manner: 'pockets' },
    { x: -2.75, z: -8.75, manner: 'clap' },
    { x: 4.65, z: -7.75, manner: 'rest' },
  ] satisfies Omit<Place, 'facing'>[]
).map((spot): Place => ({ ...spot, facing: { x: 0, z: STAGE.z } }));

const stroke = (since: number, high: number) => high * smooth(0, 0.22, since) * (1 - smooth(0.62, 1, since) ** 2);

export function* streetBand(parent: THREE.Group, quality: QualityTier = 'high') {
  const band = new THREE.Group();
  band.position.set(0, STAGE.y, STAGE.z);
  parent.add(band);
  const puppets = new Puppets();
  const singer = new Mannequin(puppets, SINGER);
  const drummer = new Mannequin(puppets, DRUMMER);
  const audience = new Onlookers(puppets, quality === 'high' ? AUDIENCE : AUDIENCE.slice(0, 3), {
    seed: 23,
    wardrobe: WARDROBES.soho,
  });
  const guitar = puppets.piece(GUITAR, 0xffffff, 'gloss');
  const strap = puppets.piece(STRAP, 0x5a3620);
  const gear = [
    { piece: puppets.piece(CARPET, 0xffffff), x: 0, z: 0, yaw: 0 },
    { piece: puppets.piece(AMPLIFIER, 0xffffff), x: -1.72, z: -0.42, yaw: 0.22 },
    { piece: puppets.piece(CABLE, 0xffffff), x: 0, z: 0, yaw: 0 },
    { piece: puppets.piece(MICROPHONE, 0xffffff, 'gloss'), x: -1.35, z: 0.62, yaw: 0 },
    { piece: puppets.piece(DRUMS, 0xffffff, 'gloss'), x: KIT.x, z: KIT.z, yaw: 0 },
    { piece: puppets.piece(TAKINGS, 0xffffff), x: -0.55, z: 1.42, yaw: 0.12 },
  ];
  yield* puppets.raiseInTurns(parent, quality === 'high' ? 'near' : 'far', { mixed: true });

  const strum = new THREE.Object3D();
  strum.name = 'camden-strum';
  band.add(strum);
  const taper = new THREE.CylinderGeometry(0.004, 0.0085, 0.4, 7).translate(0, 0.1, 0);
  const hickory = new THREE.MeshStandardMaterial({ color: 0xb98d56, roughness: 0.6 });
  const sticks = [0, 1].map(() => {
    const stick = new THREE.Mesh(taper, hickory);
    stick.name = 'camden-stick';
    band.add(stick);
    return stick;
  });

  function play(seconds: number, beat: number) {
    const phase = beat * TAU;
    strum.rotation.z = -0.41 + 0.53 * Math.sin(phase);
    const nod = Math.cos(phase);
    const sings = smooth(-0.25, 0.1, Math.sin(seconds * 0.55));
    const sway = Math.sin(phase * 0.25);
    singer.stand(SINGER_X, STAGE.y + RUG_TOP, STAGE.z, -0.06);
    const { rig } = singer;
    const chest = [0.05 + 0.035 * nod + 0.06 * sings, 0.1 * sway + 0.08, 0.02 * sway] as const;
    const hips: Vec = [0.03 * sway - 0.02 * sings, -0.045 - 0.016 * nod, -0.02 + 0.045 * sings];
    rig.trunk(
      [hips[0], rig.hipHeight + hips[1], hips[2]],
      bearing(-0.02, 0.05 * sway, -0.04 * sway),
      bearing(...chest)
    );
    const way = bearing(-0.1, -0.24 + chest[1], 0.3 + 0.02 * nod);
    const slung = rig.onChest(-0.1, 1.0, 0.225);
    puppets.fix(guitar, slung, way);
    const fret = 0.45 - 0.07 * ([0, 1, 0, 2][Math.floor(beat / 4) % 4] ?? 0);
    const [body, neck] = [carried(way, slung, 0.13, 0, 0.06), carried(way, slung, fret, 0, 0)];
    const pick = strum.rotation.z + 0.41;
    const tap = 0.22 * smooth(0.2, 1, Math.max(0, -nod));
    strike(singer, {
      hips,
      pelvis: [-0.02, 0.05 * sway, -0.04 * sway],
      chest,
      head: [0.02 + 0.09 * nod * (1 - 0.5 * sings) + 0.02 * sings, 0.06 + 0.16 * sings, 0.05 * sway + 0.06 * sings],
      feet: [
        { at: [0.21, 0.08, 0.1], out: 0.32 },
        { at: [-0.2, 0.08 + 0.06 * tap, -0.05], toe: -tap, out: 0.4 },
      ],
      hands: [
        {
          at: [neck[0] + 0.045, neck[1] - 0.052, neck[2] - 0.062],
          still: true,
          curl: 1.5,
          pole: [0.9, -0.75, -0.2],
          twist: 1.5,
        },
        {
          at: [body[0] - 0.085, body[1] + 0.085 * pick, body[2] + 0.015],
          still: true,
          curl: 0.75,
          pole: [-0.9, 0, -0.6],
          twist: 0.4,
        },
      ],
    });
    puppets.fix(strap, rig.back.at, rig.back.way);
    singer.darken(0, 0, 0.42, 0.36);
  }

  function drum(beat: number) {
    const phase = beat * TAU;
    const [eighth, backbeat] = [(beat * 2) % 1, ((beat + 1) % 2) / 2];
    const lifts = [stroke(backbeat, 0.24), stroke(eighth, 0.11)];
    drummer.stand(KIT.x, STAGE.y + RUG_TOP, STAGE.z + KIT.z, 0);
    const { rig } = drummer;
    const kick = hill(((beat + 0.06) % 2) / 2, 0.03, 0.06);
    const targets: Vec[] = [SNARE, RIDE];
    const grip = (i: 0 | 1): Vec => {
      const [x, y, z] = targets[i];
      return i ? [x + 0.13, y - 0.02 + lifts[i] * 0.5, z - 0.24] : [x + 0.06, y + 0.07 + lifts[i] * 0.55, z - 0.29];
    };
    const bob = Math.cos(phase);
    const palms = strike(drummer, {
      hips: [0, 0.585 - rig.hipHeight, 0],
      pelvis: [-0.06, 0, 0],
      chest: [0.12 + 0.02 * bob, -0.06 + 0.05 * Math.sin(phase * 0.5), 0.025 * Math.sin(phase * 0.5)],
      head: [0.1 + 0.075 * bob, -0.12 + 0.16 * Math.sin(phase * 0.125), 0.05 * Math.sin(phase * 0.5)],
      feet: [
        { at: [0.3, 0.09, 0.36], out: 0.25, pole: [0.35, 0.5, 1] },
        { at: [-0.12, 0.1 + 0.03 * (1 - kick), 0.4], toe: -0.2 + 0.3 * kick, out: 0.2, pole: [-0.35, 0.5, 1] },
      ],
      hands: [
        { at: grip(0), still: true, curl: 1.4, pole: [0.8, -0.7, -0.4] },
        { at: grip(1), still: true, curl: 1.4, pole: [-0.8, -0.7, -0.4] },
      ],
    });
    drummer.darken(0, 0.3, 0.75, 0.62);
    const { scale } = drummer.outfit;
    sticks.forEach((stick, i) => {
      const [x, y, z] = palms[i];
      const [tx, ty, tz] = targets[i];
      stick.position.set(KIT.x + x * scale, RUG_TOP + y * scale, KIT.z + z * scale);
      aim.set(tx - x * scale, ty + lifts[i] - y * scale, tz - z * scale).normalize();
      stick.quaternion.setFromUnitVectors(UP, aim);
    });
  }

  const aim = new THREE.Vector3();
  return (seconds: number) => {
    const beat = seconds / BEAT;
    play(seconds, beat);
    drum(beat);
    puppets.frame(0, STAGE.y, STAGE.z, 0);
    for (const { piece, x, z, yaw } of gear) puppets.put(piece, x, piece === gear[0].piece ? 0 : RUG_TOP, z, 1, 0, yaw);
    audience.pose(seconds, STAGE.y);
    puppets.commit();
  };
}

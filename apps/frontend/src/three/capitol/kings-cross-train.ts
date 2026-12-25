import * as THREE from 'three';
import { DRUM } from '../front-shapes';
import { GOLD } from '../panem-fire';
import { arrived, HALL, TRACK, WALL } from '../stagecraft/kings-cross-engine';
import { lit, StreetKit } from '../street-kit';

const NOSE = WALL + 7.4;
const HIDDEN = -11;
const [WIDE, TALL, LONG] = [2.1, 3.7, 10];
const STEEL = 0xd4dade;

/** How far the skin stands off the middle line, `along` from 0 at the tip to 1 at the back. */
const girth = (along: number) => Math.sin(Math.min(1, along * 1.9) * Math.PI * 0.5) ** 0.62;

function skin(fine: boolean) {
  const [rings, sides] = fine ? [44, 40] : [18, 20];
  const [position, colour, index]: [number[], number[], number[]] = [[], [], []];
  const [steel, glass] = [new THREE.Color(STEEL), new THREE.Color(0x0e1218)];
  for (let i = 0; i <= rings; i++) {
    const along = (i / rings) ** 1.5;
    const round = girth(along);
    for (let k = 0; k <= sides; k++) {
      const turn = (k / sides) * Math.PI * 2;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const square = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.42;
      const x = c * square * WIDE * 0.62 * round;
      const lift = TALL * (0.36 + 0.14 * round);
      position.push(x, Math.max(0.12, lift + s * square * TALL * 0.4 * round), -along * LONG);
      const pane = along > 0.045 && along < 0.21 && s > 0.3 && Math.abs(c) < 0.9 ? glass : steel;
      colour.push(pane.r, pane.g, pane.b);
    }
  }
  const across = sides + 1;
  for (let i = 0; i < rings; i++)
    for (let k = 0; k < sides; k++) {
      const a = i * across + k;
      index.push(a, a + 1, a + across, a + 1, a + across + 1, a + across);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** The point on the skin at a height, for whatever is fixed to the side of the train. */
function sideAt(along: number, height: number) {
  const round = girth(along);
  const s = (height / TALL - 0.36 - 0.14 * round) / (0.4 * round);
  return WIDE * 0.62 * round * Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(s)) ** 3.2)) * 1.1;
}

/** The Tribute Train, which stops exactly where the carpet begins. */
export function tributeTrain(group: THREE.Group, fine: boolean) {
  const whole = new THREE.Group();
  whole.name = 'tribute-train';
  const steel = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.2,
    metalness: 0.72,
    side: THREE.DoubleSide,
  });
  steel.userData.surface = 'none';
  whole.add(new THREE.Mesh(skin(fine), steel));

  const kit = new StreetKit(fine);
  kit.layers.set('glow', kit.layer('solid'));
  const steps = fine ? 22 : 9;
  for (const side of [-1, 1]) {
    for (let i = 0; i < steps; i++) {
      const [a, b] = [0.05 + (i / steps) * 0.95, 0.05 + ((i + 1) / steps) * 0.95];
      for (const [height, thick, colour] of [
        [1.12, 0.06, GOLD],
        [1.3, 0.025, 0xf04e45],
      ] as const)
        kit.rod(
          'solid',
          colour,
          [side * sideAt(a, height), height, -a * LONG],
          [side * sideAt(b, height), height, -b * LONG],
          thick
        );
    }
    for (let i = 0; i < 4; i++)
      kit.slab(
        'glow',
        lit(0xffd9a0, 1.5),
        [side * (sideAt(0.6, 2.3) - 0.015), 2.35, -4.6 - i * 1.5],
        [0.05, 0.62, 1.05]
      );
    kit.ball('glow', lit(0xfff2d4, 2.6), [side * 0.6, 1.02, -0.62], [0.2, 0.07, 0.24]);
  }
  kit.shape(DRUM, 'solid', GOLD, [0, 1.62, -0.36], [0.27, 0.1, 0.27], [Math.PI / 2 - 0.35, 0, 0]);
  const fittings = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.2 });
  fittings.userData.surface = 'none';
  whole.add(new THREE.Mesh(kit.layer('solid').geometry(), fittings));
  group.add(whole);
  return (t: number, visitSeconds?: number) => {
    whole.position.set(
      HALL.x,
      TRACK - 0.35 + 0.02 * Math.sin(t * 1.7),
      NOSE + HIDDEN * (1 - arrived(visitSeconds)) + 0.015 * Math.sin(t * 0.9)
    );
  };
}

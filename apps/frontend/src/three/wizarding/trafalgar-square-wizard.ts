import * as THREE from 'three';
import { hill, mix, Sculpt, smooth } from '../figure-sculpt';
import { modelled } from '../modelled';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

const ROBE = 0x7657c4;
const BEARD = 0xf1ecf2;
const SKIN = 0xc98a6c;
const GOLD = 0xd9a441;
const WAND = 0xc48f55;
const TIP: Point = [1.42, 5.62, 0.62];
const REACH = 46;

type Ring = readonly [y: number, r: number, x?: number, z?: number];

function turning(kit: StreetKit, colour: number, rings: readonly Ring[], columns: number, fold = 0, folds = 9) {
  const shape = new Sculpt().sheet(rings.length, columns, (row, c) => {
    const [y, r, x = 0, z = 0] = rings[row];
    const angle = (c / columns) * Math.PI * 2;
    const pleat = Math.sin(angle * folds + Math.sin(y * 1.7) * 0.6);
    const wide = r * (1 + fold * pleat * smooth(rings[rings.length - 1][0], rings[0][0], y));
    return { x: x + Math.sin(angle) * wide, y, z: z + Math.cos(angle) * wide, tone: 0.84 + 0.16 * pleat };
  });
  kit.shape(shape.finish(), 'solid', colour, [0, 0, 0], [1, 1, 1]);
}

/** Stands on the column in the admiral's place. */
export const wizard = (fine: boolean) =>
  modelled((kit) => {
    const columns = fine ? 40 : 18;
    const robe: Ring[] = [
      [-0.12, 1.36],
      [0.12, 1.22],
      [0.7, 0.96],
      [1.5, 0.7],
      [2.15, 0.55],
      [2.6, 0.6],
      [3.0, 0.6],
      [3.2, 0.44],
      [3.34, 0.2],
    ];
    turning(kit, ROBE, robe, columns, 0.13);
    turning(
      kit,
      GOLD,
      [
        [-0.13, 1.4],
        [0.05, 1.29],
      ],
      columns,
      0.13
    );
    turning(
      kit,
      GOLD,
      [
        [2.1, 0.585],
        [2.17, 0.6],
        [2.24, 0.585],
      ],
      columns
    );
    kit.ball('solid', SKIN, [0, 3.62, 0.06], [0.31, 0.36, 0.33]);
    kit.ball('solid', SKIN, [0, 3.58, 0.4], [0.07, 0.1, 0.12]);
    for (const side of [-1, 1]) {
      kit.ball('solid', BEARD, [side * 0.13, 3.74, 0.33], [0.13, 0.05, 0.07]);
      kit.ball('solid', BEARD, [side * 0.15, 3.44, 0.36], [0.2, 0.07, 0.1]);
    }
    const beard = new Sculpt().sheet(9, fine ? 18 : 10, (r, c) => {
      const [s, n] = [r / 8, fine ? 18 : 10];
      const angle = (c / n) * Math.PI * 2;
      const wide = mix(0.02, 0.33, Math.sin(Math.min(1, s * 1.15) * Math.PI * 0.5)) * (s > 0.85 ? 0.92 : 1);
      const wave = 1 + 0.12 * Math.sin(angle * 5 + s * 7);
      return {
        x: Math.sin(angle) * wide * wave + 0.06 * Math.sin(s * 5),
        y: mix(1.95, 3.62, s),
        z: mix(0.72, 0.2, s) + 0.22 * Math.sin(s * Math.PI) + Math.cos(angle) * wide * 0.55 * wave,
        tone: 0.86 + 0.14 * Math.sin(angle * 5 + s * 7),
      };
    });
    kit.shape(beard.finish(), 'solid', BEARD, [0, 0, 0], [1, 1, 1]);
    const hat: Ring[] = [
      [3.84, 0.42],
      [4.1, 0.36, 0, -0.03],
      [4.5, 0.27, 0, -0.1],
      [4.9, 0.17, -0.06, -0.2],
      [5.12, 0.11, -0.22, -0.3],
      [5.16, 0.05, -0.42, -0.34],
      [5.1, 0.01, -0.55, -0.35],
    ];
    turning(kit, ROBE, hat, columns);
    turning(
      kit,
      GOLD,
      [
        [3.86, 0.44],
        [3.93, 0.445],
        [4.0, 0.415, 0, -0.02],
      ],
      columns
    );
    kit.shape(
      new THREE.CylinderGeometry(0.4, 0.86, 0.12, columns),
      'solid',
      ROBE,
      [0, 3.82, 0],
      [1, 1, 1],
      [0.1, 0, 0.05]
    );

    kit.rod('solid', ROBE, [0.42, 3.02, 0.02], [0.98, 3.42, 0.22], 0.27);
    kit.shape(new THREE.SphereGeometry(0.3, 10, 8), 'solid', ROBE, [0.98, 3.42, 0.22], [1, 1, 1]);
    kit.shape(
      new THREE.CylinderGeometry(0.4, 0.26, 0.85, fine ? 16 : 8, 1, true),
      'solid',
      ROBE,
      [1.08, 3.82, 0.29],
      [1, 1, 1],
      [0.17, 0, -0.23]
    );
    kit.rod('solid', SKIN, [1.08, 3.9, 0.3], [1.18, 4.42, 0.4], 0.12);
    kit.ball('solid', SKIN, [1.2, 4.52, 0.42], [0.15, 0.17, 0.15]);
    kit.rod('solid', WAND, [1.17, 4.34, 0.38], TIP, 0.065);

    kit.rod('solid', ROBE, [-0.42, 3.02, 0.02], [-0.92, 2.36, 0.1], 0.27);
    kit.shape(new THREE.SphereGeometry(0.29, 10, 8), 'solid', ROBE, [-0.92, 2.36, 0.1], [1, 1, 1]);
    kit.rod('solid', ROBE, [-0.92, 2.36, 0.1], [-0.86, 1.86, 0.62], 0.26);
    kit.ball('solid', SKIN, [-0.85, 1.76, 0.74], [0.14, 0.14, 0.14]);
    kit.rod('solid', GOLD, [-1.12, 1.62, 0.7], [-0.6, 1.84, 0.84], 0.11);
    kit.rod('solid', GOLD, [-0.6, 1.84, 0.84], [-0.2, 2.01, 0.95], 0.08);
    for (let i = 0; fine && i < 14; i++) {
      const [turn, y] = [i * 2.4 - 1.2, 0.35 + ((i * 0.37) % 1) * 1.5];
      const r = mix(1.24, 0.66, y / 1.9);
      kit.bud('solid', GOLD, [Math.sin(turn) * r, y, Math.cos(turn) * r], 0.085, i);
    }
  });

function beam(fine: boolean) {
  const cone = new THREE.CylinderGeometry(0.1, 5.4, REACH, fine ? 32 : 18, 1, true).translate(0, -REACH / 2, 0);
  const light = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 way;
      varying vec3 eye;
      varying float near;
      void main() {
        vec4 seen = modelViewMatrix * vec4(position, 1.);
        near = uv.y;
        way = normalMatrix * normal;
        eye = seen.xyz;
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: `
      varying vec3 way;
      varying vec3 eye;
      varying float near;
      void main() {
        float soft = pow(abs(dot(normalize(way), normalize(eye))), 1.6);
        gl_FragColor = vec4(vec3(.72, .87, 1.) * .3 * soft * pow(max(near, 0.), 1.9), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(cone, light);
}

function halo(r: number) {
  const disc = new THREE.RingGeometry(0, r, 32, 8);
  const { position } = disc.attributes;
  const colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const far = Math.hypot(position.getX(i), position.getY(i)) / r;
    const fade = 0.75 * hill(far, 0, 0.36) * (1 - far);
    colours.set([fade * 0.7, fade * 0.86, fade], i * 3);
  }
  disc.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return disc;
}

/** The light at the end of his wand sweeps the sky. */
export function wandLight({ group, fine, kit, onTick }: Stage, [x, y, z]: Point) {
  const air = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const at: Point = [x + TIP[0], y + TIP[1], z + TIP[2]];
  const [ray, glow] = [beam(fine), new THREE.Mesh(halo(3.4), air)];
  ray.name = 'wand-beam';
  glow.name = 'wand-halo';
  ray.position.set(...at);
  glow.position.set(at[0], at[1], at[2] + 0.2);
  group.add(ray, glow);
  kit.ball('glow', lit(0xd9ecff, 5), at, [0.17, 0.17, 0.17]);
  kit.light({ colour: 0xcfe4ff, intensity: 2.2, reach: 16, size: 0.4 }, at);

  const [down, way] = [new THREE.Vector3(0, -1, 0), new THREE.Vector3()];
  onTick((t) => {
    const turn = t * 0.24;
    way.set(Math.sin(turn), 0.2 + 0.1 * Math.sin(t * 0.17), Math.cos(turn) * 0.75).normalize();
    ray.quaternion.setFromUnitVectors(down, way);
    glow.scale.setScalar(1 + 0.08 * Math.sin(t * 2.3) + 0.04 * Math.sin(t * 7.1));
  });
}

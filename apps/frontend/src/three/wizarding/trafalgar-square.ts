import * as THREE from 'three';
import { darker, WHOLE } from '../court-kit';
import { PEA } from '../goods-shapes';
import { patchMaterial } from '../material-patch';
import { modelled } from '../modelled';
import { nameBoard } from '../name-board';
import { bevelled } from '../street-furniture';
import type { Point, StreetKit } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { chess, knightsAhead } from './trafalgar-square-chess';
import { wandLight, wizard } from './trafalgar-square-wizard';

const COLUMN: Point = [0, 17.34, -26];
const NOTICE = [4.6, 0.08, -6.5, -0.4] as const;

function easel(kit: StreetKit) {
  const [oak, brass] = [0x5a3c26, 0xc9973f];
  const beam = (size: Point, at: Point, tilt?: Point, colour = oak) =>
    kit.shape(bevelled(...size, 0.012), 'solid', colour, at, WHOLE, tilt);
  beam([1.86, 0.96, 0.05], [0, 1.02, 0.06], undefined, darker(oak, 0.7).getHex());
  for (const y of [0.55, 1.49]) beam([1.94, 0.08, 0.1], [0, y, 0.065]);
  for (const side of [-1, 1]) {
    beam([0.08, 1.02, 0.1], [side * 0.93, 1.02, 0.065]);
    beam([0.09, 1.66, 0.08], [side * 0.72, 0.8, -0.02], [-0.03, 0, side * -0.04]);
    kit.shape(PEA, 'solid', brass, [side * 0.93, 1.57, 0.065], [0.055, 0.055, 0.055]);
  }
  beam([0.08, 1.52, 0.07], [0, 0.72, -0.3], [0.38, 0, 0]);
  beam([1.36, 0.07, 0.05], [0, 0.32, -0.03]);
}

/** The lions watch the game. */
function wakeLions({ london, onTick }: Stage) {
  const clock = { value: 0 };
  const bronze = new Set<THREE.Material>();
  london.traverse((part) => {
    if (part.name === 'landseer-lions' && part instanceof THREE.Mesh) bronze.add(part.material);
  });
  for (const material of bronze)
    patchMaterial(material, 'royal:lions', (shader) => {
      shader.uniforms.watching = clock;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float watching;
          mat2 crane(vec3 p, float side) {
            float beat = watching * .42 + side * .9;
            float turn = .78 * smoothstep(-.55, .55, sin(beat)) - .39 + .1 * sin(watching * .9 + side);
            float held = turn * smoothstep(.25, 1.15, p.z) * smoothstep(.95, 1.75, p.y);
            return mat2(cos(held), -sin(held), sin(held), cos(held));
          }`
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
          mat2 neck = crane(position, sign(instanceMatrix[3].x));
          objectNormal.xz = neck * objectNormal.xz;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          transformed.xz = neck * (transformed.xz - vec2(0., .75)) + vec2(0., .75);`
        );
    });
  onTick((t) => {
    clock.value = t;
  });
}

export const trafalgarSquare: Restyle = {
  *add(stage) {
    const { kit, atlas, fine } = stage;
    yield* knightsAhead(fine);
    const notice = modelled((notes) => notes.at(...NOTICE, () => easel(notes)));
    yield;
    const beside = new THREE.Object3D();
    beside.position.set(NOTICE[0], NOTICE[1], NOTICE[2]);
    beside.rotation.y = NOTICE[3];
    stage.group.add(beside);
    chess(
      stage,
      [wizard(fine).translate(...COLUMN), notice],
      [{ of: beside, at: [-0.75, -0.38, 0, 0.38, 0.75].map((x) => [x, 0, 0]), wide: 0.2, tall: 1.6 }]
    );
    yield;
    wandLight(stage, COLUMN);
    wakeLions(stage);

    const sign = atlas.cell('white-to-move', 400, 200, (ctx, glow, w, h) => {
      nameBoard({ text: '', field: '#2c1f2e', ink: '#f2ddb0', edge: '#b98a42', font: '{} Georgia' })(ctx, glow, w, h);
      for (const layer of [ctx, glow]) {
        layer.globalAlpha = layer === glow ? 0.5 : 1;
        layer.fillStyle = '#f2ddb0';
        layer.textAlign = 'center';
        layer.textBaseline = 'middle';
        layer.font = '700 50px Georgia, serif';
        layer.fillText('WHITE TO MOVE', w / 2, 74, w * 0.86);
        layer.font = 'italic 34px Georgia, serif';
        layer.fillText('since 1843. No hints, please.', w / 2, 136, w * 0.86);
      }
    });
    kit.at(...NOTICE, () => kit.pane(sign, 0, 0.59, 0.096, 1.7, 0.85));
  },
};

import * as THREE from 'three';
import { patchMaterial } from '../material-patch';
import { modelled } from '../modelled';
import { nameBoard } from '../name-board';
import type { Point } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { chess } from './trafalgar-square-chess';
import { wandLight, wizard } from './trafalgar-square-wizard';

const COLUMN: Point = [0, 17.34, -26];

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
  add: (stage) => {
    const { kit, atlas, fine } = stage;
    const notice = modelled((notes) => {
      notes.at(4.6, 0.08, -6.5, -0.4, () => {
        notes.box('solid', 0x4b3322, [0, 0, 0], [0.12, 0.7, 0.1]);
        notes.box('solid', 0x4b3322, [0, 0.55, 0.06], [1.78, 0.94, 0.06]);
      });
    });
    chess(stage, [wizard(fine).translate(...COLUMN), notice]);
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
    kit.at(4.6, 0.08, -6.5, -0.4, () => {
      kit.pane(sign, 0, 0.59, 0.125, 1.7, 0.85);
    });
  },
};

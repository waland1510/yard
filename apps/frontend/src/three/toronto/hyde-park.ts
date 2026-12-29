import * as THREE from 'three';
import { seasonNow } from '../foliage-season';
import { DRUM } from '../front-shapes';
import { patchMaterial } from '../material-patch';
import { WATER_LEVEL } from '../serpentine';
import { clearBoxes, isUpright } from '../stagecraft/notting-hill-boards';
import { DOME, lit, type StreetKit, tinted } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { geese, lastFerry, swanBoats } from './hyde-park-boats';
import { CAR_RED, CONCRETE, cnTower, condo, condoPicture, crane, postedSign } from './pieces';
import { notice, shopBoard } from './signs';

const SHORE = -50;
const LIMESTONE = 0xb7a98e;
const hsl = { h: 0, s: 0, l: 0 };

const TOWERS = [
  [-31, 13, 4.4],
  [-26, 19, 3.6],
  [-21.4, 11, 4.2],
  [-17, 17, 3.4],
  [-12.6, 13.5, 3.8],
  [-8.6, 20, 3.2],
  [0.4, 16, 3.6],
  [4.6, 21, 3.4],
  [8.8, 12, 4],
  [13, 18, 3.4],
  [17.4, 14, 4.2],
  [22, 20, 3.4],
  [27, 12, 4.4],
  [32, 16, 3.8],
] as const;

const TAPER = new THREE.CylinderGeometry(0.7, 1, 1, 6, 1, true).translate(0, 0.5, 0);

function skyline({ kit, atlas, fine }: Stage) {
  const glass = atlas.cell('condo', 128, 256, condoPicture);
  kit.box('trim', CONCRETE, [0, -0.2, SHORE - 4], [110, 1.1, 10]);
  TOWERS.forEach(([x, height, wide], i) => {
    condo(
      kit,
      glass,
      [x, 0.8, SHORE - 2 - (i % 3) * 1.6],
      [wide, height, wide],
      tinted(0xffffff, 0.8 + (i % 4) * 0.12)
    );
  });
  cnTower(kit, [-4.1, 0.8, SHORE - 1.5], 31);
  crane(kit, [2.6, 0.8, SHORE - 6], 24, 0.25);
  if (fine) crane(kit, [-14.6, 0.8, SHORE - 6], 21, 2.7);
}

function lighthouse(kit: StreetKit) {
  kit.at(6.3, WATER_LEVEL, -31, 0.3, () => {
    for (const [x, z, size] of [
      [0, 0, 2.6],
      [-1.8, 0.8, 1.3],
      [1.9, 0.5, 1.5],
      [0.6, 1.9, 1.1],
    ])
      kit.clump('solid', 0x6d6a62, [x, -0.1, z], [size, size * 0.34, size], x);
    kit.shape(TAPER, 'trim', LIMESTONE, [0, 0.5, 0], [1.45, 7, 1.45]);
    for (const y of [2.4, 4.4, 6]) kit.box('trim', 0x33302c, [0, y, 1.02 - (y - 2.4) * 0.06], [0.34, 0.6, 0.2]);
    kit.box('trim', CAR_RED, [0, 0.6, 1.2], [0.7, 1.3, 0.24]);
    kit.shape(DRUM, 'trim', CAR_RED, [0, 7.5, 0], [1.35, 0.2, 1.35]);
    kit.shape(DRUM, 'glow', lit(0xffe2a0, 1.7), [0, 7.7, 0], [0.62, 1.05, 0.62]);
    for (let i = 0; i < 8; i++) {
      const [c, s] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)];
      kit.post('trim', CAR_RED, [c * 0.7, 7.7, s * 0.7], 0.05, 1.1);
      kit.post('trim', CAR_RED, [c * 1.25, 7.7, s * 1.25], 0.035, 0.6);
    }
    kit.shape(DRUM, 'trim', CAR_RED, [0, 8.25, 0], [1.28, 0.06, 1.28]);
    kit.shape(DOME, 'trim', CAR_RED, [0, 8.8, 0], [0.95, 0.7, 0.95]);
    kit.post('trim', CAR_RED, [0, 9.4, 0], 0.05, 0.8);
  });
}

const WET = [0.03, 0.25].map((above) => (WATER_LEVEL + above).toFixed(2)).join(', ');

/** Snow follows flat facets, which show as white triangles on a lawn as coarse as this one. */
function roundSnow(london: THREE.Object3D) {
  const lawn = london.getObjectByName('park-banks');
  if (!(lawn instanceof THREE.Mesh) || !(lawn.material instanceof THREE.MeshStandardMaterial)) return;
  patchMaterial(lawn.material, 'snow:round', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <metalnessmap_fragment>',
      THREE.ShaderChunk.metalnessmap_fragment.replace(
        'float coverAway',
        `coverRise = inverseTransformDirection( normalize( vNormal ), viewMatrix ).y * smoothstep( ${WET}, coverAt.y );
    float coverAway`
      )
    );
  });
}

export const hydePark: Restyle = {
  paint: (colour, { name, ground, glows }) => {
    if (name !== '' || ground || glows || seasonNow()) return;
    colour.getHSL(hsl, THREE.SRGBColorSpace);
    if (hsl.s > 0.4 && (hsl.h > 0.9 || hsl.h < 0.05)) colour.setHSL(0.27, 0.36, hsl.l * 0.85, THREE.SRGBColorSpace);
  },
  add: (stage) => {
    const { kit, atlas, london, onTick } = stage;
    clearBoxes(london, (_, y, z) => z < -46.5 && z > -53 && y < 9);
    roundSnow(london);
    skyline(stage);
    lighthouse(kit);
    const dock = atlas.cell(
      'dock',
      360,
      220,
      notice({ title: 'CENTRE ISLAND', lines: ['LAST FERRY', 'JUST LEFT'], band: '#1d57a8' })
    );
    if (isUpright()) postedSign(kit, dock, [-0.95, 0.17, -6.6], [1.75, 1.07], 1.15, 0.12);
    else postedSign(kit, dock, [-3.5, 0.17, -6.35], [2.7, 1.65], 0.9, 0.35);
    kit.box('solid', 0x9a7750, [3.3, 0.17, -6.5], [1.5, 0.76, 0.7]);
    kit.pane(
      atlas.cell('captain', 280, 110, shopBoard('CAPTAIN', '#1c2a4a', '#ffffff', 0)),
      3.3,
      0.25,
      -6.13,
      1.44,
      0.6
    );
    const moving = [swanBoats(stage), lastFerry(stage), geese(stage)];
    onTick((t, visitSeconds = t) => {
      for (const move of moving) move(visitSeconds);
    });
  },
};

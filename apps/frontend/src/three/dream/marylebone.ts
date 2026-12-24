import * as THREE from 'three';
import { CONE, DISC, DRUM } from '../front-shapes';
import { PAVING, TABLE_TOP } from '../marylebone-diners';
import { SMOKING } from '../marylebone-houses';
import { nameBoard } from '../name-board';
import { shopBoards } from '../stagecraft/marylebone-boards';
import type { Ctx, Painter } from '../street-atlas';
import type { Point, StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { heartSmoke } from './baker-street-hearts';
import { giantCupcake, macarons } from './marylebone-cupcake';
import { waitingPoodle } from './marylebone-poodle';

const hsl = { h: 0, s: 0, l: 0 };
const PALE_BRICK = new THREE.Color(2.5, 1.85, 2);
const [WIDE, TALL] = [900, 86];

const board = (text: string, field: string) =>
  nameBoard({
    text: `♥ ${text} ♥`,
    field,
    ink: '#ffffff',
    edge: '#ffe3ef',
    font: 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive',
    size: 0.84,
    glow: 0.4,
  });

const chalk: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#ff5fa8';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  const draw = (layer: Ctx) => {
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.fillStyle = '#ffffff';
    for (const [text, y, size] of [
      ['Cake', 0.15, 0.21],
      ['first.', 0.32, 0.21],
      ['Questions', 0.54, 0.125],
      ['later.', 0.66, 0.125],
    ] as const) {
      layer.font = `italic 700 ${h * size}px Georgia, serif`;
      layer.fillText(text, w / 2, h * y, w * 0.8);
    }
    layer.font = `${h * 0.17}px Georgia, serif`;
    layer.fillText('♥', w / 2, h * 0.85);
  };
  draw(ctx);
  glow.globalAlpha = 0.35;
  draw(glow);
};

/** The plain tier's bricks are a dark red picture, which a tint alone leaves dark red. */
function whitewash(london: THREE.Group) {
  london.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const { material }: { material: THREE.Material | THREE.Material[] } = part;
    if (!(material instanceof THREE.MeshStandardMaterial) || !material.emissiveMap) return;
    material.color.setRGB(3.6, 5.2, 6.8);
    material.emissive.setRGB(0.5, 0.7, 0.95);
  });
}

function cakeStand(kit: StreetKit, [x, y, z]: Point) {
  kit.rod('trim', 0xe8b04a, [x, y, z], [x, y + 0.72, z], 0.012);
  kit.ball('trim', 0xe8b04a, [x, y + 0.74, z], [0.03, 0.03, 0.03]);
  const treats = [0xff8fc0, 0x8fe0d0, 0xffd98a, 0xc9b2f5];
  for (const [tier, r] of [0.27, 0.2, 0.13].entries()) {
    const up = y + 0.04 + tier * 0.25;
    kit.shape(DRUM, 'solid', 0xffffff, [x, up, z], [r, 0.018, r]);
    kit.shape(DISC, 'solid', 0xffffff, [x, up + 0.019, z], [r, r, 1], [-Math.PI / 2, 0, 0]);
    const cakes = kit.fine ? 7 - tier * 2 : 3;
    for (let i = 0; i < cakes; i++) {
      const angle = (i / cakes) * Math.PI * 2 + tier;
      const [cx, cz] = [x + Math.sin(angle) * r * 0.72, z + Math.cos(angle) * r * 0.72];
      kit.shape(DRUM, 'trim', 0xfff1e4, [cx, up + 0.02, cz], [0.042, 0.05, 0.042]);
      kit.shape(CONE, 'trim', treats[(i + tier) % 4], [cx, up + 0.065, cz], [0.055, 0.085, 0.055]);
      if (kit.fine) kit.bud('trim', 0xe0103c, [cx, up + 0.15, cz], 0.016, i);
    }
  }
}

export const marylebone: Restyle = {
  atlas: [1024, 512],
  without: ['cafe-steam'],
  paint: (colour, { name, pictured, glows, ground }) => {
    if (name === 'set-leaf') {
      colour.getHSL(hsl, THREE.SRGBColorSpace);
      if (hsl.s > 0.12) colour.setHSL(0.94, 0.74, 0.7 + hsl.l * 0.22, THREE.SRGBColorSpace).multiplyScalar(1.45);
    } else if (!name && pictured && !glows && !ground) colour.lerp(PALE_BRICK, 0.55);
  },
  add: (stage) => {
    const { kit, atlas, fine, london } = stage;
    if (!fine) whitewash(london);
    shopBoards(kit, {
      books: atlas.cell('books', WIDE, TALL, board('Love Stories', '#5fb6e0')),
      cafe: atlas.cell('cafe', WIDE, TALL, board('Pâtisserie Lark', '#e23f8f')),
      bakery: atlas.cell('bakery', WIDE, TALL, board('Rose & Rye', '#d81b78')),
      menu: atlas.cell('menu', 150, 210, chalk),
    });
    giantCupcake(stage, [-1.3, 11.3, -16.7]);
    macarons(
      stage,
      [5.35, 0.05, -11.7],
      [
        [0.35, -9.85],
        [1.25, -9.5],
        [2.15, -9.85],
      ]
    );
    cakeStand(kit, [1.24, PAVING + TABLE_TOP, -10.41]);
    waitingPoodle(stage, [-2.05, 0.05, -9.5], Math.PI / 2 - 0.25, 1.05, [-0.86, 0.9, -9.55]);
    heartSmoke(
      stage,
      SMOKING.map(([x, y, z]): Point => [x, y, z - 15.4]),
      4,
      4,
      0.8
    );
  },
};

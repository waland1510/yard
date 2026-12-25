import * as THREE from 'three';
import { bystanders } from '../bystanders';
import { paintTexture } from '../canvas-textures';
import { markRestless } from '../mesh-flags';
import { CENTRE, RADIUS } from '../oxford-lights';
import { clearOut } from '../stagecraft/camden-market-tools';
import { clearBoxes } from '../stagecraft/notting-hill-boards';
import { curvedSign } from '../stagecraft/oxford-circus-corner';
import { relit } from '../stagecraft/piccadilly-circus-plan';
import type { Painter } from '../street-atlas';
import { DOME, lit } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { stalledTower } from './oxford-circus-tower';
import { CAR_RED, condoPicture, cone, DARK, raccoon, SAFETY, STEEL } from './pieces';
import { lamplit, ledBoard, shopBoard } from './signs';

const PAVED = 0.055;
const EXCUSES = ['DELAYED BY A LEAF', 'DELAYED BY A RACCOON', 'DELAYED BY THE LAST DELAY', 'SORRY  SORRY  SORRY'];
const BAND = { y: 4.98, height: 2.98, span: 1.5, out: 0.34 } as const;
const STAIR = { z: -10.5, wide: 2.9, deep: 1.7, tall: 2.75 };
const AMBER = new THREE.Color(0xffc46b);

/** One long strip of excuses, of which the corner shows a third. */
function excuses({ group, keep, fine }: Stage) {
  const [w, h] = fine ? [4096, 132] : [2048, 66];
  const strip = keep(
    paintTexture(w, h, (ctx) => {
      const quiet = document.createElement('canvas').getContext('2d');
      if (quiet) ledBoard([EXCUSES.join('   *   ').concat('   *   ')])(ctx, quiet, w, h);
    })
  );
  strip.wrapS = THREE.RepeatWrapping;
  strip.repeat.x = 0.26;
  const r = RADIUS + BAND.out;
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, BAND.height, 60, 1, true, -BAND.span / 2, BAND.span),
    new THREE.MeshBasicMaterial({ map: strip, color: lit(0xffffff, 1.7) })
  );
  band.name = 'excuses';
  band.position.set(0, BAND.y + BAND.height / 2, -CENTRE);
  markRestless(band);
  group.add(band);
  return (t: number) => {
    strip.offset.x = (t * 0.012 - 0.006) % 1;
  };
}

/** The plain tier's drum is a stack of closed rings, which go whole or stay whole. */
function clearDrum(london: THREE.Group, above: (x: number, y: number, z: number) => boolean) {
  clearBoxes(london, above);
  for (const ring of [...london.children])
    if (ring instanceof THREE.Mesh && ring.geometry instanceof THREE.CylinderGeometry)
      if (ring.position.y > 8.45 || ring.position.y === 6) {
        ring.removeFromParent();
        ring.geometry.dispose();
      }
}

/** What the wet road mirrors: an amber band and warm doors in place of London's name. */
function amberPuddles({ london, keep }: Stage) {
  const road = london.getObjectByName('neon-reflection');
  if (!(road instanceof THREE.Mesh && road.material instanceof THREE.ShaderMaterial)) return;
  road.material.uniforms.front.value = keep(
    paintTexture(256, 128, (ctx) => {
      ctx.fillStyle = '#0a0b10';
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = '#ffb81c';
      for (let i = 0; i < 24; i++) if (i % 7 !== 3) ctx.fillRect(8 + i * 10, 48, 7, 20);
      ctx.fillStyle = '#ffe2b0';
      ctx.fillRect(88, 98, 80, 26);
    })
  );
}

const stairSign: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#f7f4ea';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#b3262a';
  ctx.fillRect(0, 0, w, h * 0.56);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [text, ink, y, size] of [
    ['SUBWAY', '#ffffff', 0.3, 0.48],
    ['ONE IN, NONE OUT', '#17130f', 0.8, 0.36],
  ] as const) {
    ctx.fillStyle = ink;
    ctx.font = `800 ${h * size}px "Gill Sans", "Trebuchet MS", sans-serif`;
    ctx.fillText(text, w / 2, h * y, w * 0.94);
  }
};

function subway({ kit, atlas }: Stage) {
  const { z, wide, deep, tall } = STAIR;
  const [front, back] = [z + deep / 2, z - deep / 2];
  for (let i = 0; i < 4; i++) {
    kit.box('trim', i % 2 ? 0x1a1d21 : 0x2a2e33, [0, PAVED, front - 0.22 - i * 0.42], [wide - 0.3, 0.02, 0.4]);
    kit.box('trim', 0xe9b23c, [0, PAVED + 0.02, front - 0.05 - i * 0.42], [wide - 0.3, 0.012, 0.07]);
  }
  kit.box('trim', DARK, [0, PAVED, back], [wide, tall, 0.1]);
  for (const side of [-1, 1]) {
    const x = (side * wide) / 2;
    kit.box('trim', CAR_RED, [x, PAVED, z], [0.12, 0.95, deep]);
    kit.rod('trim', STEEL, [x, 1.12, front], [x, 1.12, back], 0.035);
    for (const post of [front, back]) kit.post('trim', STEEL, [x, PAVED, post], 0.05, tall);
  }
  kit.box('trim', 0xe6e3da, [0, PAVED + tall, z], [wide + 0.4, 0.14, deep + 0.4]);
  kit.box('trim', DARK, [0, PAVED + tall + 0.14, front + 0.02], [wide + 0.3, 0.86, 0.14]);
  kit.pane(
    atlas.cell('subway', 440, 118, lamplit(stairSign, 0.3)),
    0,
    PAVED + tall + 0.17,
    front + 0.1,
    wide + 0.2,
    0.8
  );
  raccoon(kit, [2.55, PAVED, front - 0.75], { size: 1.3, yaw: -0.35 });
  kit.shape(DOME, 'trim', SAFETY, [2.53, PAVED + 0.95, front - 0.69], [0.26, 0.19, 0.26]);
  for (const x of [-2.05, 1.95]) cone(kit, [x, PAVED, front - 0.1], 1.1);
}

const swapping = [
  { at: [-0.85, -9.75], yaw: Math.PI, wears: { rucksack: 0x2f3a45 } },
  { at: [0.05, -9.8], yaw: Math.PI + 0.2, woman: true },
  { at: [0.9, -9.7], yaw: Math.PI - 0.2 },
  { at: [-0.45, -10.55], yaw: 0.1, woman: true },
  { at: [0.45, -10.6], yaw: -0.1 },
  { at: [1.05, -10.8], yaw: 0, woman: true },
  { at: [-1.05, -10.85], yaw: 0.15 },
] as const;

export const oxfordCircus: Restyle = {
  paint: (colour, { glows }) => {
    if (!glows) return;
    const [low, high] = [Math.min(colour.r, colour.g, colour.b), Math.max(colour.r, colour.g, colour.b)];
    if (colour.b > low * 1.6 && high > 0.3) colour.copy(AMBER).multiplyScalar(high * 0.6);
  },
  without: ['oxford-painted-front', 'oxford-ribbon', 'oxford-searchlight', 'oxford-shop-name', 'oxford-marquee'],
  atlas: [1024, 512],
  add: (stage) => {
    const { kit, atlas, group, london, quality, fine, onTick } = stage;
    relit(london, [0xffd29a, 0xdce8ff], 0.7);
    const above = (x: number, y: number, z: number) => y > 8.45 && Math.hypot(x, z + CENTRE) < RADIUS + 3;
    clearOut(london, above);
    if (!fine) clearDrum(london, above);
    amberPuddles(stage);
    const glass = atlas.cell('glass', 256, 256, condoPicture);
    const drum = new THREE.CylinderGeometry(RADIUS, RADIUS, 1, 40, 1, false, -0.8, 1.6).translate(0, 0.5, 0);
    kit.shape(drum, 'trim', 0x4a545c, [0, 8.1, -CENTRE], [1.03, 0.34, 1.03]);
    if (!fine) {
      kit.shape(drum, 'trim', 0x55616a, [0, 0, -CENTRE], [1, 8.2, 1]);
      for (const side of [-1, 1])
        curvedSign(kit, glass, { out: 0.06, span: 0.5, at: side * 0.52, y: 0.4, height: 2.8 });
    }
    drum.dispose();
    stalledTower(kit, glass, atlas.cell('soon', 700, 102, shopBoard('OPENING SOON SINCE 2015', '#1d57a8', '#ffffff')));
    const canopy = atlas.cell('canopy', 64, 16, shopBoard('', '#17233a', '#ffb81c'));
    curvedSign(kit, canopy, { out: 1.7, span: 0.448, y: 3.2, height: 0.95 });

    for (const [side, text] of [
      [-1, 'CONDOS'],
      [1, 'MORE CONDOS'],
    ] as const)
      curvedSign(kit, atlas.cell(text, 400, 82, shopBoard(text, '#17233a', '#ffffff')), {
        out: 0.3,
        span: 0.3,
        at: side * 0.6,
        y: 3.4,
        height: 0.92,
      });
    subway(stage);
    onTick(excuses(stage));
    onTick(bystanders(group, { seed: 12, quality, wardrobe: 'toronto', ground: PAVED, people: swapping }));
  },
};

import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { DRUM } from '../front-shapes';
import { dyeRiver } from '../stagecraft/battersea-river';
import { craft } from '../stagecraft/tower-bridge-craft';
import type { Painter } from '../street-atlas';
import { DOME, type StreetKit, tinted } from '../street-kit';
import type { Restyle } from '../world-set';
import { brokenGlass, CHIMNEY, chimney, FRONT, powerHouse, pylon, silos } from './battersea-hearn';
import { condo, condoPicture, DARK, SAFETY, STEEL } from './pieces';
import { rocco } from './rocco';
import { raze } from './tower-hill-raze';

const SANS = '"Gill Sans", "Trebuchet MS", "Helvetica Neue", sans-serif';
const DROPPED = ['ICE RINK', 'FILM STUDIO', 'OPERA HOUSE'];

const comingSoon: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#f3ead2';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#c23a2a';
  ctx.fillRect(0, h * 0.66, w, h * 0.34);
  glow.globalAlpha = 0.42;
  glow.fillStyle = '#f3ead2';
  glow.fillRect(0, 0, w, h * 0.66);
  for (const layer of [ctx, glow]) {
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.fillStyle = '#23303a';
    layer.font = `800 ${h * 0.46}px ${SANS}`;
    layer.fillText('COMING SOON', w / 2, h * 0.36, w * 0.92);
    layer.fillStyle = '#fff6e0';
    layer.font = `800 ${h * 0.27}px ${SANS}`;
    layer.fillText('SINCE 1983', w / 2, h * 0.84, w * 0.8);
  }
};

const proposal = (ctx: CanvasRenderingContext2D) => {
  const { width: w, height: h } = ctx.canvas;
  ctx.fillStyle = '#fbfaf4';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1c2530';
  ctx.fillRect(0, 0, w, h * 0.25);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${h * 0.17}px ${SANS}`;
  ctx.fillText('BIG PLANS', w / 2, h * 0.135, w * 0.9);
  DROPPED.forEach((plan, i) => {
    const y = h * (0.35 + i * 0.155);
    ctx.fillStyle = '#7d8790';
    ctx.font = `700 ${h * 0.125}px ${SANS}`;
    ctx.fillText(plan, w / 2, y, w * 0.86);
    const half = Math.min(w * 0.43, ctx.measureText(plan).width / 2) + w * 0.03;
    ctx.strokeStyle = '#d2281e';
    ctx.lineWidth = h * 0.024;
    ctx.beginPath();
    ctx.moveTo(w / 2 - half, y + h * 0.02);
    ctx.lineTo(w / 2 + half, y - h * 0.03);
    ctx.stroke();
  });
  ctx.fillStyle = '#17723c';
  ctx.font = `800 ${h * 0.2}px ${SANS}`;
  ctx.fillText('CONDOS?', w / 2, h * 0.87, w * 0.9);
};

const SIGN = { wide: 2.5, tall: 2.15, lift: 2.75 };

function planner(kit: StreetKit) {
  const { wide, tall, lift } = SIGN;
  const top = lift + tall + 0.04;
  for (const side of [-1, 1]) kit.box('solid', 0x9a7a52, [side * 0.95, 0, -0.1], [0.12, lift + tall, 0.12]);
  kit.slab('solid', DARK, [0, lift + tall / 2, -0.03], [wide + 0.1, tall + 0.1, 0.05]);
  rocco(kit, [0.55, top, -0.05], { size: 0.95, yaw: 0.1 });
  kit.at(0.55, top, -0.05, 0.1, () => {
    kit.shape(DOME, 'solid', SAFETY, [0, 0.69, 0.04], [0.19, 0.17, 0.19]);
    kit.shape(DRUM, 'solid', SAFETY, [0, 0.68, 0.07], [0.23, 0.025, 0.23]);
    kit.rod('solid', 0x3f78c4, [-0.3, 0.2, 0.26], [0.34, 0.32, 0.26], 0.045);
    kit.rod('solid', 0xffffff, [-0.32, 0.196, 0.26], [-0.28, 0.204, 0.26], 0.05);
  });
}

function proposalSign(fine: boolean, map: THREE.Texture) {
  const sign = craft('proposal-sign', fine, 0.12, planner);
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(SIGN.wide, SIGN.tall),
    new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3 })
  );
  sheet.position.set(0, SIGN.lift + SIGN.tall / 2, 0.005);
  sign.add(sheet);
  sign.position.set(-5.05, 0.2, -7.1);
  sign.rotation.y = 0.24;
  return sign;
}

export const battersea: Restyle = {
  without: ['battersea-power-station'],
  atlas: [1024, 512],
  add: ({ kit, atlas, group, london, fine, onTick, keep }) => {
    raze(london, ({ z }) => z < -47);
    const glass = [
      atlas.cell('dark-glass', 64, 240, brokenGlass(false)),
      atlas.cell('party-glass', 64, 240, brokenGlass(true)),
    ] as const;
    const board = atlas.cell('coming-soon', 640, 236, comingSoon);
    const towers = atlas.cell('condo', 128, 240, condoPicture);

    powerHouse(kit, glass);
    chimney(kit, CHIMNEY);
    kit.box('solid', DARK, [-9.6, 6.2, FRONT + 0.9], [20.8, 8, 0.3]);
    kit.pane(board, -9.6, 6.4, FRONT + 1.08, 20.4, 7.6);
    for (let i = 0; i < 5; i++)
      kit.rod('solid', STEEL, [-17.6 + i * 4, 14.2, FRONT + 0.9], [-17.6 + i * 4, 14.7, FRONT + 2.2], 0.06);

    kit.box('trim', 0x3a3634, [0, 0.6, -66], [230, 0.5, 40], 0x4a4340);
    pylon(kit, [-37, 1, -58], 23);
    pylon(kit, [-62, 1, -74], 23);
    pylon(kit, [52, 1, -62], 23);
    silos(kit, [58, 1, -72], 5, 13);
    const skyline = [
      [-96, 24, 8],
      [-86, 32, 7],
      [-77, 21, 9],
      [-54, 27, 7],
      [84, 25, 8],
      [94, 18, 8],
    ];
    for (const [x, h, w] of fine ? skyline : skyline.slice(1, 5))
      condo(kit, towers, [x, 1, -84], [w, h, w], tinted(0xffffff, 0.75));
    for (const [x, size] of [
      [-31, 3.6],
      [-41, 2.8],
      [43, 3.2],
    ])
      kit.shape(DOME, 'trim', 0x8f8d92, [x, 1.05, -47], [size * 1.5, size, size]);
    london.add(proposalSign(fine, keep(paintTexture(560, 480, proposal))));

    dyeRiver(
      london,
      [0x05060a, 0x05060a],
      [
        { x: -9.6, y: 10.2, colour: 0xf3dcb0, strength: 0.42, tight: 0.13 },
        { x: 9, y: 6, colour: 0xff7a4a, strength: 0.5, tight: 0.25 },
      ],
      { x: CHIMNEY.x * 0.74, y: 24, colour: 0xc9ccca, strength: 0.32, tight: 0.24 }
    );
    onTick(() => {
      const size = Math.min(1, (window.innerWidth / window.innerHeight) * 1.156);
      group.scale.setScalar(size);
      group.position.z = FRONT * (1 - size);
    });
  },
};

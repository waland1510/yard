import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { modelled } from '../modelled';
import { makeRng, pickFloat } from '../rng';
import { hangBanners } from '../stagecraft/natural-history-museum-banners';
import type { Ctx, Painter } from '../street-atlas';
import { BULB, lit } from '../street-kit';
import { type Inlay, inlaid } from '../wizard-lathe';
import type { Restyle, Stage } from '../world-set';
import { restlessExhibits } from './natural-history-museum-cases';
import { dragon } from './natural-history-museum-dragon';
import { headAhead } from './natural-history-museum-skull';

const GOLD = '#f0c878';

function banner(ctx: Ctx) {
  const [w, h] = [512, 1152];
  const silk = ctx.createLinearGradient(0, 0, 0, h);
  silk.addColorStop(0, '#2a0f1e');
  silk.addColorStop(1, '#5c1a2c');
  ctx.fillStyle = silk;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 5;
  ctx.strokeRect(16, 14, w - 32, h - 28);
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 26, w - 56, h - 52);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 84px Georgia, serif';
  for (const [i, line] of ['Natural', 'History', 'Museum'].entries()) ctx.fillText(line, w / 2 + 14, 214 + 95 * i, 400);
  ctx.save();
  ctx.translate(112, 122);
  ctx.rotate(-0.16);
  ctx.fillStyle = ctx.strokeStyle = '#8dff8a';
  ctx.font = 'italic 700 84px "Bradley Hand", "Brush Script MT", cursive';
  ctx.fillText('un', 0, 0);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-34, 74);
  ctx.lineTo(-12, 26);
  ctx.lineTo(12, 74);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(w / 2, 700);
  for (let row = -5; row <= 5; row++) {
    for (let k = -5; k <= 5; k++) {
      const [x, y] = [(k + (row % 2 ? 0.5 : 0)) * 46, row * 36];
      if (Math.hypot(x, y * 1.05) > 205) continue;
      ctx.beginPath();
      ctx.arc(x, y, 27, 0, Math.PI);
      ctx.fillStyle = (row + k) % 2 ? '#7a5230' : '#94683a';
      ctx.fill();
      ctx.strokeStyle = '#3a1c18';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.moveTo(-160, 0);
  ctx.quadraticCurveTo(0, -152, 160, 0);
  ctx.quadraticCurveTo(0, 152, -160, 0);
  ctx.fillStyle = '#160a0c';
  ctx.fill();
  const iris = ctx.createRadialGradient(0, 0, 6, 0, 0, 74);
  iris.addColorStop(0, '#fff27a');
  iris.addColorStop(0.6, '#9be24c');
  iris.addColorStop(1, '#2c6a34');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(0, 0, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0c0608';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 66, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = GOLD;
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText('MIND THE TAIL', w / 2, 1048, 420);
}

const card =
  (title: string, line: string, size: number): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#1c1016';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = h * 0.02;
    ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
    for (const layer of [ctx, glow]) {
      layer.fillStyle = layer === ctx ? '#ffe2a4' : '#b89a60';
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `700 ${h * size}px Georgia, serif`;
      layer.fillText(title, w / 2, h * 0.4, w * 0.88);
      layer.font = `italic ${h * 0.2}px Georgia, serif`;
      layer.fillText(line, w / 2, h * 0.74, w * 0.88);
    }
  };

const CANDLE: readonly Inlay[] = [
  [0, 0, 0x8a6a40],
  [0.05, 0.004, 0x9c7a4c],
  [0.056, 0.02, 0xb8965e],
  [0.054, 0.2, 0xe2c78e],
  [0.056, 0.32, 0xffe2ac],
  [0.066, 0.36, 0xfff0c8],
  [0.062, 0.41, 0xfff4d4],
  [0.05, 0.425, 0xffe9b4],
  [0.03, 0.405, 0xffcf7c],
  [0, 0.4, 0xffcf7c],
];

function floatingCandles({ group, fine, rng, onTick }: Stage) {
  const shape = modelled((kit) => {
    const wax = inlaid(CANDLE, fine ? 8 : 5);
    kit.shape(wax, 'solid', 0xffffff, [0, 0, 0], WHOLE);
    wax.dispose();
    kit.rod('solid', 0x2a1c14, [0, 0.42, 0], [0.004, 0.47, 0], 0.006);
    kit.shape(BULB, 'solid', lit(0xffb84e, 3.4), [0, 0.55, 0], [0.04, 0.12, 0.04]);
  });
  const own = makeRng(Math.floor(rng() * 1e6));
  const spots = Array.from({ length: fine ? 96 : 44 }, () => ({
    x: pickFloat(own, -9.4, 9.4),
    y: pickFloat(own, 9.2, 15.5),
    z: pickFloat(own, -33, -8),
    at: own() * 6,
  }));
  const wax = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const mesh = new THREE.InstancedMesh(shape, wax, spots.length);
  mesh.name = 'floating-candles';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  group.add(mesh);
  const place = new THREE.Matrix4();
  onTick((t) => {
    spots.forEach(({ x, y, z, at }, i) => {
      const low = y - (Math.abs(x) / 9.4) ** 2 * 1.4;
      mesh.setMatrixAt(i, place.makeScale(1.25, 1.25, 1.25).setPosition(x, low + Math.sin(t * 0.8 + at) * 0.22, z));
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
}

export const naturalHistoryMuseum: Restyle = {
  atlas: [1024, 512],
  without: ['blue-whale', 'projected-shoal', 'gallery-banner', 'whale-label', 'whale-light'],
  *add(stage) {
    yield* headAhead(stage.fine);
    const { kit, atlas } = stage;
    dragon(stage);
    yield;
    hangBanners(stage, banner, 0.22);
    floatingCandles(stage);
    const plinth = atlas.cell(
      'plinth',
      750,
      238,
      card('OLD SMOULDER', 'The Great Mountain Dragon · Do not tickle', 0.32)
    );
    kit.pane(plinth, 0, 0.42, -9.36, 2.35, 0.746);
    restlessExhibits(stage, {
      knock: atlas.cell('knock', 400, 176, card('IF IT KNOCKS', 'please do not answer', 0.28)),
      egg: atlas.cell('egg', 400, 176, card('FOSSIL EGG', 'We are almost sure', 0.3)),
    });
    for (const [x, y, z] of [
      [-3.5, 11.5, -8],
      [4, 12, -13],
      [-5, 10, -19],
    ])
      kit.light({ colour: 0xffbf70, intensity: 1.5, reach: 15, size: 1.2, key: true }, [x, y, z]);
  },
};

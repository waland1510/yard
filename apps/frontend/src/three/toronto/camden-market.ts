import * as THREE from 'three';
import { bystanders } from '../bystanders';
import { cutLetters } from '../raised-word';
import { clearOut, sendHome } from '../stagecraft/camden-market-tools';
import type { Painter } from '../street-atlas';
import type { Restyle } from '../world-set';
import { gardenCar } from './camden-market-car';
import { postedSign } from './pieces';
import { notice, shopBoard } from './signs';

const PAVEMENT = 0.072;
const PAINTBOX = ['#ff8f3a', '#ffd23f', '#5fd0b0', '#ff6f91', '#8fc7ff', '#b7e36a'];
const HAND = '900 {} "Trebuchet MS", "Gill Sans", sans-serif';

const word = (text: string, face: string, edge: string) => cutLetters({ text, face, edge, font: HAND, glow: 0.85 });

/** Every letter by somebody else. */
const market: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#2a1c48';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `${PAINTBOX[i % 6]}55`;
    ctx.beginPath();
    ctx.arc(((i * 137) % 997) * (w / 997), i % 2 ? h * 0.04 : h * 0.96, h * 0.09, 0, 7);
    ctx.fill();
  }
  const letters = [...'KENSINGTON MARKET'];
  const each = (w * 0.95) / letters.length;
  glow.globalAlpha = 0.9;
  for (const layer of [ctx, glow]) {
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    letters.forEach((letter, i) => {
      layer.save();
      layer.translate(w * 0.025 + each * (i + 0.5), h * (0.52 + (i % 2 ? 0.05 : -0.03)));
      layer.rotate((((i * 5) % 7) - 3) * 0.035);
      layer.fillStyle = PAINTBOX[(i * 5) % 6];
      layer.font = `900 ${h * (0.66 + (i % 3) * 0.05)}px "Trebuchet MS", "Gill Sans", sans-serif`;
      layer.fillText(letter, 0, 0, each * 1.06);
      layer.restore();
    });
  }
};

const poster = (title: string, lines: readonly string[], band: string) => notice({ title, lines, band });

/** London's big neon name, which hangs where the tree has to go. */
const oldName = (x: number, y: number, z: number) => Math.abs(x) < 4.95 && y > 3.3 && y < 7.6 && z > -16.4 && z < -15;

export const camdenMarket: Restyle = {
  atlas: [1024, 512],
  signs: {
    camden: word('KENSINGTON', '#ffd23f', '#7a2a5a'),
    'noodles word': word('PATTY O’CLOCK', '#ffe9b0', '#b3262a'),
    'jerk word': word('EMPANADA YADA', '#fff1c4', '#0f7d74'),
    'vinyl word': word('VINTAGE', '#ffd23f', '#8e1f28'),
    'punk word': word('OLDER VINTAGE', '#fff1c4', '#3a1020'),
    label: shopBoard('SIDE B', '#c81e44'),
    'RAG & RIOT': shopBoard('THIRD-HAND COATS', '#31477c'),
    'SECOND SKIN': shopBoard('HATS & CHEESE', '#7a3a1c'),
    'TIN DRUM TATTOO': shopBoard('ONE LEFT BOOT', '#8a5a14'),
    'LOCK & BARREL': shopBoard('SPICE, THEN BIKES', '#2c5a48'),
    'BOOTS & BELTS': shopBoard('CACTUS HOSPITAL', '#7a2030'),
    CURIOS: shopBoard('MYSTERY SOUP', '#5a3a72'),
    'gig THE LOCKS': poster('LOST', ['ONE BIKE', 'AGAIN'], '#2f8a78'),
    'gig LIVE NW1': poster('LIVE', ['IN THE', 'ALLEY'], '#c93a2c'),
    'gig NIGHT BUS': poster('NIGHT CAR', ['MAYBE', '3 A.M.'], '#5a4ab0'),
    'slate 0': notice({ title: 'PATTIES', lines: ['BEEF', 'VEGGIE', 'BEEF AGAIN'], field: '#1e2226', ink: '#eee6d2' }),
    'slate 1': notice({ title: 'TODAY', lines: ['EMPANADAS', 'YADA', 'YADA'], field: '#1e2226', ink: '#eee6d2' }),
  },
  *add({ kit, atlas, group, london, rng, quality, fine, breeze, onTick }) {
    clearOut(london, oldName);
    sendHome(london, (part) => part instanceof THREE.Group && part.getObjectByName('camden-stick') !== undefined);
    yield;
    const name = atlas.cell('kensington', 1000, 206, market);
    kit.box('solid', 0x1c1430, [0, 7.36, -16.1], [9.9, 2.2, 0.2]);
    kit.pane(name, 0, 7.46, -15.98, 9.7, 2);
    gardenCar(kit, rng, [0, PAVEMENT - 0.13, -9.5]);
    const roots = atlas.cell(
      'roots',
      380,
      230,
      notice({ title: 'DO NOT MOVE', lines: ['THIS CAR', 'HAS ROOTS'], band: '#2f7d46' })
    );
    postedSign(kit, roots, [3.35, PAVEMENT, -8.3], [1.75, 1.06], 0.75, -0.2);
    onTick((t) => {
      breeze.value = t;
    });
    yield;
    if (!fine) return;
    onTick(
      bystanders(group, {
        seed: 501,
        quality,
        wardrobe: 'toronto',
        ground: PAVEMENT,
        people: [
          { at: [-3.1, -8.9], yaw: 1.5, act: 'chat', woman: true },
          { at: [-3.5, -8], yaw: 2.2, act: 'chat' },
        ],
      })
    );
  },
};

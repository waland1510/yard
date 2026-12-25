import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import type { Ctx, Painter } from '../street-atlas';

const SANS = '900 {} "Avenir Next", "Helvetica Neue", Arial, sans-serif';
const SERIF = '700 {} Didot, "Bodoni 72", Georgia, serif';
const AMBER = '#ffc94d';

type Draw = (c: Ctx, w: number, h: number) => void;

const bright =
  (draw: Draw, glows = 0.8): Painter =>
  (ctx, glow, w, h) => {
    draw(ctx, w, h);
    glow.globalAlpha = glows;
    draw(glow, w, h);
  };

function field(c: Ctx, w: number, h: number, top: string, foot: string) {
  const wash = c.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, top);
  wash.addColorStop(1, foot);
  c.fillStyle = wash;
  c.fillRect(0, 0, w, h);
}

function words(c: Ctx, text: string, [x, y]: readonly [number, number], size: number, width: number, ink = '#ffffff') {
  c.fillStyle = ink;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = SANS.replace('{}', `${size}px`);
  c.fillText(text, x, y, width);
}

export const squareName = bright((c, w, h) => {
  field(c, w, h, '#3a1670', '#d9365f');
  words(c, 'SANKOFA SQUARE', [w / 2, h * 0.33], h * 0.42, w * 0.94);
  words(c, 'NEW NAME. SAME DELAYS.', [w / 2, h * 0.73], h * 0.22, w * 0.88, AMBER);
});

export const perfume = bright((c, w, h) => {
  field(c, w, h, '#0c0a10', '#3d2a12');
  c.fillStyle = '#e8b85a';
  c.fillRect(w * 0.12, h * 0.36, w * 0.24, h * 0.48);
  c.fillRect(w * 0.19, h * 0.27, w * 0.1, h * 0.1);
  c.fillStyle = '#fff3d0';
  c.beginPath();
  c.arc(w * 0.24, h * 0.6, h * 0.17, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#2a1c0c';
  c.lineWidth = h * 0.025;
  c.beginPath();
  c.moveTo(w * 0.24, h * 0.48);
  c.lineTo(w * 0.24, h * 0.6);
  c.lineTo(w * 0.3, h * 0.6);
  c.stroke();
  c.fillStyle = '#ffe6ae';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = SERIF.replace('{}', `${h * 0.36}px`);
  c.fillText('Delay', w * 0.68, h * 0.4, w * 0.58);
  words(c, 'LASTS ALL DAY', [w * 0.68, h * 0.74], h * 0.13, w * 0.56, '#ffe6ae');
});

export const film = bright((c, w, h) => {
  field(c, w, h, '#5a0d10', '#e2461f');
  words(c, 'SIGNAL', [w * 0.62, h * 0.2], h * 0.27, w * 0.68);
  words(c, 'PROBLEMS 9', [w * 0.62, h * 0.48], h * 0.25, w * 0.68, AMBER);
  words(c, 'NOW WITH DOORS', [w * 0.62, h * 0.82], h * 0.13, w * 0.68);
  c.fillStyle = '#140607';
  c.fillRect(w * 0.06, h * 0.1, w * 0.17, h * 0.8);
  for (const [i, tone] of ['#ff3b2e', '#6b4a12', '#1d4a2a'].entries()) {
    c.fillStyle = tone;
    c.beginPath();
    c.arc(w * 0.145, h * (0.25 + i * 0.25), h * 0.1, 0, Math.PI * 2);
    c.fill();
  }
});

export const phonePlan = bright((c, w, h) => {
  field(c, w, h, '#ff8a1f', '#e0430f');
  words(c, 'UNLIMITED', [w / 2, h * 0.2], h * 0.24, w * 0.9);
  words(c, 'DELAYS', [w / 2, h * 0.5], h * 0.36, w * 0.9, '#2a0d04');
  words(c, 'NO EXTRA CHARGE', [w / 2, h * 0.83], h * 0.14, w * 0.86);
});

export const holiday = bright((c, w, h) => {
  field(c, w, h, '#39b6d8', '#ffe2a0');
  c.fillStyle = '#ffd23f';
  c.beginPath();
  c.arc(w * 0.84, h * 0.24, h * 0.13, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#e9b765';
  c.fillRect(0, h * 0.82, w, h * 0.18);
  c.fillStyle = '#f7d417';
  c.fillRect(0, h * 0.8, w, h * 0.04);
  words(c, 'VISIT THE', [w * 0.4, h * 0.2], h * 0.18, w * 0.7, '#0b3a4d');
  words(c, 'PLATFORM', [w / 2, h * 0.46], h * 0.29, w * 0.92, '#0b3a4d');
  words(c, 'STAY FOR HOURS', [w / 2, h * 0.69], h * 0.14, w * 0.8, '#b3262a');
});

export const wait = bright((c, w, h) => {
  field(c, w, h, '#0d1c6b', '#2457e6');
  words(c, 'THE', [w / 2, h * 0.1], h * 0.08, w * 0.8);
  words(c, '2 MIN', [w / 2, h * 0.28], h * 0.24, w * 0.92, AMBER);
  words(c, 'WAIT', [w / 2, h * 0.49], h * 0.17, w * 0.9);
  c.fillStyle = '#e4372c';
  c.fillRect(0, h * 0.64, w, h * 0.27);
  words(c, 'NOW 400%', [w / 2, h * 0.72], h * 0.105, w * 0.92);
  words(c, 'LONGER', [w / 2, h * 0.835], h * 0.105, w * 0.92);
});

/** Letters one above another, for a screen that is taller than it is wide. */
export const upright = (text: string, from: string, to: string) =>
  bright((c, w, h) => {
    field(c, w, h, from, to);
    const each = h / text.length;
    [...text].forEach((letter, i) => {
      words(c, letter, [w / 2, each * (i + 0.53)], each * 0.8, w * 0.74);
    });
  });

const EXCUSES = [
  'SORRY FOR THE DELAY',
  'SORRY FOR THE LAST SORRY',
  'YOUR WAIT IS IMPORTANT TO US',
  'RACCOON AT TRACK LEVEL',
];

/** A band of excuses along the roof. One draw. */
export function excuses(
  group: THREE.Group,
  [x, y, z]: readonly [number, number, number],
  [w, h]: readonly [number, number],
  keep: <T extends THREE.Texture>(texture: T) => T
) {
  const map = keep(
    paintTexture(2048, 64, (c) => {
      c.fillStyle = '#0b0d10';
      c.fillRect(0, 0, 2048, 64);
      EXCUSES.forEach((text, i) => {
        words(c, text, [(i + 0.5) * 512, 35], 46, 440, AMBER);
        words(c, '•', [i * 512, 35], 46, 40, '#e4372c');
      });
    })
  );
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = (w / h) * (64 / 2048);
  const band = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
  band.name = 'excuses';
  band.position.set(x, y + h / 2, z);
  group.add(band);
  return (t: number) => {
    map.offset.x = (t * 0.03) % 1;
  };
}

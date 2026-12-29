import * as THREE from 'three';
import { cutLetters } from '../raised-word';
import { INDOORS } from '../set-kit';
import type { Painter } from '../street-atlas';
import type { Restyle } from '../world-set';
import { shoreline, sunbather } from './liverpool-street-beach';
import { eagerCase, suitcaseMountain, sunHat } from './liverpool-street-luggage';
import { postcardPlane } from './liverpool-street-plane';

const FACE = new THREE.CircleGeometry(1, 40);
const HOT = '#f0358c';

const holidays: Painter = (ctx, glow, w, h) => {
  const rows = [
    ['10:00', 'Sunny'],
    ['10:15', 'Sunnier'],
    ['Now', 'Ice cream'],
  ] as const;
  for (const layer of [ctx, glow]) {
    const day = layer === ctx;
    layer.fillStyle = day ? '#fff0f6' : '#6a5a62';
    layer.fillRect(0, 0, w, h);
    layer.fillStyle = day ? HOT : '#a01c58';
    layer.fillRect(0, 0, w, h * 0.27);
    layer.textBaseline = 'middle';
    layer.textAlign = 'center';
    layer.font = `700 ${h * 0.19}px Georgia, serif`;
    layer.fillStyle = day ? '#ffffff' : '#b0a0a8';
    layer.fillText('Holidays', w / 2, h * 0.145);
    rows.forEach(([time, place], i) => {
      const y = h * (0.29 + i * 0.235);
      layer.fillStyle = day ? (i % 2 ? '#d8f6ef' : '#ffdcea') : '#5a4c54';
      layer.fillRect(w * 0.02, y, w * 0.96, h * 0.21);
      layer.font = `700 ${h * 0.17}px Georgia, serif`;
      layer.fillStyle = day ? HOT : '#a01c58';
      layer.textAlign = 'left';
      layer.fillText(time, w * 0.05, y + h * 0.112, w * 0.26);
      layer.fillText(place, w * 0.35, y + h * 0.112, w * 0.6);
    });
  }
};

const platform =
  (text: string): Painter =>
  (ctx, glow, w, h) => {
    for (const layer of [ctx, glow]) {
      const day = layer === ctx;
      layer.fillStyle = day ? '#ffffff' : '#6a5a62';
      layer.fillRect(0, 0, w, h);
      layer.strokeStyle = layer.fillStyle = day ? HOT : '#a01c58';
      layer.lineWidth = w * 0.09;
      layer.strokeRect(w * 0.045, h * 0.045, w * 0.91, h * 0.91);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `700 ${h * 0.7}px Georgia, serif`;
      layer.fillText(text, w / 2, h * 0.54);
    }
  };

const happyFace: Painter = (ctx, glow, w) => {
  for (const layer of [ctx, glow]) {
    const day = layer === ctx;
    layer.save();
    layer.translate(w / 2, w / 2);
    layer.fillStyle = day ? '#ffe9a8' : '#7a6a40';
    layer.fillRect(-w / 2, -w / 2, w, w);
    layer.fillStyle = layer.strokeStyle = HOT;
    layer.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      layer.beginPath();
      layer.arc(Math.sin(a) * w * 0.435, -Math.cos(a) * w * 0.435, w * (i % 3 ? 0.016 : 0.032), 0, Math.PI * 2);
      layer.fill();
    }
    layer.lineWidth = w * 0.035;
    layer.beginPath();
    layer.arc(0, w * 0.06, w * 0.22, 0.32, Math.PI - 0.32);
    layer.stroke();
    layer.fillStyle = day ? '#ff9cc4' : '#6a3a4c';
    for (const side of [-1, 1]) {
      layer.beginPath();
      layer.ellipse(side * w * 0.31, w * 0.13, w * 0.07, w * 0.045, 0, 0, Math.PI * 2);
      layer.fill();
    }
    layer.restore();
  }
};

export const liverpoolStreet: Restyle = {
  atlas: [512, 512],
  signs: {
    name: cutLetters({
      text: 'LIVERPOOL STREET',
      face: '#ffffff',
      edge: '#e02a80',
      font: '700 {} Georgia, "Times New Roman", serif',
      glow: 0.45,
    }),
    board: holidays,
    six: platform('6'),
    four: platform('4'),
  },
  paint: (colour, { name }) => {
    if (name !== `set-${INDOORS}`) return;
    const { h, s, l } = colour.getHSL({ h: 0, s: 0, l: 0 });
    if (l < 0.62 && (h < 0.17 || h > 0.85))
      colour.setHSL(h > 0.05 && h < 0.17 ? 0.95 : h, Math.min(s, 0.62), 0.24 + l * 0.72);
  },
  *add(stage) {
    const { kit, atlas } = stage;
    suitcaseMountain(stage);
    if (stage.fine) eagerCase(stage);
    sunHat(stage);
    shoreline(stage);
    yield;
    sunbather(stage);
    postcardPlane(stage);
    const face = atlas.cell('face', 256, 256, happyFace);
    kit.shape(FACE, 'pane', 0xffffff, [0, 12.95, -26.98], [1.9, 1.9, 1], [0, 0, 0], face);
    for (const side of [-1, 1])
      kit.light({ colour: 0xffe2c8, intensity: 0.7, reach: 14, size: 1, key: true }, [side * 3, 5.6, -21.5]);
  },
};

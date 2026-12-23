import * as THREE from 'three';
import { makeTextTexture, paintTexture } from './canvas-textures';
import { addFace, type Gesture, HEAD_Y, lathe, raiseHand, SHOULDER, type Wearer } from './outfit-kit';

export function trench(wearer: Wearer): Gesture {
  const { torso, hat, arms, paint, put, skin, dressLegs, dressArms } = wearer;
  const cloth = paint(0x15151b, { roughness: 0.72, bothSides: true });
  const felt = paint(0x1d1c22, { roughness: 0.9 });
  const ribbon = paint(0x9d2620, { roughness: 0.7 });
  const leather = paint(0x5a3420, { roughness: 0.55 });
  const brass = paint(0xc79a4a, { roughness: 0.35, metalness: 0.8 });
  const shoe = paint(0x0b0b0d, { roughness: 0.3 });
  const coat = [
    [0.36, 0.42],
    [0.3, 0.72],
    [0.215, 1.02],
    [0.25, 1.3],
    [0.235, 1.46],
    [0.09, 1.56],
  ] as const;
  put(torso, lathe(coat), cloth, { size: [1, 1, 0.78] });
  put(torso, new THREE.CylinderGeometry(0.17, 0.12, 0.17, 18, 1, true), cloth, { at: [0, 1.59, 0] });
  put(torso, new THREE.CylinderGeometry(0.225, 0.222, 0.05, 24), felt, { at: [0, 1.03, 0], size: [1, 1, 0.8] });
  put(torso, new THREE.BoxGeometry(0.075, 0.06, 0.02), brass, { at: [0, 1.03, 0.18] });
  for (const y of [0.82, 0.93, 1.14, 1.26]) {
    for (const x of [-0.05, 0.05]) {
      const out = 0.78 * (y < 1 ? 0.215 + (1.02 - y) * 0.284 : 0.215 + (y - 1.02) * 0.125);
      put(torso, new THREE.SphereGeometry(0.012, 8, 6), brass, { at: [x, y, out * 0.98] });
    }
  }
  addFace(wearer, skin);
  const brim = 1.755 - HEAD_Y;
  put(hat, new THREE.CylinderGeometry(0.225, 0.235, 0.022, 28), felt, { at: [0, brim, 0] });
  put(hat, new THREE.CylinderGeometry(0.108, 0.135, 0.15, 24), felt, { at: [0, brim + 0.08, 0] });
  put(hat, new THREE.CylinderGeometry(0.133, 0.138, 0.036, 24), ribbon, { at: [0, brim + 0.029, 0] });
  dressLegs({ thigh: cloth, shoe });
  dressArms({ sleeve: cloth, hand: leather });
  put(arms[1], new THREE.BoxGeometry(0.1, 0.28, 0.42), leather, { at: [0, -0.77, 0] });
  put(arms[1], new THREE.BoxGeometry(0.106, 0.025, 0.424), brass, { at: [0, -0.7, 0] });
  return raiseHand(wearer);
}

function mapPicture(): THREE.CanvasTexture {
  return paintTexture(256, 192, (ctx) => {
    ctx.fillStyle = '#f4ecd2';
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#b8d8a4';
    ctx.fillRect(20, 18, 66, 44);
    ctx.fillRect(166, 104, 54, 40);
    ctx.lineWidth = 15;
    ctx.strokeStyle = '#7fb9d6';
    ctx.beginPath();
    ctx.moveTo(0, 126);
    ctx.bezierCurveTo(80, 60, 130, 190, 256, 92);
    ctx.stroke();
    const lines: [string, number[]][] = [
      ['#d6332a', [10, 40, 120, 90, 246, 30]],
      ['#e8a420', [30, 180, 110, 60, 240, 170]],
      ['#2f5fae', [70, 4, 130, 110, 190, 190]],
    ];
    ctx.lineWidth = 5;
    for (const [color, [a, b, c, d, e, f]] of lines) {
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(c, d);
      ctx.lineTo(e, f);
      ctx.stroke();
    }
  });
}

export function tourist(wearer: Wearer): Gesture {
  const { torso, hat, elbows, paint, part, put, dressLegs, dressArms } = wearer;
  const sunburn = paint(0xd98a70);
  const anorak = paint(0x14a7bd, { roughness: 0.5, bothSides: true });
  const trim = paint(0xffd23f, { roughness: 0.6 });
  const canvas = paint(0xf26a2e, { roughness: 0.75 });
  const khaki = paint(0xc9b48a);
  const sock = paint(0xf4f1e8);
  const sandal = paint(0x6d4527);
  const black = paint(0x17181c, { roughness: 0.35 });
  const cotton = paint(0xf3ead6, { roughness: 0.95, bothSides: true });

  const jacket = [
    [0.265, 0.79],
    [0.3, 0.85],
    [0.29, 1.08],
    [0.28, 1.3],
    [0.245, 1.45],
    [0.1, 1.555],
  ] as const;
  put(torso, lathe(jacket), anorak, { size: [1, 1, 0.82] });
  put(torso, new THREE.TorusGeometry(0.285, 0.018, 8, 28), trim, {
    at: [0, 0.83, 0],
    turn: [Math.PI / 2, 0, 0],
    size: [1, 0.82, 1],
  });
  put(torso, new THREE.BoxGeometry(0.022, 0.6, 0.02), trim, { at: [0, 1.13, 0.236] });
  put(torso, new THREE.TorusGeometry(0.13, 0.055, 10, 20), anorak, { at: [0, 1.56, -0.05], turn: [1.25, 0, 0] });

  put(torso, new THREE.CapsuleGeometry(0.17, 0.26, 6, 16), canvas, { at: [0, 1.2, -0.33], size: [1.1, 1, 0.75] });
  put(torso, new THREE.CapsuleGeometry(0.1, 0.12, 6, 12), trim, {
    at: [0, 1.08, -0.45],
    turn: [0, 0, Math.PI / 2],
    size: [1, 1, 0.6],
  });
  put(torso, new THREE.CapsuleGeometry(0.072, 0.36, 6, 14), black, { at: [0, 1.52, -0.36], turn: [0, 0, Math.PI / 2] });
  for (const x of [-0.13, 0.13]) {
    put(torso, new THREE.TorusGeometry(0.2, 0.02, 6, 18, Math.PI * 1.1), canvas, {
      at: [x, 1.24, -0.03],
      turn: [0, Math.PI / 2, -0.3],
    });
  }
  put(torso, new THREE.CylinderGeometry(0.01, 0.01, 0.72, 6), sock, { at: [-0.15, 1.72, -0.38] });
  const flag = makeTextTexture('THIS WAY', { width: 256, height: 128, bg: '#d6332a', fg: '#ffffff', fontPx: 46 });
  put(torso, new THREE.PlaneGeometry(0.34, 0.18), paint(0xffffff, { picture: flag, bothSides: true, glow: 0.12 }), {
    at: [-0.32, 1.98, -0.38],
  });

  addFace(wearer, sunburn);
  put(hat, new THREE.CylinderGeometry(0.1, 0.128, 0.12, 24), cotton, { at: [0, 0.12, 0] });
  put(hat, new THREE.CylinderGeometry(0.128, 0.205, 0.075, 28, 1, true), cotton, { at: [0, 0.045, 0] });
  put(hat, new THREE.CylinderGeometry(0.13, 0.132, 0.026, 24), canvas, { at: [0, 0.075, 0] });

  dressLegs({ thigh: khaki, shin: sunburn, shoe: sandal, radius: 0.085, flare: 0.05 });
  for (const leg of wearer.legs) {
    put(leg, new THREE.CylinderGeometry(0.098, 0.102, 0.2, 14), khaki, { at: [0, -0.2, 0] });
    put(leg, new THREE.CylinderGeometry(0.059, 0.057, 0.22, 12), sock, { at: [0, -0.55, 0] });
  }
  dressArms(
    { sleeve: anorak, hand: sunburn, radius: 0.075 },
    { sleeve: anorak, hand: sunburn, radius: 0.075, bend: 1.15 }
  );

  const chart = paint(0xffffff, { picture: mapPicture(), bothSides: true, roughness: 0.9 });
  for (const side of [-1, 1]) {
    put(elbows[1], new THREE.PlaneGeometry(0.21, 0.32), chart, {
      at: [side * 0.1 - 0.06, -0.36, 0.1],
      turn: [0.5, side * -0.35, 0],
    });
  }

  const camera = part(torso, [0, 1.3, 0.3]);
  const silver = paint(0xb9bcc2, { roughness: 0.25, metalness: 0.7 });
  const bulb = paint(0xffffff, { glow: 0.05 });
  put(camera, new THREE.BoxGeometry(0.19, 0.115, 0.075), black);
  put(camera, new THREE.BoxGeometry(0.192, 0.028, 0.077), silver, { at: [0, 0.05, 0] });
  put(camera, new THREE.CylinderGeometry(0.044, 0.05, 0.085, 18), black, {
    at: [0, -0.008, 0.07],
    turn: [Math.PI / 2, 0, 0],
  });
  put(camera, new THREE.CylinderGeometry(0.034, 0.034, 0.09, 18), silver, {
    at: [0, -0.008, 0.07],
    turn: [Math.PI / 2, 0, 0],
  });
  put(camera, new THREE.BoxGeometry(0.07, 0.045, 0.04), bulb, { at: [0.045, 0.088, 0.02] });
  for (const side of [-1, 1]) {
    put(torso, new THREE.CylinderGeometry(0.008, 0.008, 0.27, 6), black, {
      at: [side * 0.093, 1.44, 0.215],
      turn: [-0.5, 0, side * 0.12],
    });
  }

  const grip = raiseHand(wearer, [-0.115, 1.68, 0.23]);
  return (amount) => {
    grip(amount);
    camera.position.set(0, 1.3 + (HEAD_Y - 1.3) * amount, 0.3 - 0.1 * amount);
    bulb.emissiveIntensity = 0.05 + 14 * Math.max(0, 1 - Math.abs(amount - 0.86) / 0.1);
  };
}

function bib(): THREE.CanvasTexture {
  return paintTexture(192, 192, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 192, 192);
    ctx.fillStyle = '#17181c';
    ctx.fillRect(0, 0, 192, 40);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 26px Helvetica, Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('LONDON', 96, 22);
    ctx.font = '900 142px Helvetica, Arial, sans-serif';
    ctx.fillStyle = '#d6332a';
    ctx.fillText('X', 96, 122);
  });
}

export function jogger(wearer: Wearer): Gesture {
  const { torso, head, hat, elbows, paint, put, skin, gait, dressLegs, dressArms } = wearer;
  const vest = paint(0xff5a1f, { roughness: 0.6, glow: 0.18 });
  const stripe = paint(0xe9ff5a, { roughness: 0.4, glow: 0.5 });
  const shorts = paint(0x1f3fae, { roughness: 0.6 });
  const white = paint(0xf4f4f2);
  const hair = paint(0x3a2416, { roughness: 0.95 });
  const cans = paint(0xd6332a, { roughness: 0.3 });
  const body = [
    [0.17, 0.83],
    [0.165, 1.0],
    [0.2, 1.22],
    [0.205, 1.34],
    [0.17, 1.45],
    [0.065, 1.53],
  ] as const;
  put(torso, lathe(body), vest, { size: [1, 1, 0.74] });
  put(torso, new THREE.TorusGeometry(0.168, 0.016, 8, 26), stripe, {
    at: [0, 1.0, 0],
    turn: [Math.PI / 2, 0, 0],
    size: [1, 0.76, 1],
  });
  put(
    torso,
    lathe([
      [0.19, 0.66],
      [0.185, 0.78],
      [0.165, 0.87],
    ]),
    shorts,
    { size: [1, 1, 0.8] }
  );
  put(torso, new THREE.CylinderGeometry(0.052, 0.062, 0.14, 14), skin, { at: [0, 1.56, 0] });
  for (const side of [-1, 1])
    put(torso, new THREE.SphereGeometry(0.078, 14, 10), skin, { at: [side * 0.235, SHOULDER, 0] });
  const number = paint(0xffffff, { picture: bib(), roughness: 0.9 });
  put(torso, new THREE.PlaneGeometry(0.2, 0.2), number, { at: [0, 1.2, 0.16], turn: [-0.04, 0, 0] });
  put(torso, new THREE.PlaneGeometry(0.2, 0.2), number, { at: [0, 1.2, -0.16], turn: [0.04, Math.PI, 0] });

  addFace(wearer, skin);
  put(hat, new THREE.SphereGeometry(0.121, 20, 12, 0, Math.PI * 2, 0, 1.12), hair, { at: [0, 0.006, -0.008] });
  put(hat, new THREE.TorusGeometry(0.111, 0.017, 10, 28), white, {
    at: [0, 0.056, 0],
    turn: [Math.PI / 2 + 0.08, 0, 0],
  });
  put(head, new THREE.TorusGeometry(0.148, 0.014, 8, 24, Math.PI), cans, { at: [0, 0.01, 0] });
  for (const side of [-1, 1]) {
    put(head, new THREE.CylinderGeometry(0.052, 0.052, 0.045, 18), cans, {
      at: [side * 0.135, 0, 0],
      turn: [0, 0, Math.PI / 2],
    });
  }

  const trainers = paint(0xc6ff3a, { roughness: 0.4, glow: 0.35 });
  dressLegs({ thigh: skin, shoe: trainers, radius: 0.07, flare: 0.045 });
  for (const leg of wearer.legs) {
    put(leg, new THREE.CylinderGeometry(0.102, 0.112, 0.18, 14), shorts, { at: [0, -0.07, 0] });
    put(leg, new THREE.CylinderGeometry(0.054, 0.053, 0.12, 12), white, { at: [0, -0.58, 0] });
  }
  dressArms({ sleeve: skin, hand: skin, radius: 0.05, bend: 1.55, splay: 0.08 });
  put(elbows[0], new THREE.CylinderGeometry(0.055, 0.055, 0.06, 14), white, { at: [0, -0.2, 0] });
  put(elbows[1], new THREE.CapsuleGeometry(0.036, 0.12, 4, 12), stripe, {
    at: [0, -0.29, 0.03],
    turn: [Math.PI / 2, 0, 0],
  });
  Object.assign(gait, { stride: 0.8, swing: [0.75, 0.75], bounce: 0.075 });
  return raiseHand(wearer, [-0.44, 1.88, 0.1]);
}

function pinstripes(): THREE.CanvasTexture {
  const texture = paintTexture(256, 32, (ctx) => {
    ctx.fillStyle = '#20232f';
    ctx.fillRect(0, 0, 256, 32);
    ctx.fillStyle = '#8d93a8';
    for (let x = 6; x < 256; x += 16) ctx.fillRect(x, 0, 1.6, 32);
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.set(3, 1);
  return texture;
}

function pinkPaper(): THREE.CanvasTexture {
  return paintTexture(256, 160, (ctx) => {
    ctx.fillStyle = '#f7c3a8';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#2a1c18';
    ctx.textAlign = 'center';
    ctx.font = '700 32px Georgia, "Times New Roman", serif';
    ctx.fillText('SHARES IN MR. X', 128, 38, 236);
    ctx.fillRect(10, 50, 236, 3);
    for (let y = 64; y < 152; y += 9) for (const x of [10, 92, 174]) ctx.fillRect(x, y, 72, 3);
  });
}

export function gent(wearer: Wearer): Gesture {
  const { torso, head, hat, arms, gait, paint, put, skin, dressLegs, dressArms } = wearer;
  const suit = paint(0xffffff, { picture: pinstripes(), roughness: 0.75, bothSides: true });
  const shirt = paint(0xf6f3ea);
  const tie = paint(0xb3202a, { roughness: 0.5 });
  const felt = paint(0x101014, { roughness: 0.55 });
  const shoe = paint(0x08080a, { roughness: 0.15 });
  const wood = paint(0x7a4a22, { roughness: 0.4 });
  const newsprint = paint(0xffffff, { picture: pinkPaper(), roughness: 0.95 });
  const tache = paint(0x3b2415, { roughness: 0.9 });
  const jacket = [
    [0.265, 0.74],
    [0.24, 0.92],
    [0.19, 1.08],
    [0.235, 1.3],
    [0.225, 1.44],
    [0.085, 1.55],
  ] as const;
  put(torso, lathe(jacket), suit, { size: [1, 1, 0.76] });
  const front = new THREE.Shape([
    new THREE.Vector2(-0.085, 0.2),
    new THREE.Vector2(0.085, 0.2),
    new THREE.Vector2(0, -0.17),
  ]);
  put(torso, new THREE.ExtrudeGeometry(front, { depth: 0.02, bevelEnabled: false }), shirt, {
    at: [0, 1.33, 0.168],
    turn: [-0.02, 0, 0],
  });
  put(torso, new THREE.BoxGeometry(0.036, 0.26, 0.016), tie, { at: [0, 1.36, 0.194] });
  put(torso, new THREE.SphereGeometry(0.03, 10, 8), tie, { at: [0, 1.5, 0.176], size: [1, 0.8, 0.7] });
  put(torso, new THREE.CylinderGeometry(0.076, 0.09, 0.09, 18), shirt, { at: [0, 1.565, 0] });
  put(torso, new THREE.SphereGeometry(0.026, 10, 8), tie, { at: [-0.13, 1.4, 0.158] });
  for (const y of [1.0, 1.1]) put(torso, new THREE.SphereGeometry(0.013, 8, 6), felt, { at: [0, y, 0.158] });
  put(torso, new THREE.BoxGeometry(0.05, 0.24, 0.42), newsprint, {
    at: [0.262, 1.14, 0.08],
    turn: [0.3, 0.06, -0.08],
  });

  addFace(wearer, skin);
  for (const side of [-1, 1]) {
    put(head, new THREE.CapsuleGeometry(0.014, 0.045, 4, 8), tache, {
      at: [side * 0.035, -0.05, 0.108],
      turn: [0, side * 0.4, side * 1.2],
    });
    put(head, new THREE.TorusGeometry(0.016, 0.006, 6, 12, Math.PI * 1.3), tache, {
      at: [side * 0.072, -0.045, 0.092],
      turn: [0, side * 0.6, side > 0 ? -1.6 : 1.6],
    });
  }
  for (const [parent, size] of [
    [hat, 1],
    [head, 0.42],
  ] as const) {
    const y = parent === hat ? 0.062 : 0.108;
    put(parent, new THREE.SphereGeometry(0.128 * size, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), felt, {
      at: [0, y + 0.03 * size, 0],
      size: [1, 1.02, 1.08],
    });
    put(parent, new THREE.CylinderGeometry(0.128 * size, 0.128 * size, 0.034 * size, 24), felt, {
      at: [0, y + 0.015 * size, 0],
      size: [1, 1, 1.08],
    });
    put(parent, new THREE.CylinderGeometry(0.182 * size, 0.176 * size, 0.014 * size, 28), felt, {
      at: [0, y, 0],
      size: [0.96, 1, 1.12],
    });
    put(parent, new THREE.TorusGeometry(0.179 * size, 0.011 * size, 8, 28), felt, {
      at: [0, y + 0.008 * size, 0],
      turn: [Math.PI / 2, 0, 0],
      size: [0.96, 1.12, 1],
    });
  }

  dressLegs({ thigh: suit, shoe, radius: 0.066 });
  dressArms({ sleeve: suit, hand: shirt, radius: 0.058 }, { sleeve: suit, hand: shirt, radius: 0.058, splay: 0.12 });
  put(arms[1], new THREE.CylinderGeometry(0.036, 0.007, 0.66, 12), felt, { at: [0.0, -0.98, 0.03] });
  put(arms[1], new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), wood, { at: [0, -0.6, 0.03] });
  put(arms[1], new THREE.TorusGeometry(0.044, 0.012, 8, 16, Math.PI), wood, {
    at: [0, -0.53, -0.014],
    turn: [0, Math.PI / 2, 0],
  });
  Object.assign(gait, { swing: [0.3, 0.1] });

  const reach = raiseHand(wearer, [-0.175, 1.915, 0.09]);
  return (amount) => {
    reach(amount);
    hat.position.set(-0.03 * amount, 0.17 * amount, 0.02 * amount);
    hat.rotation.set(-0.12 * amount, 0, 0.3 * amount);
  };
}

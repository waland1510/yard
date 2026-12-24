import * as THREE from 'three';
import { mane } from './big-hair';
import { makeTextTexture, paintTexture } from './canvas-textures';
import { crop, long } from './figure-heads';
import { type Grain, Sculpt } from './figure-sculpt';
import { garment } from './fugitive-cloth';
import { KNEE } from './fugitive-limbs';
import { addFace, addHair, type Gesture, HIP, raiseHand, SKIN, SLIM, type Wearer, wear } from './outfit-kit';

const FLAT = Math.PI / 2;
const fine = (grain: Grain, near: number, far: number) => (grain === 'near' ? near : far);

/** Bellatrix as everybody sees her: black gown in rags, wild hair, a wand that is already lit. */
export function darkRobes(wearer: Wearer): Gesture {
  const { grain, torso, head, elbows, gait, paint, put, dressLegs, dressArms } = wearer;
  const pale = paint(0xdccabf, SKIN);
  const gown = paint(0x17141d, { roughness: 0.85, bothSides: true });
  const leather = paint(0x33203f, { roughness: 0.45, bothSides: true });
  const silver = paint(0xb9bcc8, { roughness: 0.25, metalness: 0.8 });
  const hair = paint(0x130f13, { roughness: 0.55, weave: 'hair', bothSides: true });
  const streak = paint(0xb8b1b4, { roughness: 0.5, weave: 'hair' });
  const wood = paint(0x3a2618, { roughness: 0.6 });
  const spark = paint(0xc9a6ff, { glow: 2.4, glowColor: 0xa56bff });
  put(
    torso,
    garment(grain, [
      [0.45, 0.24],
      [0.33, 0.58],
      [0.165, 1.02],
      [0.21, 1.26],
      [0.2, 1.43],
      [0.08, 1.55],
    ]),
    gown,
    { size: [SLIM, 1, 0.84] }
  );
  const rags = 22;
  for (let i = 0; i < rags; i++) {
    const angle = (i / rags) * Math.PI * 2;
    const drop = 0.1 + ((i * 7) % 5) * 0.026;
    put(torso, new THREE.ConeGeometry(0.075, drop, 4), gown, {
      at: [Math.sin(angle) * 0.436 * SLIM, 0.262 - drop / 2, Math.cos(angle) * 0.436 * 0.84],
      turn: [Math.PI, angle, 0],
      size: [1, 1, 0.16],
    });
  }
  put(
    torso,
    garment(grain, [
      [0.2, 0.94],
      [0.18, 1.03],
      [0.212, 1.17],
      [0.225, 1.28],
    ]),
    leather,
    { size: [SLIM, 1, 0.86] }
  );
  for (let i = 0; i < 4; i++) {
    for (const lean of [-0.6, 0.6]) {
      put(torso, new THREE.BoxGeometry(0.07, 0.008, 0.01), silver, {
        at: [0, 1.0 + i * 0.065, 0.166 + i * 0.008],
        turn: [0, 0, lean],
      });
    }
  }
  put(
    torso,
    new THREE.CylinderGeometry(0.2, 0.1, 0.19, fine(grain, 20, 10), 1, true, 0.8, Math.PI * 2 - 1.6),
    leather,
    {
      at: [0, 1.6, -0.01],
    }
  );
  put(torso, new THREE.ConeGeometry(0.022, 0.07, 6), silver, { at: [0, 1.4, 0.168], turn: [Math.PI, 0, 0] });

  addFace(wearer, pale);
  const wild = { locks: 15, drop: 0.2, spread: 0.115, waves: 1.6, thick: 0.036, open: 0.95, seed: 31 };
  wear(wearer, head, long(grain), hair);
  put(head, mane(grain, wild), hair);
  const pair = { ...wild, locks: 2, open: 0.8, drop: 0.17, thick: 0.017, spread: 0.1, seed: 5 };
  put(head, mane(grain, pair), streak, { at: [0, 0.01, 0.012] });

  dressLegs({ thigh: gown, shoe: paint(0x0b0b0d, { roughness: 0.25 }) });
  dressArms(
    { sleeve: gown, hand: pale, radius: 0.068 },
    { sleeve: gown, hand: pale, radius: 0.068, bend: 1.1, splay: 0.2 }
  );
  for (const elbow of elbows) {
    put(elbow, new THREE.ConeGeometry(0.115, 0.16, fine(grain, 16, 8), 1, true), gown, { at: [0, -0.17, 0] });
  }
  put(elbows[1], new THREE.CylinderGeometry(0.006, 0.013, 0.36, 8), wood, { at: [0, -0.29, 0.2], turn: [FLAT, 0, 0] });
  put(elbows[1], new THREE.SphereGeometry(0.024, fine(grain, 12, 6), fine(grain, 8, 4)), spark, {
    at: [0, -0.29, 0.39],
  });
  Object.assign(gait, { stride: 0.44, swing: [0.3, 0.05] });
  return raiseHand(wearer, [-0.24, 1.78, 0.13]);
}

function axeHead() {
  const blade = new THREE.Shape();
  blade.moveTo(-0.02, 0.05);
  blade.quadraticCurveTo(0.07, 0.05, 0.13, 0.13);
  blade.quadraticCurveTo(0.19, 0, 0.13, -0.13);
  blade.quadraticCurveTo(0.07, -0.05, -0.02, -0.05);
  blade.lineTo(-0.11, 0);
  return new THREE.ExtrudeGeometry(blade, { depth: 0.014, bevelEnabled: false, curveSegments: 8 }).translate(
    0,
    0,
    -0.007
  );
}

function stripes(): THREE.CanvasTexture {
  const texture = paintTexture(64, 512, (ctx) => {
    ctx.fillStyle = '#d9d2c2';
    ctx.fillRect(0, 0, 64, 512);
    ctx.fillStyle = '#2b2a33';
    for (let y = 0; y < 512; y += 64) ctx.fillRect(0, y, 64, 34);
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

export function prisoner(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, knees, elbows, gait, paint, put, skin, dressLegs, dressArms } = wearer;
  const cloth = paint(0xffffff, { roughness: 0.95, bothSides: true, picture: stripes() });
  const dark = paint(0x2b2a33, { roughness: 0.95 });
  const pale = paint(0xd9d2c2, { roughness: 0.95 });
  const iron = paint(0x34363c, { roughness: 0.45, metalness: 0.7 });
  const slate = paint(0xffffff, {
    picture: makeTextTexture('Nº 9¾', {
      width: 256,
      height: 128,
      bg: '#1b1e22',
      fg: '#efeadb',
      fontFamily: 'Georgia, serif',
    }),
    roughness: 0.9,
  });
  put(
    torso,
    garment(grain, [
      [0.27, 0.66],
      [0.235, 0.92],
      [0.22, 1.1],
      [0.235, 1.3],
      [0.215, 1.45],
      [0.08, 1.55],
    ]),
    cloth,
    { size: [SLIM, 1, 0.78] }
  );
  put(torso, new THREE.BoxGeometry(0.3, 0.15, 0.012), dark, { at: [0, 1.2, 0.196], turn: [-0.05, 0, 0.05] });
  put(torso, new THREE.PlaneGeometry(0.28, 0.13), slate, { at: [0, 1.2, 0.204], turn: [-0.05, 0, 0.05] });
  addFace(wearer, skin);
  addHair(wearer, 0x4a3a30);
  put(hat, new THREE.CylinderGeometry(0.118, 0.124, 0.075, fine(grain, 26, 12)), pale, { at: [0, 0.108, -0.006] });
  put(hat, new THREE.CylinderGeometry(0.126, 0.126, 0.026, fine(grain, 26, 12)), dark, { at: [0, 0.084, -0.006] });
  put(head, new THREE.TorusGeometry(0.02, 0.004, 5, fine(grain, 14, 7)), iron, {
    at: [0.104, -0.045, 0],
    turn: [0, FLAT, 0],
  });

  dressLegs({ thigh: dark, shin: pale, shoe: paint(0x2a2320, { roughness: 0.9 }), radius: 0.078, flare: 0.076 });
  for (const knee of knees) {
    put(knee, new THREE.CylinderGeometry(0.082, 0.082, 0.05, fine(grain, 18, 9)), dark, { at: [0, -0.14, 0] });
  }
  put(knees[0], new THREE.TorusGeometry(0.075, 0.014, 6, fine(grain, 18, 9)), iron, {
    at: [0, KNEE - HIP + 0.1, 0],
    turn: [FLAT, 0, 0],
  });
  dressArms(
    { sleeve: pale, hand: skin, radius: 0.064 },
    { sleeve: pale, hand: skin, radius: 0.064, bend: 1.3, splay: 0.24 }
  );
  for (const elbow of elbows) {
    put(elbow, new THREE.CylinderGeometry(0.07, 0.07, 0.045, fine(grain, 16, 8)), dark, { at: [0, -0.12, 0] });
  }
  put(elbows[1], new THREE.SphereGeometry(0.125, fine(grain, 20, 10), fine(grain, 14, 7)), iron, {
    at: [0, -0.36, 0.12],
  });
  for (let i = 0; i < 4; i++) {
    put(elbows[1], new THREE.TorusGeometry(0.022, 0.007, 5, fine(grain, 12, 6)), iron, {
      at: [0.03, -0.31 - i * 0.012, -0.03 - i * 0.036],
      turn: [0, i % 2 ? FLAT : 0, 0.4],
    });
  }
  Object.assign(gait, { stride: 0.46, swing: [0.4, 0.04] });
  return raiseHand(wearer, [-0.2, 1.8, 0.12]);
}

export function seeker(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, knees, elbows, gait, paint, put, skin, dressLegs, dressArms } = wearer;
  const plum = paint(0x5a2145, { roughness: 0.8, bothSides: true });
  const amber = paint(0xe0a13a, { roughness: 0.75, bothSides: true });
  const hide = paint(0x7a4a28, { roughness: 0.6 });
  const white = paint(0xeee6d8, { roughness: 0.9 });
  const brass = paint(0xc79a4a, { roughness: 0.3, metalness: 0.8 });
  const lens = paint(0x9fd4e8, { roughness: 0.1 });
  const wood = paint(0x7a4b28, { roughness: 0.7 });
  const straw = paint(0xd1a55e, { roughness: 1 });
  const hair = paint(0x7a3d1c, { roughness: 0.55, weave: 'hair' });
  put(
    torso,
    garment(grain, [
      [0.4, 0.46],
      [0.3, 0.76],
      [0.205, 1.04],
      [0.235, 1.3],
      [0.215, 1.45],
      [0.08, 1.55],
    ]),
    plum,
    { size: [SLIM, 1, 0.8] }
  );
  put(torso, new THREE.TorusGeometry(0.395, 0.022, 8, fine(grain, 34, 16)), amber, {
    at: [0, 0.48, 0],
    turn: [FLAT, 0, 0],
    size: [SLIM, 0.8, 1],
  });
  put(torso, new THREE.CylinderGeometry(0.212, 0.212, 0.06, fine(grain, 26, 12)), hide, {
    at: [0, 1.04, 0],
    size: [SLIM, 1, 0.82],
  });
  put(torso, new THREE.BoxGeometry(0.06, 0.06, 0.02), brass, { at: [0, 1.04, 0.178] });
  put(torso, new THREE.TorusGeometry(0.102, 0.04, 8, fine(grain, 22, 11)), amber, {
    at: [0, 1.555, 0.01],
    turn: [FLAT, 0, 0],
  });
  const knots = [
    [0.055, 1.55, -0.13],
    [0.07, 1.46, -0.2],
    [0.09, 1.33, -0.235],
    [0.085, 1.21, -0.22],
    [0.12, 1.09, -0.255],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const tail = new THREE.CatmullRomCurve3(knots);
  put(torso, new THREE.TubeGeometry(tail, fine(grain, 16, 8), 0.052, fine(grain, 8, 5)), amber, {
    at: [0, 0, -0.125],
    size: [1, 1, 0.45],
  });
  addFace(wearer, skin);
  wear(wearer, head, crop(grain), hair);
  put(hat, new THREE.TorusGeometry(0.112, 0.013, 8, fine(grain, 30, 14)), hide, {
    at: [0, 0.082, -0.008],
    turn: [FLAT + 0.16, 0, 0],
    size: [0.98, 1.14, 1.2],
  });
  for (const side of [-1, 1]) {
    put(hat, new THREE.TorusGeometry(0.034, 0.01, 8, fine(grain, 20, 10)), brass, {
      at: [side * 0.042, 0.096, 0.112],
      turn: [-0.3, side * 0.3, 0],
    });
    put(hat, new THREE.CylinderGeometry(0.032, 0.032, 0.012, fine(grain, 18, 9)), lens, {
      at: [side * 0.042, 0.096, 0.11],
      turn: [FLAT - 0.3, 0, -side * 0.3],
    });
  }
  dressLegs({ thigh: white, shoe: hide, radius: 0.074, flare: 0.06 });
  for (const knee of knees) {
    put(knee, new THREE.CylinderGeometry(0.083, 0.069, 0.27, fine(grain, 20, 10)), hide, { at: [0, -0.18, 0] });
    put(knee, new THREE.SphereGeometry(0.076, fine(grain, 16, 8), fine(grain, 10, 5)), hide, {
      at: [0, 0, 0.022],
      size: [1, 1, 0.8],
    });
  }
  dressArms(
    { sleeve: plum, hand: hide, radius: 0.068 },
    { sleeve: plum, hand: hide, radius: 0.068, bend: 0.95, splay: 0.38 }
  );
  for (const elbow of elbows) {
    put(elbow, new THREE.CylinderGeometry(0.083, 0.07, 0.17, fine(grain, 18, 9)), hide, { at: [0, -0.165, 0] });
  }
  put(torso, new THREE.CylinderGeometry(0.014, 0.017, 1.36, 8), wood, {
    at: [0.416, 1.0, 0.24],
    turn: [0.05, 0, -0.04],
  });
  put(torso, new THREE.ConeGeometry(0.09, 0.46, fine(grain, 12, 7)), straw, {
    at: [0.443, 1.76, 0.278],
    turn: [Math.PI + 0.05, 0, -0.04],
  });
  put(torso, new THREE.TorusGeometry(0.036, 0.013, 6, fine(grain, 14, 7)), brass, {
    at: [0.436, 1.58, 0.268],
    turn: [FLAT, 0, 0],
  });
  Object.assign(gait, { stride: 0.58, swing: [0.45, 0.02] });
  return raiseHand(wearer, [-0.2, 1.82, 0.13]);
}

export function armour(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, arms, legs, knees, gait, paint, part, put, dressLegs, dressArms } = wearer;
  const steel = paint(0xc3c9d2, { roughness: 0.32, metalness: 0.55, bothSides: true });
  const seam = paint(0x646a75, { roughness: 0.5, metalness: 0.5 });
  const brass = paint(0xd6a94f, { roughness: 0.3, metalness: 0.55 });
  const plume = paint(0x9c2430, { roughness: 0.95 });
  const cloth = paint(0x5a2145, { roughness: 0.9, bothSides: true });
  const black = paint(0x08080a, { roughness: 0.9 });
  const eyes = paint(0xffd27a, { glow: 1.6 });
  const wood = paint(0x5a3820, { roughness: 0.8 });
  const [around, up] = [fine(grain, 26, 12), fine(grain, 14, 7)];
  put(
    torso,
    garment(grain, [
      [0.225, 0.86],
      [0.19, 1.02],
      [0.25, 1.22],
      [0.255, 1.36],
      [0.2, 1.47],
      [0.09, 1.55],
    ]),
    steel,
    { size: [SLIM, 1, 0.82] }
  );
  put(
    torso,
    garment(grain, [
      [0.31, 0.56],
      [0.265, 0.74],
      [0.215, 0.9],
    ]),
    cloth,
    { size: [SLIM, 1, 0.82] }
  );
  put(torso, new THREE.CylinderGeometry(0.196, 0.206, 0.06, around), brass, { at: [0, 1.0, 0], size: [SLIM, 1, 0.85] });
  put(torso, new THREE.CylinderGeometry(0.1, 0.13, 0.09, around), seam, { at: [0, 1.55, 0] });

  put(head, new THREE.SphereGeometry(0.128, around, up), steel, { at: [0, 0.02, -0.004], size: [0.94, 1.16, 1.06] });
  put(head, new THREE.CylinderGeometry(0.129, 0.129, 0.05, around, 1, true, -1.15, 2.3), black, {
    at: [0, 0.034, 0],
    size: [0.95, 1, 1.07],
  });
  for (const side of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.012, 8, 6), eyes, { at: [side * 0.038, 0.034, 0.128] });
  }
  put(head, new THREE.TorusGeometry(0.138, 0.012, 6, fine(grain, 20, 10), Math.PI * 0.9), brass, {
    at: [0, 0.028, -0.004],
    turn: [0, FLAT, -0.16],
    size: [1.05, 1.1, 1],
  });
  const plumage = new Sculpt();
  for (let i = 0; i < 9; i++) {
    const k = i / 8;
    const [girth, sweep] = [0.022 + 0.036 * Math.sin(k * Math.PI * 0.86), k * 2.5];
    plumage.ball(
      ...([0, 0.2 + 0.1 * Math.sin(sweep) - 0.03 * k, -0.02 - 0.12 * (1 - Math.cos(sweep))] as const),
      ...([girth * 0.8, girth, girth * 1.15] as const),
      fine(grain, 10, 6),
      fine(grain, 7, 4),
      i % 2 ? 1.12 : 0.86
    );
  }
  put(hat, plumage.finish(), plume);
  const visor = part(head, [0, 0.03, 0]);
  const snout = new THREE.SphereGeometry(0.134, around, up, -FLAT * 0.86, Math.PI * 0.86, FLAT + 0.06, FLAT * 0.86);
  put(visor, snout.rotateY(FLAT), steel, { size: [0.95, 1.05, 1.24] });
  for (const side of [-1, 1]) {
    for (const row of [0, 1, 2]) {
      put(visor, new THREE.BoxGeometry(0.034, 0.008, 0.012), black, {
        at: [side * 0.032, -0.042 - row * 0.022, 0.151 - row * 0.012],
        turn: [0.35, side * 0.3, 0],
      });
    }
    put(visor, new THREE.CylinderGeometry(0.018, 0.018, 0.012, fine(grain, 12, 7)), brass, {
      at: [side * 0.126, 0, 0.004],
      turn: [0, 0, FLAT],
    });
  }

  dressLegs({ thigh: steel, shoe: seam, radius: 0.086, flare: 0.07 });
  knees.forEach((knee, i) => {
    put(knee, new THREE.SphereGeometry(0.088, around, up), brass, { at: [0, 0, 0.012], size: [1, 0.8, 1] });
    put(legs[i], new THREE.CylinderGeometry(0.1, 0.092, 0.03, around), seam, { at: [0, -0.16, 0] });
  });
  dressArms(
    { sleeve: steel, hand: seam, radius: 0.07 },
    { sleeve: steel, hand: seam, radius: 0.07, bend: 0.95, splay: 0.38 }
  );
  for (const arm of arms) {
    put(arm, new THREE.SphereGeometry(0.108, around, up), steel, { at: [0, 0.012, 0], size: [1, 0.82, 1.05] });
    put(arm, new THREE.CylinderGeometry(0.112, 0.114, 0.02, around), brass, { at: [0, -0.052, 0] });
  }
  put(torso, new THREE.CylinderGeometry(0.014, 0.014, 1.86, 8), wood, {
    at: [0.418, 1.16, 0.25],
    turn: [0.03, 0, -0.03],
  });
  put(torso, new THREE.ConeGeometry(0.03, 0.2, 6), steel, { at: [0.448, 2.16, 0.28], turn: [0.03, 0, -0.03] });
  put(torso, axeHead(), steel, { at: [0.447, 1.98, 0.276], turn: [0.03, 0, -0.03] });
  Object.assign(gait, { stride: 0.34, swing: [0.24, 0.02], bounce: 0.045 });
  const salute = raiseHand(wearer, [-0.2, 1.75, 0.16]);
  return (amount) => {
    salute(amount);
    visor.rotation.x = -1.1 * amount;
  };
}

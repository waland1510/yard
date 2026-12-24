import * as THREE from 'three';
import { makeTextTexture, paintTexture } from './canvas-textures';
import { beard as beardGeometry, long, tail } from './figure-heads';
import { Sculpt } from './figure-sculpt';
import { brimGeometry, garment } from './fugitive-cloth';
import { onFace } from './fugitive-face';
import { KNEE } from './fugitive-limbs';
import { addFace, addHair, type Gesture, HIP, raiseHand, SKIN, SLIM, type Wearer } from './outfit-kit';
import { makeRng } from './rng';

const FLAT = Math.PI / 2;

export function sweep(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, gait, paint, put, skin, dressLegs, dressArms } = wearer;
  const jacket = paint(0x3a332f, { roughness: 0.95, bothSides: true });
  const patch = paint(0x6d5b45, { roughness: 1 });
  const trousers = paint(0x4b4640, { roughness: 1 });
  const scarf = paint(0xc23a26, { roughness: 0.8 });
  const wood = paint(0x9a6a37, { roughness: 0.7 });
  const bristle = paint(0x16130f, { roughness: 1 });
  const rope = paint(0xc9ab74, { roughness: 1 });
  const boot = paint(0x1a1513, { roughness: 0.8 });
  put(
    torso,
    garment(grain, [
      [0.27, 0.76],
      [0.245, 0.95],
      [0.215, 1.08],
      [0.25, 1.3],
      [0.235, 1.45],
      [0.09, 1.555],
    ]),
    jacket,
    { size: [SLIM, 1, 0.78] }
  );
  put(torso, new THREE.BoxGeometry(0.1, 0.1, 0.02), patch, { at: [0.12, 0.92, 0.172], turn: [0.05, 0.4, 0.2] });
  put(torso, new THREE.TorusGeometry(0.105, 0.04, 10, 22), scarf, { at: [0, 1.555, 0.01], turn: [FLAT, 0, 0] });
  put(torso, new THREE.ConeGeometry(0.05, 0.16, 8), scarf, {
    at: [0.03, 1.46, 0.17],
    turn: [Math.PI - 0.15, 0, 0.2],
    size: [1, 1, 0.5],
  });
  for (const lay of [0, 0.045]) {
    put(torso, new THREE.TorusGeometry(0.29, 0.021, 8, 30), rope, {
      at: [0.015, 1.2 + lay, 0],
      turn: [0.08, 0, 0.75],
      size: [0.82, 1.18, 1],
    });
  }
  for (const side of [-1, 1]) {
    put(torso, new THREE.TorusGeometry(0.25, 0.021, 8, 30, Math.PI * 1.98), rope, {
      at: [0, 1.2, side * 0.012],
      turn: [FLAT, 0.72, 0],
      size: [1.0, 0.84, 1],
    });
  }

  addFace(wearer, skin);
  addHair(wearer, 0x1f1712);
  const cloth = paint(0x55504a, { roughness: 1 });
  put(hat, new THREE.SphereGeometry(0.152, 30, 16), cloth, {
    at: [0, 0.088, -0.022],
    turn: [0.14, 0, 0.05],
    size: [1, 0.55, 1.1],
  });
  put(hat, new THREE.CylinderGeometry(0.12, 0.12, 0.018, 22, 1, false, -FLAT, Math.PI), cloth, {
    at: [0, 0.052, 0.07],
    turn: [0.24, 0, 0],
    size: [1, 1, 1.05],
  });
  put(hat, new THREE.SphereGeometry(0.018, 8, 6), cloth, { at: [0, 0.148, -0.02] });
  const soot = paint(0x3a2f29, { roughness: 1 });
  put(head, new THREE.SphereGeometry(0.02, 14, 10), soot, {
    at: onFace(-0.05, -0.045, -0.0035),
    size: [1.1, 0.7, 0.3],
    turn: [0, -0.75, 0.3],
  });
  put(head, new THREE.SphereGeometry(0.016, 14, 10), soot, {
    at: onFace(0.046, -0.024, -0.003),
    size: [1.2, 0.6, 0.3],
    turn: [0, 0.7, -0.35],
  });

  dressLegs({ thigh: trousers, shoe: boot, radius: 0.08, flare: 0.062 });
  put(wearer.legs[0], new THREE.BoxGeometry(0.075, 0.08, 0.02), patch, { at: [0, -0.32, 0.076], turn: [0, 0, 0.15] });
  dressArms({ sleeve: jacket, hand: skin, radius: 0.066 }, { sleeve: jacket, hand: skin, radius: 0.066, bend: 2.1 });

  const foot = new THREE.Vector3(0.18, 0.86, 0.52);
  const top = new THREE.Vector3(0.36, 2.02, -0.42);
  const along = top.clone().sub(foot);
  const pole = put(torso, new THREE.CylinderGeometry(0.016, 0.016, along.length(), 8), wood);
  pole.position.copy(foot).addScaledVector(along, 0.5);
  pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize());
  const rng = makeRng(41);
  const brush = new THREE.Group();
  brush.position.copy(top);
  brush.rotation.set(-0.25, 0.55, 0);
  torso.add(brush);
  put(brush, new THREE.SphereGeometry(0.055, 12, 10), wood);
  for (let i = 0; i < 64; i++) {
    const spoke = put(brush, new THREE.ConeGeometry(0.017, 0.3, 4), bristle);
    spoke.geometry.translate(0, 0.15, 0);
    spoke.rotation.set((rng() - 0.5) * 0.75, 0, (i / 64) * Math.PI * 2);
    spoke.scale.setScalar(0.88 + rng() * 0.2);
  }
  Object.assign(gait, { swing: [0.36, 0.03] });
  return raiseHand(wearer, [-0.12, 1.75, 0.15]);
}

function pearls(): THREE.CanvasTexture {
  const texture = paintTexture(1024, 512, (ctx) => {
    ctx.fillStyle = '#0d0d12';
    ctx.fillRect(0, 0, 1024, 512);
    const button = (x: number, y: number, r: number) => {
      ctx.fillStyle = '#fbf7ee';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    const ring = (x: number, y: number, radius: number, count: number, r: number) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        button(x + Math.cos(a) * radius, y + Math.sin(a) * radius, r);
      }
    };
    for (let i = 0; i < 4; i++) {
      const x = 128 + i * 256;
      for (const [radius, count] of [
        [74, 26],
        [52, 18],
        [28, 10],
      ]) {
        ring(x, 300, radius, count, 6.5);
      }
      button(x, 300, 11);
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4;
        for (const far of [-40, 40]) button(x + Math.cos(a) * far, 300 + Math.sin(a) * far, 4);
      }
      for (let k = 0; k <= 16; k++) button(i * 256 + 8, 40 + k * 28, 6);
      for (let k = -4; k <= 4; k++) button(x + k * 17, 150 + Math.abs(k) * 11, 6.5);
    }
    for (const y of [22, 44, 434, 458, 484]) for (let x = 9; x < 1024; x += 18) button(x, y, 6);
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

export function pearly(wearer: Wearer): Gesture {
  const { grain, torso, hat, elbows, gait, paint, part, put, skin, dressLegs, dressArms } = wearer;
  const sewn = { roughness: 0.4, glow: 0.42, glowColor: 0xffffff };
  const suit = paint(0xffffff, { ...sewn, picture: pearls(), bothSides: true });
  const sleevePicture = pearls();
  sleevePicture.repeat.set(0.5, 1);
  const sleeve = paint(0xffffff, { ...sewn, picture: sleevePicture });
  const black = paint(0x101014, { roughness: 0.7 });
  const pearl = paint(0xfbf7ee, { roughness: 0.25, glow: 0.2 });
  const kerchief = paint(0xc8232c, { roughness: 0.7 });
  put(
    torso,
    garment(grain, [
      [0.315, 0.66],
      [0.285, 0.8],
      [0.225, 1.04],
      [0.25, 1.28],
      [0.235, 1.44],
      [0.09, 1.55],
    ]),
    suit,
    { size: [SLIM, 1, 0.78], turn: [0, Math.PI / 8, 0] }
  );
  put(torso, new THREE.TorusGeometry(0.1, 0.034, 10, 22), kerchief, { at: [0, 1.555, 0.01], turn: [FLAT, 0, 0] });
  put(torso, new THREE.ConeGeometry(0.06, 0.16, 10), kerchief, {
    at: [0, 1.46, 0.165],
    turn: [Math.PI - 0.1, 0, 0],
    size: [1.2, 1, 0.5],
  });

  addFace(wearer, skin);
  addHair(wearer, 0x4a3626);
  put(hat, new THREE.CylinderGeometry(0.21, 0.215, 0.026, 40), black, { at: [0, 0.07, 0] });
  put(hat, new THREE.CylinderGeometry(0.125, 0.135, 0.1, 24), black, { at: [0, 0.13, 0] });
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    put(hat, new THREE.SphereGeometry(0.014, 6, 5), pearl, { at: [Math.cos(a) * 0.215, 0.073, Math.sin(a) * 0.215] });
    if (i % 2 === 0)
      put(hat, new THREE.SphereGeometry(0.014, 6, 5), pearl, { at: [Math.cos(a) * 0.137, 0.115, Math.sin(a) * 0.137] });
  }
  for (const [color, lean, back] of [
    [0xff86b3, -0.5, 0],
    [0xfff6ea, 0, -0.02],
    [0x5aa9ff, 0.5, 0],
  ]) {
    const plume = paint(color, { roughness: 1, glow: 0.12 });
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const out = 0.05 + t * 0.14 + t * t * 0.1;
      const size = 0.045 + Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.8) * 0.045;
      put(hat, new THREE.SphereGeometry(size, 10, 8), plume, {
        at: [Math.sin(lean) * out * 1.5, 0.17 + Math.sin(t * 1.9) * 0.3, back - 0.02 - t * t * 0.13],
        size: [1, 0.85, 0.75],
      });
    }
  }

  dressLegs({ thigh: black, shin: sleeve, shoe: black, radius: 0.074, flare: 0.135 });
  dressArms({ sleeve, hand: skin, radius: 0.068 }, { sleeve, hand: skin, radius: 0.068, bend: 1.45 });
  const tin = makeTextTexture('FARES PLEASE', { width: 512, height: 128, bg: '#c8232c', fg: '#fff6da', fontPx: 60 });
  tin.wrapS = THREE.RepeatWrapping;
  tin.repeat.set(2, 1);
  tin.offset.set(0.5, 0);
  const bucket = part(elbows[1], [0, -0.36, 0.05]);
  bucket.rotation.x = 1.45;
  put(bucket, new THREE.CylinderGeometry(0.095, 0.085, 0.17, 24), paint(0xffffff, { picture: tin, roughness: 0.35 }));
  put(bucket, new THREE.TorusGeometry(0.095, 0.01, 8, 24), pearl, { at: [0, 0.085, 0], turn: [FLAT, 0, 0] });
  Object.assign(gait, { swing: [0.36, 0.08] });
  const reach = raiseHand(wearer, [-0.195, 1.84, 0.12]);
  return (amount) => {
    reach(amount);
    hat.position.set(0, 0.09 * amount, 0);
    hat.rotation.set(0.14 * amount, 0, 0.16 * amount);
    bucket.rotation.z = Math.sin(amount * Math.PI * 6) * 0.16;
  };
}

function tunicPicture(): THREE.CanvasTexture {
  const texture = paintTexture(1024, 512, (ctx) => {
    ctx.fillStyle = '#b3161d';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#15151c';
    for (let i = 0; i < 8; i++) ctx.fillRect(i * 128 + 46, 0, 36, 512);
    ctx.fillStyle = '#e9b93f';
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(i * 128 + 40, 0, 8, 512);
      ctx.fillRect(i * 128 + 80, 0, 8, 512);
    }
    for (const y of [402, 470]) ctx.fillRect(0, y, 1024, 22);
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function cypher(): THREE.CanvasTexture {
  return paintTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#b3161d';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#e9b93f';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 244, 244);
    ctx.fillStyle = '#ffd35c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 150px Georgia, "Times New Roman", serif';
    ctx.fillText('X R', 128, 168, 230);
    ctx.beginPath();
    ctx.moveTo(74, 84);
    for (const [x, y] of [
      [60, 24],
      [98, 54],
      [128, 14],
      [158, 54],
      [196, 24],
      [182, 84],
    ]) {
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  });
}

export function beefeater(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, arms, gait, paint, part, put, dressLegs, dressArms } = wearer;
  const cheeks = paint(0xd39a80, SKIN);
  const tunic = paint(0xffffff, { picture: tunicPicture(), roughness: 0.6, bothSides: true });
  const red = paint(0xb3161d, { roughness: 0.65 });
  const gold = paint(0xe9b93f, { roughness: 0.35, metalness: 0.5 });
  const black = paint(0x101014, { roughness: 0.6 });
  const white = paint(0xfbf8ef, { roughness: 0.9 });
  const beard = paint(0xc9c5bb, { roughness: 0.7, weave: 'hair' });
  const steel = paint(0xd5dae2, { roughness: 0.2, metalness: 0.85 });
  put(
    torso,
    garment(grain, [
      [0.4, 0.5],
      [0.36, 0.72],
      [0.235, 1.02],
      [0.265, 1.28],
      [0.245, 1.45],
      [0.1, 1.55],
    ]),
    tunic,
    { size: [SLIM, 1, 0.8] }
  );
  put(torso, new THREE.CylinderGeometry(0.247, 0.25, 0.06, 30), black, { at: [0, 1.02, 0], size: [SLIM, 1, 0.82] });
  put(torso, new THREE.BoxGeometry(0.09, 0.075, 0.02), gold, { at: [0, 1.02, 0.206] });
  put(
    torso,
    new THREE.CylinderGeometry(0.262, 0.268, 0.26, 16, 1, true, -0.54, 1.08),
    paint(0xffffff, { picture: cypher(), glow: 0.3, glowColor: 0xffffff }),
    { at: [0, 1.225, 0.006], size: [SLIM, 1, 0.81] }
  );
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    put(torso, new THREE.SphereGeometry(0.036, 8, 6), white, {
      at: [Math.cos(a) * 0.15, 1.566 + (i % 2) * 0.014, Math.sin(a) * 0.15],
      turn: [0, -a, 0],
      size: [1.5, 1, 0.62],
    });
  }

  addFace(wearer, cheeks);
  addHair(wearer, 0xc9c5bb);
  put(head, beardGeometry(grain), beard, { at: [0, -0.078, -0.012], size: [1.16, 1.12, 1.2] });
  put(head, new THREE.SphereGeometry(0.05, 20, 16), beard, { at: [0, -0.13, 0.066], size: [1.05, 1, 0.62] });
  put(hat, new THREE.CylinderGeometry(0.2, 0.205, 0.022, 30), black, { at: [0, 0.066, 0] });
  put(hat, new THREE.CylinderGeometry(0.155, 0.128, 0.115, 26), black, { at: [0, 0.13, 0] });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    put(hat, new THREE.SphereGeometry(0.024, 8, 6), [red, white, gold][i % 3], {
      at: [Math.cos(a) * 0.143, 0.094, Math.sin(a) * 0.143],
    });
  }

  dressLegs({ thigh: red, shoe: black, radius: 0.07, flare: 0.052 });
  for (const knee of wearer.knees) {
    put(knee, new THREE.SphereGeometry(0.034, 14, 10), white, { at: [0, KNEE - 0.637, 0.115], size: [1, 0.6, 0.8] });
    put(knee, new THREE.SphereGeometry(0.017, 10, 8), red, { at: [0, KNEE - 0.622, 0.132] });
    put(knee, new THREE.TorusGeometry(0.068, 0.012, 10, 28), gold, { at: [0, -0.045, 0], turn: [FLAT, 0, 0] });
  }
  dressArms(
    { sleeve: red, hand: white, radius: 0.082 },
    { sleeve: red, hand: white, radius: 0.082, bend: 1.05, splay: 0.42 }
  );
  for (const elbow of wearer.elbows)
    put(elbow, new THREE.TorusGeometry(0.075, 0.018, 8, 18), gold, { at: [0, -0.19, 0], turn: [FLAT, 0, 0] });

  const staff = part(torso, [0.418, 0.02, 0.24]);
  put(staff, new THREE.CylinderGeometry(0.017, 0.017, 1.92, 10), paint(0x5a2a1c, { roughness: 0.5 }), {
    at: [0, 0.96, 0],
  });
  const blade = new THREE.Shape();
  blade.moveTo(0, 0.44);
  for (const [x, y] of [
    [0.055, 0.16],
    [0.05, 0.1],
    [0.13, 0.15],
    [0.1, 0.03],
    [0.03, 0],
    [-0.03, 0],
    [-0.1, 0.03],
    [-0.13, 0.15],
    [-0.05, 0.1],
    [-0.055, 0.16],
  ]) {
    blade.lineTo(x, y);
  }
  put(staff, new THREE.ExtrudeGeometry(blade, { depth: 0.014, bevelEnabled: false }), steel, { at: [0, 1.9, -0.007] });
  put(staff, new THREE.ConeGeometry(0.055, 0.17, 12), red, { at: [0, 1.81, 0] });
  put(staff, new THREE.SphereGeometry(0.034, 10, 8), gold, { at: [0, 1.89, 0] });
  Object.assign(gait, { swing: [0.3, 0.02], stride: 0.42 });

  const reach = raiseHand(wearer);
  const guard = arms[1].quaternion.clone();
  const outwards = guard.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.32));
  return (amount) => {
    reach(amount);
    arms[1].quaternion.copy(guard).slerp(outwards, amount);
    staff.rotation.z = -0.24 * amount;
  };
}

const BOX = { width: 0.68, from: 0.5, to: 2.0 };
const CROUCH = 0.46;

export function phoneBox(wearer: Wearer): Gesture {
  const { torso, arms, legs, gait, paint, put, skin, dressLegs, dressArms } = wearer;
  const red = paint(0xc4161c, { roughness: 0.32 });
  const black = paint(0x101014, { roughness: 0.6 });
  const white = paint(0xf6f3ea);
  const inside = paint(0x5c4a33, { roughness: 1, glow: 0.75, glowColor: 0xffc878, bothSides: true });
  const half = BOX.width / 2;
  const tall = BOX.to - BOX.from;
  const middle = (BOX.from + BOX.to) / 2;
  put(torso, new THREE.CylinderGeometry(0.13, 0.17, 0.75, 16), black, { at: [0, 1.2, 0] });
  addFace(wearer, skin);
  addHair(wearer, 0x2a1d16);

  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      put(torso, new THREE.BoxGeometry(0.075, tall, 0.075), red, {
        at: [x * (half - 0.037), middle, z * (half - 0.037)],
      });
    }
  }
  put(torso, new THREE.PlaneGeometry(BOX.width - 0.1, tall - 0.2), inside, { at: [0, middle - 0.04, -half + 0.05] });
  const sign = makeTextTexture('TELEPHONE', { width: 512, height: 96, bg: '#fff4d6', fg: '#1a1410', fontPx: 74 });
  const lit = paint(0xffffff, { picture: sign, glow: 0.95, glowColor: 0xffffff });
  for (let side = 0; side < 4; side++) {
    const wall = new THREE.Group();
    wall.rotation.y = side * FLAT;
    torso.add(wall);
    const bar = (width: number, height: number, x: number, y: number) =>
      put(wall, new THREE.BoxGeometry(width, height, 0.03), red, { at: [x, y, half - 0.03] });
    put(wall, new THREE.BoxGeometry(BOX.width, 0.17, 0.05), red, { at: [0, BOX.from + 0.085, half - 0.03] });
    put(wall, new THREE.BoxGeometry(BOX.width, 0.15, 0.06), red, { at: [0, BOX.to - 0.075, half - 0.025] });
    put(wall, new THREE.PlaneGeometry(0.5, 0.095), lit, { at: [0, BOX.to - 0.072, half + 0.007] });
    const rows = side % 2 === 0 ? 7 : 3;
    for (let i = 1; i < rows; i++) {
      const y = BOX.from + 0.17 + ((tall - 0.32) * i) / rows;
      if (side === 0 && Math.abs(y - 1.69) < 0.075) continue;
      bar(BOX.width - 0.1, 0.018, 0, y);
    }
    for (const x of [-0.19, 0.19]) bar(0.018, tall - 0.3, x, middle - 0.01);
  }
  put(torso, new THREE.BoxGeometry(BOX.width + 0.05, 0.045, BOX.width + 0.05), red, { at: [0, BOX.to + 0.02, 0] });
  put(torso, new THREE.SphereGeometry(0.42, 24, 10, 0, Math.PI * 2, 0, 0.86), red, {
    at: [0, BOX.to - 0.21, 0],
    size: [1, 0.86, 1],
  });
  put(torso, new THREE.BoxGeometry(BOX.width + 0.03, 0.05, BOX.width + 0.03), black, { at: [0, BOX.from + 0.01, 0] });

  dressLegs({ thigh: black, shoe: paint(0x0b0b0d, { roughness: 0.2 }), radius: 0.07 });
  dressArms({ sleeve: black, hand: white, splay: 0.16, bend: 0.25 });
  arms.forEach((arm, i) => {
    arm.position.x = (i === 0 ? -1 : 1) * (half + 0.01);
  });
  Object.assign(gait, { stride: 0.34, swing: [0.4, 0.4], bounce: 0.05 });

  return (amount) => {
    torso.position.y = -CROUCH * amount;
    legs.forEach((leg) => {
      leg.position.y = HIP - CROUCH * amount;
      leg.scale.y = 1 - (CROUCH / HIP) * amount;
    });
    arms.forEach((arm, i) => {
      arm.position.x = (i === 0 ? -1 : 1) * (half + 0.01 - 0.16 * amount);
      arm.rotation.z = (i === 0 ? -1 : 1) * 0.16 * (1 - amount);
    });
    lit.emissiveIntensity = 0.95 + 0.7 * amount;
  };
}

export function witch(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, gait, paint, put, dressLegs, dressArms } = wearer;
  const pale = paint(0xe3cfc2, SKIN);
  const robe = paint(0x1c1526, { roughness: 0.85, bothSides: true });
  const lining = paint(0x4b2a6b, { roughness: 0.6, bothSides: true });
  const silver = paint(0xb9bcc8, { roughness: 0.25, metalness: 0.8 });
  const hair = paint(0x1a1418, { roughness: 0.5, weave: 'hair', bothSides: true });
  const wood = paint(0x6d4526, { roughness: 0.8 });
  const straw = paint(0xc39a55, { roughness: 1 });
  put(
    torso,
    garment(grain, [
      [0.44, 0.2],
      [0.33, 0.55],
      [0.18, 1.02],
      [0.215, 1.26],
      [0.205, 1.43],
      [0.08, 1.55],
    ]),
    robe,
    { size: [SLIM, 1, 0.84] }
  );
  put(
    torso,
    garment(grain, [
      [0.31, 1.12],
      [0.27, 1.32],
      [0.14, 1.53],
    ]),
    lining,
    { size: [SLIM, 1, 0.86] }
  );
  put(torso, new THREE.TorusGeometry(0.182, 0.018, 8, 26), silver, {
    at: [0, 1.02, 0],
    turn: [FLAT, 0, 0],
    size: [1, 0.85, 1],
  });
  put(torso, new THREE.CylinderGeometry(0.19, 0.1, 0.16, 20, 1, true, 0.75, Math.PI * 2 - 1.5), lining, {
    at: [0, 1.59, 0],
  });
  addFace(wearer, pale);
  put(head, long(grain), hair, { at: [0, -0.05, 0], size: [1.12, 0.92, 1.08] });
  put(hat, brimGeometry(0.31, 0.035, grain), robe, { at: [0, 0.075, 0], turn: [0.05, 0, 0.04] });
  put(hat, new THREE.CylinderGeometry(0.085, 0.142, 0.22, 22), robe, { at: [0, 0.19, 0] });
  put(hat, new THREE.CylinderGeometry(0.042, 0.085, 0.16, 18), robe, {
    at: [-0.018, 0.365, -0.012],
    turn: [-0.08, 0, 0.22],
  });
  put(hat, new THREE.ConeGeometry(0.042, 0.17, 14), robe, { at: [-0.075, 0.505, -0.03], turn: [-0.15, 0, 0.62] });
  put(hat, new THREE.CylinderGeometry(0.138, 0.145, 0.042, 24), lining, { at: [0, 0.105, 0] });
  put(hat, new THREE.BoxGeometry(0.055, 0.052, 0.014), silver, { at: [0, 0.107, 0.142] });

  dressLegs({ thigh: robe, shoe: paint(0x0b0b0d, { roughness: 0.25 }) });
  dressArms(
    { sleeve: robe, hand: pale, radius: 0.07 },
    { sleeve: robe, hand: pale, radius: 0.07, bend: 0.95, splay: 0.38 }
  );
  put(torso, new THREE.CylinderGeometry(0.015, 0.018, 1.3, 8), wood, {
    at: [0.416, 1.0, 0.24],
    turn: [0.05, 0, -0.04],
  });
  put(torso, new THREE.ConeGeometry(0.105, 0.42, 12), straw, {
    at: [0.443, 1.72, 0.275],
    turn: [Math.PI + 0.05, 0, -0.04],
  });
  put(torso, new THREE.TorusGeometry(0.035, 0.014, 6, 14), lining, { at: [0.436, 1.56, 0.267], turn: [FLAT, 0, 0] });
  Object.assign(gait, { stride: 0.4, swing: [0.34, 0.02] });
  return raiseHand(wearer, [-0.25, 1.75, 0.13]);
}

export function pink(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, arms, paint, put, dressLegs, dressArms } = wearer;
  const tan = paint(0xe8b892, SKIN);
  const coat = paint(0xff3f9d, { roughness: 0.42, bothSides: true });
  const blush = paint(0xffc2de, { roughness: 0.5, bothSides: true });
  const blonde = paint(0xf6d264, { roughness: 0.5, weave: 'hair' });
  const white = paint(0xffffff, { roughness: 0.3 });
  const gold = paint(0xf0c04a, { roughness: 0.25, metalness: 0.7 });
  const shades = paint(0x2a1430, { roughness: 0.12 });
  put(
    torso,
    garment(grain, [
      [0.42, 0.52],
      [0.31, 0.76],
      [0.165, 1.05],
      [0.215, 1.28],
      [0.205, 1.43],
      [0.08, 1.55],
    ]),
    coat,
    { size: [SLIM, 1, 0.82] }
  );
  put(torso, new THREE.TorusGeometry(0.405, 0.03, 10, 34), blush, {
    at: [0, 0.54, 0],
    turn: [FLAT, 0, 0],
    size: [1, 0.82, 1],
  });
  put(torso, new THREE.CylinderGeometry(0.176, 0.178, 0.055, 26), white, { at: [0, 1.05, 0], size: [SLIM, 1, 0.84] });
  put(torso, new THREE.BoxGeometry(0.06, 0.06, 0.02), gold, { at: [0, 1.05, 0.15] });
  put(torso, new THREE.CylinderGeometry(0.165, 0.105, 0.11, 20, 1, true, 0.6, Math.PI * 2 - 1.2), blush, {
    at: [0, 1.57, 0],
  });
  for (const y of [1.17, 1.28])
    put(torso, new THREE.SphereGeometry(0.016, 8, 6), gold, { at: [0, y, y * 0.12 + 0.022] });

  addFace(wearer, tan, false);
  for (const side of [-1, 1]) {
    put(head, new THREE.TorusGeometry(0.031, 0.009, 8, 18), white, {
      at: [side * 0.036, 0.006, 0.107],
      turn: [0, side * 0.25, 0],
    });
    put(head, new THREE.CylinderGeometry(0.031, 0.031, 0.008, 18), shades, {
      at: [side * 0.036, 0.006, 0.105],
      turn: [FLAT, 0, -side * 0.25],
    });
  }
  put(head, new THREE.SphereGeometry(0.014, 16, 12), paint(0xd61f6f, { roughness: 0.3, weave: 'smooth' }), {
    at: onFace(0, -0.0545, -0.004),
    size: [1.35, 0.62, 0.5],
  });
  put(head, tail(grain), blonde, { at: [0, -0.066, -0.004], size: [1.1, 1.05, 1.1] });
  const lock = new THREE.CatmullRomCurve3(
    [
      [0, 0.05, -0.15],
      [0.012, -0.06, -0.2],
      [-0.014, -0.16, -0.212],
      [0.016, -0.26, -0.19],
      [0, -0.36, -0.172],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z))
  );
  const [rings, round] = grain === 'near' ? [24, 16] : [8, 8];
  const swell = lock.getPoints(rings).map(({ x, y, z }, i) => {
    const wide = 0.034 * Math.sin(Math.PI * (0.12 + 0.88 * (i / rings))) ** 0.7;
    return { at: [x, y, z] as const, rx: wide, ry: wide * 0.8 };
  });
  put(head, new Sculpt().tube(swell, round).finish(), blonde);
  put(hat, new THREE.SphereGeometry(0.135, 24, 12, 0, Math.PI * 2, 0, FLAT), blush, { at: [0, 0.082, -0.01] });
  put(hat, new THREE.CylinderGeometry(0.16, 0.345, 0.055, 36, 1, true), blush, {
    at: [0, 0.072, 0],
    turn: [0.02, 0, 0],
  });
  put(hat, new THREE.CylinderGeometry(0.138, 0.142, 0.045, 26), coat, { at: [0, 0.104, -0.008] });
  for (const side of [-1, 1])
    put(hat, new THREE.SphereGeometry(0.045, 10, 8), coat, {
      at: [0.12, 0.112 + side * 0.035, 0.09],
      size: [0.5, 1, 0.8],
      turn: [side * 0.5, 0.7, 0],
    });

  dressLegs({ thigh: tan, shin: white, shoe: white, radius: 0.062, flare: 0.055 });
  dressArms({ sleeve: coat, hand: white, radius: 0.056 });
  put(arms[1], new THREE.BoxGeometry(0.11, 0.2, 0.3), blush, { at: [0.01, -0.84, 0] });
  put(arms[1], new THREE.BoxGeometry(0.115, 0.05, 0.305), coat, { at: [0.01, -0.76, 0] });
  put(arms[1], new THREE.TorusGeometry(0.085, 0.012, 8, 20, Math.PI), gold, {
    at: [0.01, -0.73, 0],
    turn: [0, FLAT, 0],
  });
  return raiseHand(wearer, [-0.27, 1.73, 0.13]);
}

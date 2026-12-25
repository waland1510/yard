import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { garment, sewn } from './fugitive-cloth';
import { type Gesture, raiseHand, SLIM, type Wearer } from './outfit-kit';
import { raccoonHead } from './outfits-toronto-raccoon';

const FLAT = Math.PI / 2;

const VEST = [
  [0.275, 0.76],
  [0.265, 0.92],
  [0.235, 1.08],
  [0.255, 1.3],
  [0.24, 1.44],
  [0.1, 1.55],
] as const;

const credentials = () =>
  paintTexture(256, 128, (ctx) => {
    ctx.fillStyle = '#fff36b';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#1b1d22';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 44px Helvetica, Arial, sans-serif';
    ctx.fillText('VERY', 128, 34);
    ctx.font = '900 58px Helvetica, Arial, sans-serif';
    ctx.fillText('OFFICIAL', 128, 89, 236);
  });

const checklist = () =>
  paintTexture(96, 128, (ctx) => {
    ctx.fillStyle = '#fdfaf0';
    ctx.fillRect(0, 0, 96, 128);
    ctx.lineWidth = 5;
    for (let row = 0; row < 5; row++) {
      const y = 30 + row * 21;
      ctx.strokeStyle = '#8c9199';
      ctx.beginPath();
      ctx.moveTo(38, y);
      ctx.lineTo(84 - (row % 3) * 12, y);
      ctx.stroke();
      ctx.strokeStyle = '#1f8a4c';
      ctx.beginPath();
      ctx.moveTo(10, y - 2);
      ctx.lineTo(17, y + 6);
      ctx.lineTo(29, y - 9);
      ctx.stroke();
    }
  });

/** No door in the city has ever questioned the clipboard. */
export function inspector(wearer: Wearer): Gesture {
  const { grain, torso, hat, head, gait, paint, put, dressLegs, dressArms } = wearer;
  const { fur, wag } = raccoonHead(wearer, { ear: [0.172, 0.082] });
  const orange = paint(0xff6b1f, { roughness: 0.7, bothSides: true, glow: 0.18 });
  const lime = paint(0xf4f04a, { roughness: 0.6, glow: 0.2 });
  const silver = paint(0xe9eef0, { roughness: 0.25 });
  const navy = paint(0x2c3950);
  const black = paint(0x1b1d22, { roughness: 0.6 });
  const white = paint(0xf6f4ec, { roughness: 0.35, weave: 'smooth' });
  const squash = { size: [SLIM, 1, 0.8] } as const;
  put(torso, garment(grain, VEST), orange, squash);
  const hoop = (y: number, height: number, out: number) =>
    sewn(grain, VEST, [[y, -Math.PI, Math.PI] as const, [y + height, -Math.PI, Math.PI] as const], {
      out,
      columns: 60,
    });
  put(torso, hoop(0.86, 0.095, 0.006), lime, squash);
  put(torso, hoop(0.885, 0.045, 0.011), silver, squash);
  for (const middle of [-0.62, 0.62, Math.PI - 0.62, Math.PI + 0.62]) {
    const strap = (half: number) => [0.955, 1.2, 1.46].map((y) => [y, middle - half, middle + half] as const);
    put(torso, sewn(grain, VEST, strap(0.16), { out: 0.006 }), lime, squash);
    put(torso, sewn(grain, VEST, strap(0.075), { out: 0.011 }), silver, squash);
  }
  put(
    torso,
    sewn(
      grain,
      VEST,
      [
        [0.77, -0.02, 0.02],
        [1.45, -0.02, 0.02],
      ],
      { out: 0.004 }
    ),
    black,
    squash
  );
  put(
    torso,
    new THREE.CylinderGeometry(0.256, 0.244, 0.15, 14, 1, true, Math.PI - 0.72, 1.44),
    paint(0xffffff, { picture: credentials(), roughness: 0.6 }),
    {
      at: [0, 1.225, 0],
      size: [SLIM * 1.055, 1, 0.8 * 1.055],
    }
  );
  put(torso, new THREE.CylinderGeometry(0.128, 0.112, 0.07, 26, 1, true), navy, { at: [0, 1.55, -0.008] });

  for (const side of [-1, 1])
    put(torso, new THREE.BoxGeometry(0.012, 0.25, 0.006), black, {
      at: [side * 0.034, 1.39, 0.2],
      turn: [-0.12, 0, side * -0.27],
    });
  put(torso, new THREE.BoxGeometry(0.085, 0.11, 0.008), white, { at: [0, 1.22, 0.216], turn: [-0.04, 0, 0] });
  put(torso, new THREE.BoxGeometry(0.087, 0.026, 0.01), navy, { at: [0, 1.262, 0.2155], turn: [-0.04, 0, 0] });
  put(torso, new THREE.SphereGeometry(0.02, 10, 7), fur.paw, { at: [0, 1.213, 0.22], size: [1.1, 0.9, 0.3] });

  const [round, tall] = grain === 'near' ? [36, 14] : [18, 7];
  put(hat, new THREE.SphereGeometry(0.158, round, tall, 0, Math.PI * 2, 0, FLAT), white, {
    at: [0, 0.07, -0.004],
    size: [1, 0.94, 1.1],
  });
  put(hat, new THREE.CylinderGeometry(0.17, 0.176, 0.016, round), white, { at: [0, 0.072, 0.012], size: [1, 1, 1.16] });
  for (const x of [-0.045, 0, 0.045])
    put(hat, new THREE.TorusGeometry(0.157, 0.011, 6, round, Math.PI), white, {
      at: [x, 0.07, -0.004],
      size: [1.1, 0.96 - Math.abs(x) * 1.4, 1],
      turn: [0, FLAT, 0],
    });
  put(hat, new THREE.SphereGeometry(0.03, 12, 8), orange, {
    at: [0, 0.135, 0.151],
    size: [1, 1, 0.4],
    turn: [-0.35, 0, 0],
  });
  put(head, new THREE.CylinderGeometry(0.007, 0.007, 0.15, 8), lime, { at: [-0.176, 0.03, 0.05], turn: [1.25, 0, 0] });

  dressLegs({ thigh: navy, shoe: paint(0xa86a34, { roughness: 0.6 }), radius: 0.074 });
  dressArms({ sleeve: navy, hand: fur.paw }, { sleeve: navy, hand: fur.paw, bend: 1.75, splay: 0.02, grip: 1.3 });
  const board = new THREE.Group();
  board.position.set(0.175, 1.27, 0.315);
  board.rotation.set(-0.2, 0.16, -0.05);
  torso.add(board);
  const wood = paint(0x8a5a34, { roughness: 0.7, weave: 'smooth' });
  put(board, new THREE.BoxGeometry(0.225, 0.31, 0.012), wood);
  put(board, new THREE.PlaneGeometry(0.195, 0.26), paint(0xffffff, { picture: checklist(), roughness: 0.8 }), {
    at: [0, -0.014, 0.0075],
  });
  put(board, new THREE.BoxGeometry(0.095, 0.03, 0.02), silver, { at: [0, 0.14, 0.01] });

  Object.assign(gait, { stride: 0.44, swing: [0.3, 0], bounce: 0.035 });
  const salute = raiseHand(wearer, [-0.17, 1.775, 0.15]);
  return (amount) => {
    salute(amount);
    wag(amount);
  };
}

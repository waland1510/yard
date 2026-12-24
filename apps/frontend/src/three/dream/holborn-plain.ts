import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { makeRng, pickFrom } from '../rng';

const pinkBrick = () =>
  paintTexture(512, 512, (ctx) => {
    const rng = makeRng(221);
    ctx.fillStyle = '#fff6f2';
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 32; row++) {
      for (let col = -1; col < 13; col++) {
        ctx.fillStyle = pickFrom(rng, ['#f2b3c4', '#eda6ba', '#f6c0cd', '#f0adbf', '#f3b8c2', '#eaa0b8']);
        ctx.fillRect(((col + (row % 2) * 0.5) * 512) / 13, row * 16, 37, 14);
      }
    }
  });

const curtained = () =>
  paintTexture(256, 384, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 384);
    sky.addColorStop(0, '#a9dcee');
    sky.addColorStop(1, '#eefaf6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 384);
    for (const side of [1, -1]) {
      ctx.save();
      if (side < 0) {
        ctx.translate(256, 0);
        ctx.scale(-1, 1);
      }
      ctx.fillStyle = '#ff8fbd';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(116, 0);
      ctx.bezierCurveTo(96, 99, 70, 142, 30, 220);
      ctx.lineTo(70, 384);
      ctx.lineTo(0, 384);
      ctx.fill();
      ctx.fillStyle = '#f0bf5a';
      ctx.fillRect(0, 213, 35, 12);
      ctx.restore();
    }
  });

/** On modest machines London lays its brick and curtains on as pictures, which paint alone cannot turn pink. */
export function pastelPictures(london: THREE.Group, keep: <T extends THREE.Texture>(texture: T) => T) {
  const [brick, window] = [keep(pinkBrick()), keep(curtained())];
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
  brick.repeat.set(3.4, 3.9);
  london.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const { material, name } = part;
    if (name === 'court-window' && material instanceof THREE.MeshBasicMaterial) {
      material.map = window;
      material.color.setScalar(0.95);
    }
    if (name === 'court-brick' && material instanceof THREE.MeshStandardMaterial) {
      Object.assign(material, { map: brick, bumpMap: brick, emissiveMap: brick });
      material.color.setScalar(1);
      material.emissive.set(0x2c1c20);
    }
  });
}

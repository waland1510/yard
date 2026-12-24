import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { makeRng, pickFloat } from './rng';
import { unlit } from './tube-plan';
import type { Place, TunnelStyle } from './tunnel';

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

export const CHUTE_LENGTH = 110;
const CHUTE_RUN = 78;
export const CHUTE_SLOPE = 0.24;
const ACROSS = new THREE.Vector3(1, 0, 0);

export const slid = (t: number) => CHUTE_RUN * t * t * (2.2 - 1.2 * t);

export function rideChute(steady: boolean): Place {
  const sway = steady ? 0 : 1;
  return (t, eye, target) => {
    const along = slid(t);
    eye.set(Math.sin(t * 9) * 0.3 * sway, Math.cos(t * 7) * 0.2 * sway, along).applyAxisAngle(ACROSS, CHUTE_SLOPE);
    target.set(0, 0, along + 9).applyAxisAngle(ACROSS, CHUTE_SLOPE);
    return Math.sin(t * Math.PI) * 0.9 * sway;
  };
}

export function buildChute(group: THREE.Group, style: TunnelStyle, steady: boolean): Place {
  const random = makeRng(style.stripe);
  const swirl = paintTexture(512, 512, (ctx) => {
    ctx.fillStyle = css(style.wall);
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = css(style.stripe);
    ctx.lineWidth = 44;
    for (const [offset, alpha] of [
      [0, 0.85],
      [256, 0.4],
    ]) {
      ctx.globalAlpha = alpha;
      for (const wrap of [-512, 0, 512]) {
        ctx.beginPath();
        ctx.moveTo(offset + wrap - 100, -100);
        ctx.lineTo(offset + wrap + 612, 612);
        ctx.stroke();
      }
    }
    ctx.fillStyle = css(style.light);
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = pickFloat(random, 0.25, 0.95);
      ctx.beginPath();
      ctx.ellipse(
        random() * 512,
        random() * 512,
        pickFloat(random, 1, 3.4),
        pickFloat(random, 3, 15),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  });
  swirl.wrapS = THREE.RepeatWrapping;
  swirl.wrapT = THREE.RepeatWrapping;
  swirl.repeat.set(2, 11);
  const tube = new THREE.CylinderGeometry(2.1, 2.1, CHUTE_LENGTH, 40, 1, true);
  tube.rotateX(Math.PI / 2);
  const chute = new THREE.Mesh(tube, unlit({ map: swirl, side: THREE.BackSide }, 1.25));
  chute.position.z = CHUTE_LENGTH / 2 - 2;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(2.1, 40), unlit({ color: style.light, fog: false }, 1.6));
  glow.rotation.y = Math.PI;
  glow.position.z = CHUTE_LENGTH - 3;
  const slope = new THREE.Group();
  slope.rotation.x = CHUTE_SLOPE;
  slope.add(chute, glow);
  group.add(slope);

  return rideChute(steady);
}

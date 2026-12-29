import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { patchMaterial } from '../material-patch';
import { roseBed, roseUrn } from '../panem-roses';
import type { Ctx } from '../street-atlas';
import type { Restyle } from '../world-set';
import { emblem } from './emblem';
import { banner, brazier, capitolArt, sentryBox } from './pieces';
import { flames, hovercraft } from './sky';

const PAVING = 0.073;
const ENTABLATURE = { y: 15.2, z: -38.92 };
const WHITE_ROSE = new THREE.Color(0xfbfaf6);
const FUR = new THREE.Color(0xe9edf2);
const INK = 0.06;
const hsl = { h: 0, s: 0, l: 0 };

function standard(ctx: Ctx) {
  const [w, h] = [640, 320];
  ctx.fillStyle = '#a3231f';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e7c15a';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  emblem(ctx, w / 2, h / 2, h * 0.34);
}

function crest(ctx: Ctx) {
  const size = 512;
  ctx.fillStyle = '#e7c15a';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7d1a1a';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
  ctx.fill();
  emblem(ctx, size / 2, size / 2, size * 0.34);
}

function peacekeepers(london: THREE.Group) {
  const tunic = london.getObjectByName('life-tunic');
  if (tunic instanceof THREE.Mesh)
    patchMaterial(tunic.material, 'capitol:peacekeeper', (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float scarlet = (1. - smoothstep(.12, .22, diffuseColor.g / max(diffuseColor.r, 1e-4))) * smoothstep(.02, .05, diffuseColor.r);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .88, .9) * (.2 + diffuseColor.r * 1.6), scarlet);`
      );
    });
  const hat = london.getObjectByName('life-bearskin');
  if (!(hat instanceof THREE.Mesh)) return;
  const { color } = hat.geometry.attributes;
  for (let i = 0; i < color.count; i++) {
    const tone = color.getX(i);
    if (tone > INK) continue;
    const light = 0.55 + tone * 7;
    color.setXYZ(i, FUR.r * light, FUR.g * light, FUR.b * light);
  }
  color.needsUpdate = true;
}

export const buckinghamPalace: Restyle = {
  paint: (colour, { name }) => {
    if (name !== 'grove-leaves') return;
    const { h, l } = colour.getHSL(hsl, THREE.SRGBColorSpace);
    if (h < 0.14 || h > 0.9) colour.copy(WHITE_ROSE).multiplyScalar(0.8 + l * 0.25);
  },
  add: ({ kit, atlas, group, london, keep, onTick }) => {
    const { banner: cloth } = capitolArt(atlas);
    peacekeepers(london);
    const [flag, seal] = [keep(paintTexture(640, 320, standard)), keep(paintTexture(512, 512, crest))];
    london.traverse((part) => {
      const map = { 'palace-flag': flag, 'palace-crest': seal }[part.name];
      if (map && part instanceof THREE.Mesh) part.material.map = map;
    });

    for (const x of [-5.05, 0, 5.05]) banner(kit, cloth, [x, ENTABLATURE.y, ENTABLATURE.z], [3.1, 7.2], 0.36);

    const fires: THREE.Vector3[] = [];
    for (const side of [-1, 1]) {
      roseBed(kit, [side * 12.4, PAVING, -10.1], [8, 1.3]);
      roseUrn(kit, [side * 7.5, PAVING, -10.1], 1, { stone: 'solid' });
      roseUrn(kit, [side * 17.3, PAVING, -10.1], 1, { stone: 'solid' });
      sentryBox(kit, [side * 3.5, PAVING, -10.5], -side * 0.106, false);
      fires.push(brazier(kit, [side * 5.7, PAVING, -7.7], 1.15));
    }

    onTick(flames(group, fires, 1.1));
    onTick(hovercraft(group, [{ centre: [0, 30, -30], radius: 36, speed: 7, from: 2.8 }]));
  },
};

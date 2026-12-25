import * as THREE from 'three';
import { LANDMARK_NAMES } from '../core/map-data';
import { buildAerialCity } from './aerial-city';
import { paintTexture } from './canvas-textures';
import type { CityLook } from './city-look';
import { buildRiver } from './night-river';
import { cityPosition } from './night-scale';
import { billboard } from './night-sky';
import { buildPlainCity } from './plain-city';

function labelTexture(name: string, { font, colour, shadow }: CityLook['label']): THREE.CanvasTexture {
  return paintTexture(512, 512, (ctx) => {
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = shadow;
    ctx.shadowBlur = 10;
    ctx.fillStyle = colour;
    for (let pass = 0; pass < 2; pass++) ctx.fillText(name.toUpperCase(), 256, 256, 500);
  });
}

export interface NightCity {
  group: THREE.Group;
  tick: (t: number) => void;
  /** Moves the haze this many times further away than `hazeRange` says. */
  seeFurther: (times: number) => void;
  dispose: () => void;
}

function hazeRanges(group: THREE.Group) {
  const ranges = new Set<THREE.Vector2>();
  group.traverse((part) => {
    if (!(part instanceof THREE.Mesh || part instanceof THREE.Points)) return;
    for (const material of [part.material].flat()) {
      if (!(material instanceof THREE.ShaderMaterial)) continue;
      const { hazeRange, tallRange } = material.uniforms;
      for (const range of [hazeRange, tallRange]) if (range) ranges.add(range.value);
    }
  });
  return [...ranges].map((range) => ({ range, near: range.clone() }));
}

export function buildNightCity(look: CityLook, fine: boolean): NightCity {
  const { paint, label: lettering } = look;
  const group = new THREE.Group();
  group.name = 'night-city';
  const textures: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(texture: T) => {
    textures.push(texture);
    return texture;
  };

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(700, 700),
    new THREE.MeshBasicMaterial({ color: fine ? paint.ground.fine : paint.ground.plain })
  );
  ground.rotation.x = -Math.PI / 2;
  const river = buildRiver(paint);
  const aerial = fine ? buildAerialCity(look, track) : null;
  group.add(ground, river, aerial?.group ?? buildPlainCity(look, track));
  const animate = look.raise?.({ group, plan: aerial?.plan ?? null, keep: track });

  for (const [id, name] of Object.entries(look.names ?? LANDMARK_NAMES)) {
    const label = billboard(track(labelTexture(name, lettering)), 6.2, 0xffffff, false);
    label.position.copy(cityPosition(Number(id), 3.6));
    group.add(label);
  }

  const eye = group.getObjectByName('eye');
  const ranges = hazeRanges(group);
  return {
    group,
    tick: (t) => {
      river.material.uniforms.time.value = t;
      aerial?.tick(t);
      if (eye) eye.rotation.z = t * 0.05;
      animate?.(t);
    },
    seeFurther: (times) => {
      for (const { range, near } of ranges) range.copy(near).multiplyScalar(times);
    },
    dispose: () => {
      group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        for (const m of Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [])
          m.dispose();
        if (obj instanceof THREE.InstancedMesh) obj.dispose();
      });
      for (const texture of textures) texture.dispose();
    },
  };
}

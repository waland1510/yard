import * as THREE from 'three';
import { LANDMARK_NAMES } from '../core/map-data';
import { buildAerialCity } from './aerial-city';
import { paintTexture } from './canvas-textures';
import { buildRiver } from './night-river';
import { cityPosition } from './night-scale';
import { billboard } from './night-sky';
import { buildPlainCity } from './plain-city';

function labelTexture(name: string): THREE.CanvasTexture {
  return paintTexture(512, 512, (ctx) => {
    ctx.font = '700 50px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(5,6,20,0.95)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffe3b0';
    for (let pass = 0; pass < 2; pass++) ctx.fillText(name.toUpperCase(), 256, 256, 500);
  });
}

export interface NightCity {
  group: THREE.Group;
  tick: (t: number) => void;
  dispose: () => void;
}

export function buildNightCity(fine: boolean): NightCity {
  const group = new THREE.Group();
  group.name = 'night-city';
  const textures: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(texture: T) => {
    textures.push(texture);
    return texture;
  };

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(700, 700),
    new THREE.MeshBasicMaterial({ color: fine ? 0x141620 : 0x0c0f26 })
  );
  ground.rotation.x = -Math.PI / 2;
  const river = buildRiver();
  const aerial = fine ? buildAerialCity(track) : null;
  group.add(ground, river, aerial?.group ?? buildPlainCity(track));

  for (const [id, name] of Object.entries(LANDMARK_NAMES)) {
    const label = billboard(track(labelTexture(name)), 6.2, 0xffffff, false);
    label.position.copy(cityPosition(Number(id), 3.6));
    group.add(label);
  }

  const eye = group.getObjectByName('eye');
  return {
    group,
    tick: (t) => {
      river.material.uniforms.time.value = t;
      aerial?.tick(t);
      if (eye) eye.rotation.z = t * 0.05;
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

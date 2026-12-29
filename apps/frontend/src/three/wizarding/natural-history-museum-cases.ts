import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { DISC } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { modelled } from '../modelled';
import { bevelled } from '../street-furniture';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';
import { cupboardShape } from './natural-history-museum-cupboard';
import { eggShape, nest, shards } from './natural-history-museum-egg';

const OAK = 0x9a6238;
const DEEP_OAK = 0x6b4226;
const BRASS = 0xc99542;

const CUPBOARD = { x: -5.5, z: -7.7, yaw: 0.6 };
const EGG = { x: 5.5, z: -7.7, yaw: -0.6 };

function labelled(kit: StreetKit, label: UvRect, [x, y, z]: Point, [w, h]: readonly [number, number]) {
  kit.slab('trim', BRASS, [x, y + h / 2, z - 0.02], [w + 0.07, h + 0.07, 0.03]);
  kit.pane(label, x, y, z, w, h);
}

function vitrine({ kit, glaze }: Stage, label: UvRect) {
  kit.shape(bevelled(1.44, 0.16, 1.2, 0.03), 'solid', DEEP_OAK, [0, 0.15, 0], WHOLE);
  kit.shape(bevelled(1.3, 0.74, 1.06, 0.012), 'solid', OAK, [0, 0.59, 0], WHOLE);
  kit.shape(bevelled(1.42, 0.08, 1.18, 0.022), 'solid', DEEP_OAK, [0, 0.99, 0], WHOLE);
  for (const side of [1, 2, 3]) {
    const [out, wide] = side === 2 ? [0.53, 1.04] : [0.65, 0.8];
    kit.at(0, 0, 0, (side * Math.PI) / 2, () => {
      kit.shape(bevelled(wide, 0.5, 0.03, 0.01), 'solid', DEEP_OAK, [0, 0.59, out], WHOLE);
      kit.shape(bevelled(wide - 0.14, 0.38, 0.03, 0.013), 'solid', OAK, [0, 0.59, out + 0.012], WHOLE);
    });
  }
  labelled(kit, label, [0, 0.34, 0.56], [1.14, 0.5]);
  for (const x of [-0.62, 0.62])
    for (const z of [-0.5, 0.5]) {
      kit.post('solid', BRASS, [x, 1.03, z], 0.022, 1.25);
      for (const y of [1.03, 2.23])
        kit.shape(bevelled(0.08, 0.05, 0.08, 0.014), 'solid', BRASS, [x, y + 0.025, z], WHOLE);
    }
  kit.shape(bevelled(1.42, 0.1, 1.18, 0.024), 'solid', DEEP_OAK, [0, 2.33, 0], WHOLE);
  kit.shape(bevelled(1.1, 0.07, 0.86, 0.024), 'solid', BRASS, [0, 2.41, 0], WHOLE);
  for (let side = 0; side < 4; side++) {
    const [out, wide] = side % 2 ? [0.62, 1] : [0.5, 1.24];
    kit.at(0, 0, 0, (side * Math.PI) / 2, () => glaze([0, 1.03, out], [wide, 1.25]));
  }
  nest(kit);
  shards(kit);
}

const KNOCKS = [0, 0.22, 0.44, 1.5, 1.68] as const;
const knock = (at: number) => {
  let hit = 0;
  for (const beat of KNOCKS) {
    const since = at - beat;
    if (since > 0 && since < 0.3) hit = Math.max(hit, Math.exp(-since * 14) * Math.sin(since * 60));
  }
  return hit;
};

export function restlessExhibits(stage: Stage, labels: { knock: UvRect; egg: UvRect }) {
  const { kit, group, fine, onTick } = stage;
  const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x1e120a });
  const stand = (name: string, shape: THREE.BufferGeometry, { x, z, yaw }: typeof EGG, y: number) => {
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.y = yaw;
    const mesh = new THREE.Mesh(shape, wood);
    mesh.name = name;
    holder.add(mesh);
    group.add(holder);
    return mesh;
  };
  const cupboard = stand('knocking-cupboard', cupboardShape(fine), CUPBOARD, 0.07);
  const egg = stand('hatching-egg', eggShape(), EGG, 1.05);
  const eyes = new THREE.Mesh(
    modelled((own) => {
      for (const side of [-1, 1]) {
        own.shape(DISC, 'solid', lit(0xffd23c, 2.2), [side * 0.115, 0, 0], [0.095, 0.115, 1], [0, 0, side * 0.3]);
        own.shape(DISC, 'solid', 0x100804, [side * 0.1, 0, 0.004], [0.026, 0.09, 1]);
      }
    }),
    new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })
  );
  eyes.name = 'cupboard-eyes';
  cupboard.add(eyes);

  kit.at(EGG.x, 0, EGG.z, EGG.yaw, () => vitrine(stage, labels.egg));
  kit.at(CUPBOARD.x, 0, CUPBOARD.z, CUPBOARD.yaw, () => {
    for (const x of [0.98, 1.72]) {
      kit.post('solid', BRASS, [x, 0.07, 0.42], 0.022, 0.95);
      kit.post('solid', BRASS, [x, 0.07, 0.42], 0.075, 0.03);
    }
    labelled(kit, labels.knock, [1.35, 0.98, 0.46], [1.14, 0.5]);
  });

  onTick((t) => {
    const at = (t + 0.4) % 6.2;
    const hit = knock(at);
    cupboard.rotation.z = hit * 0.05;
    cupboard.position.set(hit * 0.05, Math.abs(hit) * 0.05, 0);
    const [side, blink] = [Math.sin(t * 0.7) > 0 ? 0.31 : -0.31, Math.sin(t * 2.3) > 0.94];
    eyes.position.set(side + Math.sin(t * 1.9) * 0.05, 1.63 + Math.sin(t * 1.3) * 0.08, 0.376);
    eyes.scale.set(1, blink ? 0.08 : 1, 1);
    const wobble = Math.max(0, Math.sin(t * 0.9)) ** 3;
    egg.rotation.set(Math.sin(t * 9) * 0.05 * wobble, t * 0.05, Math.sin(t * 7.3) * 0.2 * wobble);
    egg.position.y = 0.05 + Math.abs(Math.sin(t * 7.3)) * 0.07 * wobble;
  });
}

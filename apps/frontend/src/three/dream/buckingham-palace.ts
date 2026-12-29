import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintTexture } from '../canvas-textures';
import { modelled } from '../modelled';
import { Animal } from '../street-animals';
import type { Ctx } from '../street-atlas';
import { BULB, lit, type Point } from '../street-kit';
import { Puppets } from '../street-puppets';
import { newMoment } from '../street-walks';
import type { Restyle, Stage } from '../world-set';
import { carriage, pumpkinGlass, TEAM } from './buckingham-palace-carriage';
import { crown, gem, POINTS } from './buckingham-palace-crown';
import { pinkGuards } from './buckingham-palace-guards';
import { pony, ponyAhead } from './buckingham-palace-horse';
import { bow } from './ribbon-bow';

const CROWN: Point = [0, 17.9, -43.4];
const GIANT = 1.36;
const COACH: Point = [-5.35, 0.07, -10.45];
const TROT = { x: 5.7, z: -9.75, wide: 2.5, deep: 0.85, pace: 1.25, size: 1.55 };
const hsl = { h: 0, s: 0, l: 0 };
const SOIL = 0.6107;
const CHOCOLATE = new THREE.Color(0x6a4238);

function jewels({ group, fine }: Stage) {
  const shape = modelled((kit) => {
    kit.at(...COACH, 0, () => carriage(kit, fine));
  });
  const top = modelled((kit) => crown(kit, fine));
  top.scale(GIANT, GIANT, GIANT).translate(...CROWN);
  const gold = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: fine ? 0.42 : 0.1,
    roughness: 0.3,
    envMapIntensity: 1.3,
    side: THREE.DoubleSide,
  });
  gold.userData.surface = 'none';
  const parts = [shape, top];
  const mesh = new THREE.Mesh(mergeGeometries(parts), gold);
  for (const part of parts) part.dispose();
  mesh.name = 'royal-jewels';
  mesh.castShadow = fine;
  const glass = new THREE.Mesh(
    pumpkinGlass(fine),
    new THREE.MeshStandardMaterial({
      color: 0xffc4e2,
      transparent: true,
      opacity: 0.42,
      roughness: 0.06,
      metalness: 0.1,
      envMapIntensity: 2.2,
      depthWrite: false,
    })
  );
  glass.material.userData.surface = 'none';
  glass.name = 'pumpkin-glass';
  glass.position.set(...COACH);
  group.add(mesh, glass);

  const coat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  coat.userData.surface = 'none';
  const ponies = new THREE.InstancedMesh(pony(fine), coat, TEAM.length);
  ponies.name = 'royal-ponies';
  ponies.castShadow = fine;
  const place = new THREE.Object3D();
  for (const [i, { x, z }] of TEAM.entries()) {
    place.position.set(COACH[0] + x, COACH[1], COACH[2] + z);
    place.rotation.y = -Math.PI / 2;
    place.updateMatrix();
    ponies.setMatrixAt(i, place.matrix);
  }
  group.add(ponies);
}

function sparkles({ group, onTick }: Stage) {
  const spots: (readonly [x: number, y: number, z: number, size: number])[] = [
    [COACH[0], 3.5, COACH[2] + 0.4, 0.34],
    [COACH[0] + 0.75, 2.6, COACH[2] + 1.2, 0.26],
    [COACH[0] - 0.8, 1.5, COACH[2] + 1.25, 0.22],
    [CROWN[0] + 0.9 * GIANT, CROWN[1] + 8.4 * GIANT, CROWN[2] + 0.8 * GIANT, 2.2],
  ];
  for (let i = -2; i <= 2; i++) {
    const turn = (i / POINTS) * Math.PI * 2;
    const at = (r: number) => [CROWN[0] + Math.sin(turn) * r, CROWN[2] + Math.cos(turn) * r] as const;
    const [x, z] = at(5.4 * GIANT);
    spots.push([x + 0.5, CROWN[1] + 3.9 * GIANT, z, 1.5], [x - 0.35, CROWN[1] + 1.2 * GIANT, z + 0.3, 1.2]);
  }
  const star = modelled((kit) => {
    kit.shape(BULB, 'solid', lit(0xffffff, 1.7), [0, 0, 0], [0.09, 1, 0.09]);
    kit.shape(BULB, 'solid', lit(0xfff2c8, 1.7), [0, 0, 0], [0.75, 0.09, 0.09]);
  });
  const glints = new THREE.InstancedMesh(star, new THREE.MeshBasicMaterial({ vertexColors: true }), spots.length);
  glints.name = 'royal-glints';
  glints.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  glints.frustumCulled = false;
  group.add(glints);
  const place = new THREE.Object3D();
  onTick((t) => {
    spots.forEach(([x, y, z, size], i) => {
      const beat = Math.max(0, Math.sin(t * 1.7 + i * 2.3)) ** 6;
      place.position.set(x, y, z);
      place.rotation.z = t * 0.5 + i;
      place.scale.setScalar(size * beat + 1e-4);
      place.updateMatrix();
      glints.setMatrixAt(i, place.matrix);
    });
    glints.instanceMatrix.needsUpdate = true;
  });
}

function corgis({ group, fine, onTick }: Stage) {
  const puppets = new Puppets();
  const pack = Array.from(
    { length: fine ? 4 : 3 },
    (_, i) => new Animal(puppets, 'corgi', i * 1.7, { collar: 0xff3f97, crowned: i === 0 })
  );
  puppets.raise(group, fine ? 'near' : 'far', { shadowless: !fine });
  const moments = pack.map(() => ({ ...newMoment(), size: TROT.size, pace: TROT.pace }));
  const { x, z, wide, deep, pace } = TROT;
  onTick((t) => {
    pack.forEach((dog, i) => {
      const gone = t * pace - i * 1.05;
      const angle = gone / ((wide + deep) * 0.62);
      const m = moments[i];
      m.x = x + Math.sin(angle) * wide;
      m.z = z + Math.cos(angle) * deep;
      m.yaw = Math.atan2(Math.cos(angle) * wide, -Math.sin(angle) * deep);
      m.gone = gone / TROT.size + 40;
      dog.pose(m, t, 0.075);
    });
    puppets.commit();
  });
}

function paintCrest(ctx: Ctx) {
  ctx.fillStyle = '#ffd873';
  for (let i = 0; i < 28; i++) {
    const turn = (i / 28) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(256 + Math.sin(turn) * 205, 290 + Math.cos(turn) * 205, i % 2 ? 15 : 21, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [colour, size] of [
    ['#ffd873', 1.12],
    ['#ff4f9e', 1],
    ['#ff8cc2', 0.78],
  ] as const) {
    ctx.save();
    ctx.translate(256, 300);
    ctx.scale(size, size);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, 165);
    ctx.bezierCurveTo(-70, 90, -175, 40, -165, -55);
    ctx.bezierCurveTo(-155, -140, -35, -140, 0, -65);
    ctx.bezierCurveTo(35, -140, 155, -140, 165, -55);
    ctx.bezierCurveTo(175, 40, 70, 90, 0, 165);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#fff8ee';
  ctx.beginPath();
  for (const [x, y] of [
    [186, 345],
    [176, 250],
    [222, 292],
    [256, 232],
    [290, 292],
    [336, 250],
    [326, 345],
  ])
    ctx.lineTo(x, y);
  ctx.fill();
}

export const buckinghamPalace: Restyle = {
  without: ['palace-flag'],
  paint: (colour) => {
    const { h, l } = colour.getHSL(hsl, THREE.SRGBColorSpace);
    if (Math.abs(h - 0.945) < 0.001 && Math.abs(l - SOIL) < 0.001) colour.copy(CHOCOLATE);
  },
  *add(stage) {
    yield* ponyAhead(stage.fine);
    const { kit, london, keep, fine } = stage;
    pinkGuards(london, fine);
    yield;
    jewels(stage);
    yield;
    sparkles(stage);
    corgis(stage);

    const crest = keep(paintTexture(512, 512, paintCrest));
    london.traverse((part) => {
      if (part.name === 'palace-crest' && part instanceof THREE.Mesh) part.material.map = crest;
    });

    kit.floor('solid', 0xff6fb0, -1.15, -37.6, 1.15, -8.5, 0.09);
    for (const side of [-1, 1]) {
      kit.floor('solid', 0xffd98a, side * 1.05 - 0.05, -37.6, side * 1.05 + 0.05, -8.5, 0.096);
      bow(kit, [side * 5.402, 3.95, -13.75], 1.5, 0xff4f9e);
      kit.shape(gem(fine), 'trim', 0xff4f9e, [side * 7.399, 3.0, -13.1], [0.95, 0.95, 1]);
    }
  },
};

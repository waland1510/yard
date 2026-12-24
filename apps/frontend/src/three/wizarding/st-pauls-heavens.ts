import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { STAR } from '../confections';
import { FINE_RING } from '../front-shapes';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import { makeRng } from '../rng';
import { BULB, lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';
import { FIGURES, type Spot } from './st-pauls-constellations';

export const DOME = { y: 22.95, z: -43, radius: 7.35, rise: 7.95 } as const;
const HEART = 27;
const BRASS = 0xd9a24e;
const DEEP_BRASS = 0x8a5a24;

/** Its light and shade are painted on, because the planets shine and take no light. */
function shadedOrb() {
  const orb = new THREE.SphereGeometry(1, 20, 12);
  const { normal } = orb.attributes;
  const tones = Array.from({ length: normal.count }, (_, i) => {
    const lit = normal.getX(i) * -0.45 + normal.getY(i) * 0.6 + normal.getZ(i) * 0.6;
    const tone = 0.3 + 0.85 * Math.max(0, lit);
    return [tone, tone, tone];
  });
  orb.setAttribute('color', new THREE.Float32BufferAttribute(tones.flat(), 3));
  return orb;
}
const ORB = shadedOrb();

function starMap(ctx: CanvasRenderingContext2D) {
  const [w, h] = [1536, 512];
  const night = ctx.createLinearGradient(0, 0, 0, h);
  night.addColorStop(0, '#2a3b8c');
  night.addColorStop(0.5, '#152366');
  night.addColorStop(1, '#0b1444');
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(226, 178, 96, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(0, (h * i) / 4);
    ctx.lineTo(w, (h * i) / 4);
    ctx.stroke();
  }
  const rng = makeRng(1675);
  for (let i = 0; i < 420; i++) {
    const r = 0.8 + rng() ** 4 * 3.4;
    ctx.fillStyle = rng() > 0.4 ? '#ffe9b4' : '#cfdcff';
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#f0c46e';
  ctx.fillStyle = '#fff2c4';
  ctx.lineWidth = 6;
  for (let i = 0; i < 6; i++) {
    const { stars, lines } = FIGURES[i % FIGURES.length];
    const at = ([x, y]: Spot): Spot => [(i + 0.5) * (w / 6) + x * 30, h * 0.8 - y * 56];
    ctx.beginPath();
    for (const [a, b] of lines) {
      ctx.moveTo(...at(stars[a]));
      ctx.lineTo(...at(stars[b]));
    }
    ctx.stroke();
    for (const star of stars) {
      ctx.beginPath();
      ctx.arc(...at(star), 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function skyDome({ group, keep, onTick }: Stage) {
  const map = keep(paintTexture(1536, 512, starMap));
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(DOME.radius, 64, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 1.25,
      roughness: 0.5,
    })
  );
  dome.name = 'star-dome';
  dome.position.set(0, DOME.y, DOME.z);
  dome.scale.y = DOME.rise / DOME.radius;
  dome.material.userData.surface = 'none';
  group.add(dome);
  onTick((t) => {
    dome.rotation.y = t * 0.02;
  });
}

function hoop(kit: StreetKit, radius: number, wide: number, y = 0) {
  const profile = [
    [radius, -wide / 2],
    [radius + 0.16, -wide / 2],
    [radius + 0.16, wide / 2],
    [radius, wide / 2],
    [radius, -wide / 2],
  ] as const;
  const band = lathed(profile, 96);
  kit.shape(band, 'solid', BRASS, [0, y, 0], [1, 1, 1]);
  band.dispose();
}

function notches(kit: StreetKit, radius: number, wide: number, count: number) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const long = i % 6 ? 0.3 : 0.72;
    kit.slab(
      'solid',
      DEEP_BRASS,
      [Math.sin(a) * (radius + 0.17), -wide / 2 + (long * wide) / 2, Math.cos(a) * (radius + 0.17)],
      [0.08, long * wide, 0.05],
      [0, a, 0]
    );
  }
}

const meridian = () =>
  modelled((kit) => {
    kit.within(new THREE.Matrix4().makeRotationX(Math.PI / 2), () => {
      hoop(kit, 12, 0.8);
      notches(kit, 12, 0.8, 120);
    });
    hoop(kit, 12 * Math.cos(0.72), 0.4, 12 * Math.sin(0.72));
    for (const y of [-12.3, 12.3]) kit.shape(BULB, 'solid', BRASS, [0, y, 0], [0.4, 0.8, 0.4]);
  });

const zodiac = () =>
  modelled((kit) => {
    hoop(kit, 11.2, 1.15);
    notches(kit, 11.2, 1.15, 144);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const at: Point = [Math.sin(a) * 11.45, 0, Math.cos(a) * 11.45];
      kit.shape(STAR, 'solid', 0xffe6a0, at, [1.15, 1.15, 0.7], [0, a, 0]);
    }
  });

const PLANETS = [
  [0, 0.95, 0xffc45a, 0xe2843a],
  [1.4, 0.5, 0x9ad0ff, 0x4a78d8],
  [2.7, 0.72, 0xf2a08a, 0xb0443c],
  [4.3, 0.8, 0xd6f0c8, 0x5fae96],
] as const;

const wanderers = () =>
  modelled((kit) => {
    for (const [a, r, pale, deep] of PLANETS) {
      const at: Point = [Math.sin(a) * 14.4, Math.sin(a * 2) * 1.4, Math.cos(a) * 14.4];
      kit.shape(ORB, 'solid', lit(deep, 1.15), at, [r, r, r]);
      kit.shape(ORB, 'solid', lit(pale, 1.3), at, [r * 1.015, r * 0.34, r * 1.015]);
      if (r > 0.9) kit.shape(FINE_RING, 'solid', lit(0xffe2a4, 1.2), at, [1.7, 1.7, 0.4], [1.25, 0.3, 0]);
    }
  });

const SKY = { y: 26, z: -52, inner: 17.5 } as const;

const figures = () =>
  modelled((kit) => {
    const count = 7;
    for (let i = 0; i < count; i++) {
      const { stars, lines } = FIGURES[i % FIGURES.length];
      kit.within(new THREE.Matrix4().makeRotationZ((i / count) * Math.PI * 2 + 0.3), () => {
        const at = ([x, y]: Spot): Point => [x * 1.25, SKY.inner + y * 1.25, 0];
        for (const [a, b] of lines) kit.rod('solid', lit(0x86a4ff, 0.8), at(stars[a]), at(stars[b]), 0.045);
        stars.forEach((star, k) => {
          const size = 0.62 + (k % 3) * 0.2;
          kit.shape(STAR, 'solid', lit(0xffeec0, 1.7), at(star), [size, size, 0.4], [0, 0, k]);
        });
      });
    }
  });

export function heavens(stage: Stage) {
  const { group, onTick } = stage;
  skyDome(stage);
  const metal = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.35,
    roughness: 0.36,
    emissive: 0x5c380e,
    side: THREE.DoubleSide,
  });
  const light = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const hang = (name: string, shape: THREE.BufferGeometry, finish: THREE.Material) => {
    const mesh = new THREE.Mesh(shape, finish);
    mesh.name = name;
    mesh.position.set(0, HEART, DOME.z);
    group.add(mesh);
    return mesh;
  };
  const [upright, belt] = [hang('armillary-meridian', meridian(), metal), hang('armillary-zodiac', zodiac(), metal)];
  const [planets, signs] = [hang('wanderers', wanderers(), light), hang('constellations', figures(), light)];
  signs.position.set(0, SKY.y, SKY.z);
  onTick((t) => {
    upright.rotation.set(0.2, 0.62 + t * 0.05, 0.16);
    belt.rotation.set(0.5, t * -0.07, 0.62, 'ZXY');
    planets.rotation.set(-0.22, 0.4 + t * 0.09, -0.16, 'ZXY');
    signs.rotation.set(0.24, 0, t * -0.02);
  });
}

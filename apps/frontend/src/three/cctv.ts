import * as THREE from 'three';
import type { Direction, LandmarkScene } from '../core/map-data';
import { timeOfYear } from '../core/seasons';
import type { ThemeName } from '../core/theme-registry';
import { type Look, standardLook } from '../core/wardrobe';
import { getActiveDirections } from '../game/connections';
import { buildFugitive } from './fugitive';
import { buildIntersection } from './intersection';
import { lightLamps } from './lamp-light';
import { paintWaiting } from './paint-later';
import type { QualityTier } from './post-processing';
import { createVehicle } from './vehicle-factory';
import { dropBorrowedReflections, lightVehicles } from './vehicle-kit';
import { landmarkStaging } from './worlds';

export interface CctvOptions {
  /** 2D canvas the graded, noisy picture is painted on. */
  screen: HTMLCanvasElement;
  node: number;
  landmark: LandmarkScene | null;
  themeId: ThemeName;
  /** What he arrived in, when the ticket was public and it stays at the kerb. */
  vehicle: 'taxi' | 'bus' | null;
  /** What Mr. X and his transport look like to whoever is watching. */
  look?: Look;
  /** How finely Mr. X is modelled. The street behind him is plain on any device. */
  quality: QualityTier;
  /** Reduced motion: no static, no camera drift, no snap zoom. */
  steady: boolean;
  onReady: () => void;
  /** Where the suspect is on screen (0..1). */
  onSuspect: (at: { x: number; y: number }) => void;
}

export interface Cctv {
  freeze: () => void;
  dispose: () => void;
}

const FRAME_MS = 80;
const TUNE_IN_MS = 420;
const PUNCH_MS = 260;
const PUNCH_ZOOM = 2.1;
const NOISE_SIZE = 256;
const SCREEN_WIDTH = 960;
const NIGHT = 0x10141d;
const FACING: Record<Direction, number> = { north: 0, east: -Math.PI / 2, south: Math.PI, west: Math.PI / 2 };

function noiseTiles(count: number): HTMLCanvasElement[] {
  return Array.from({ length: count }, () => {
    const tile = document.createElement('canvas');
    tile.width = NOISE_SIZE;
    tile.height = NOISE_SIZE;
    const context = tile.getContext('2d');
    if (!context) return tile;
    const image = context.createImageData(NOISE_SIZE, NOISE_SIZE);
    for (let i = 0; i < image.data.length; i += 4) {
      const grey = Math.random() * 255;
      image.data.set([grey, grey, grey, 255], i);
    }
    context.putImageData(image, 0, 0);
    return tile;
  });
}

function buildShot({ node, landmark, themeId, vehicle: kind, look = standardLook(themeId), quality }: CctvOptions) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT);
  scene.fog = new THREE.Fog(NIGHT, 26, 95);
  lightLamps(scene, 'low');
  const directions = getActiveDirections(node);
  const set = buildIntersection(scene, node, directions, undefined, undefined, undefined, landmark, {
    theme: themeId,
    quality: 'low',
    time: timeOfYear(themeId),
  });
  scene.add(new THREE.HemisphereLight(0xaebbd6, 0x4a4238, 1.1));
  const lamp = new THREE.DirectionalLight(0xfff0d8, 1.7);
  lamp.position.set(-14, 26, 12);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(1024);
  Object.assign(lamp.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, far: 80 });
  scene.add(lamp);

  const staging = landmark ? landmarkStaging(landmark, themeId) : null;
  const yaw = staging?.view.yaw ?? FACING[[...directions][0] ?? 'north'];
  const quay = !!staging?.riverfront;
  // Across the water the landmark is a skyline, so look up at it from low down.
  const height = quay ? 2.9 : Math.max(4.4, (staging?.view.height ?? 0) + 1.6);
  const ahead = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const at = (forward: number, side: number, y = 0.09) =>
    ahead.clone().multiplyScalar(forward).addScaledVector(right, side).setY(y);

  // A street lamp of his own: a black coat on wet tarmac vanishes under general light.
  const spot = new THREE.SpotLight(0xfff2dc, quay ? 300 : 130, 22, 0.42, 0.7, 1.6);
  spot.position.copy(at(2.2, 1.4, 7.5));
  spot.target.position.copy(at(7.6, -0.8, 1));
  scene.add(spot, spot.target);

  const fugitive = buildFugitive(look.outfit, quality === 'high' ? 'near' : 'far');
  const from = at(9, -2.9);
  const to = at(6.9, 0.2);
  fugitive.group.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
  set.group.add(fugitive.group);

  const vehicle = kind && createVehicle(kind, node, themeId, look.vehicles[kind], 'low');
  if (vehicle) {
    dropBorrowedReflections(vehicle);
    lightVehicles(vehicle.group, 1);
    // At a quay the road ahead is water, so park along the bank instead.
    vehicle.group.position.copy(quay ? at(10.5, 5.2, 0) : at(kind === 'bus' ? 14 : 11.5, 3.4, 0));
    vehicle.group.rotation.y = quay ? yaw + Math.PI / 2 : Math.atan2(ahead.x, ahead.z);
    const glow = new THREE.PointLight(0xfff2dc, 26, 9, 1.4);
    glow.position.copy(at(kind === 'bus' ? 8.6 : 7.4, 3.2, 3.4));
    set.group.add(vehicle.group, glow);
  }
  return {
    scene,
    set,
    fugitive,
    from,
    to,
    eye: at(-1.4, 2.4, height),
    target: at(9.5, -0.4, quay ? 4.3 : height * 0.42),
    fov: quay ? 64 : 48,
  };
}

export function createCctv(options: CctvOptions): Cctv {
  const { screen, steady, onReady, onSuspect } = options;
  const paint = screen.getContext('2d');
  const aspect = window.innerWidth / window.innerHeight;
  screen.width = aspect >= 1 ? SCREEN_WIDTH : Math.round(SCREEN_WIDTH * aspect);
  screen.height = Math.round(screen.width / aspect);

  const lens = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: lens, antialias: true });
  renderer.setSize(screen.width * 1.5, screen.height * 1.5, false);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.5;

  const { scene, set, fugitive, from, to, eye, target, fov } = buildShot(options);
  const camera = new THREE.PerspectiveCamera(aspect >= 1 ? fov : fov + 10, aspect, 0.1, 200);
  const tiles = noiseTiles(4);
  const focus = { x: 0.5, y: 0.5 };
  // Where he stands in the still: clear of the headline, which sits left on wide screens and low on tall ones.
  const still = aspect >= 1 ? { x: 0.66, y: 0.46 } : { x: 0.5, y: 0.3 };
  const projected = new THREE.Vector3();
  let tunedAt: number | null = null;
  let frozenAt: number | null = null;
  let filmed = 0;
  let compiling = true;
  let lastFrame = 0;
  const leaving = new AbortController();

  function film(seconds: number) {
    const progress = Math.min(1, seconds / 3.4);
    fugitive.group.position.y = 0;
    fugitive.walk(seconds);
    const bob = fugitive.group.position.y;
    fugitive.group.position.lerpVectors(from, to, progress);
    fugitive.group.position.y += bob;
    camera.position.copy(eye);
    camera.lookAt(target);
    if (!steady) camera.rotateY((0.5 - progress) * 0.07);
    set.tick?.(seconds);
    aimAndShoot();
  }

  function aimAndShoot() {
    renderer.render(scene, camera);
    projected.copy(fugitive.chest).add(fugitive.group.position).project(camera);
    focus.x = projected.x / 2 + 0.5;
    focus.y = 0.5 - projected.y / 2;
  }

  function hissOver(strength: number) {
    if (!paint || strength <= 0) return;
    const tile = tiles[Math.floor(Math.random() * tiles.length)];
    const scale = 1.6;
    const step = NOISE_SIZE * scale;
    const [dx, dy] = [Math.random() * step, Math.random() * step];
    paint.globalAlpha = strength;
    for (let x = -dx; x < screen.width; x += step) {
      for (let y = -dy; y < screen.height; y += step) paint.drawImage(tile, x, y, step, step);
    }
    paint.globalAlpha = 1;
  }

  function tear(amount: number) {
    if (!paint) return;
    const band = screen.height * (0.03 + Math.random() * 0.09);
    const y = Math.random() * (screen.height - band);
    const shift = (Math.random() - 0.5) * screen.width * amount;
    paint.drawImage(screen, 0, y, screen.width, band, shift, y, screen.width, band);
  }

  function develop(now: number) {
    if (!paint) return;
    const { width, height } = screen;
    if (tunedAt === null) {
      paint.fillStyle = '#0b0d10';
      paint.fillRect(0, 0, width, height);
      hissOver(steady ? 0 : 0.42);
      return;
    }
    const tuned = steady ? 1 : Math.min(1, (now - tunedAt) / TUNE_IN_MS);
    const punch = frozenAt === null || steady ? 0 : 1 - (1 - Math.min(1, (now - frozenAt) / PUNCH_MS)) ** 3;
    const zoom = 1 + (PUNCH_ZOOM - 1) * punch;
    const [w, h] = [lens.width / zoom, lens.height / zoom];
    const pan = (centre: number, size: number, full: number, anchor: number) =>
      THREE.MathUtils.clamp(centre * full - size * anchor, 0, full - size) * punch;
    paint.drawImage(
      lens,
      pan(focus.x, w, lens.width, still.x),
      pan(focus.y, h, lens.height, still.y),
      w,
      h,
      0,
      0,
      width,
      height
    );
    if (steady) return;
    hissOver(0.1 + (1 - tuned) * 0.35);
    if (tuned < 1) for (let i = 0; i < 4; i++) tear(0.3 * (1 - tuned));
    else if (frozenAt === null && Math.random() < 0.12) tear(0.05);
  }

  let raf = requestAnimationFrame(function tick(now) {
    raf = requestAnimationFrame(tick);
    if (now - lastFrame < FRAME_MS) return;
    const step = Math.min(FRAME_MS * 2, now - lastFrame) / 1000;
    lastFrame = now;
    if (tunedAt !== null && frozenAt === null) {
      filmed += step;
      film(filmed);
      onSuspect(focus);
    }
    develop(now);
  });

  camera.position.copy(eye);
  camera.lookAt(target);
  void tuneIn();

  async function tuneIn() {
    try {
      const linked = renderer.compileAsync(scene, camera);
      await paintWaiting(leaving.signal);
      await linked;
      if (leaving.signal.aborted) return;
      film(0);
      tunedAt = performance.now();
      onReady();
    } catch (error) {
      console.error('CCTV: no picture', error);
    } finally {
      compiling = false;
      if (leaving.signal.aborted) release();
    }
  }

  function release() {
    fugitive.dispose();
    set.dispose();
    scene.traverse((obj) => {
      const { geometry, material } = obj as THREE.Mesh;
      geometry?.dispose();
      for (const m of Array.isArray(material) ? material : material ? [material] : []) m.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return {
    freeze: () => {
      if (tunedAt === null) return;
      frozenAt = performance.now();
      const { position, rotation } = fugitive.group;
      rotation.y = Math.atan2(eye.x - position.x, eye.z - position.z);
      if (options.look && options.look.outfit !== standardLook(options.themeId).outfit) fugitive.tipHat(1);
      aimAndShoot();
    },
    dispose: () => {
      leaving.abort();
      cancelAnimationFrame(raf);
      // Three keeps polling the shader programs until they compile, so they must outlive that.
      if (!compiling) release();
    },
  };
}

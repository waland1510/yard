import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { WESTMINSTER } from '../core/map-data';
import type { WardrobeItem } from '../core/wardrobe';
import { buildFugitive } from './fugitive';
import { mergeStatic } from './merge-static';
import type { QualityTier } from './post-processing';
import { createVehicle } from './vehicle-factory';
import { dropBorrowedReflections, lightVehicles } from './vehicle-kit';

export interface WardrobeStageOptions {
  canvas: HTMLCanvasElement;
  /** Of the piece on the turntable. The small pictures are always of plain ones. */
  quality: QualityTier;
  /** Reduced motion: nothing turns by itself. */
  still: boolean;
}

export interface WardrobeStage {
  /** Puts something on the turntable, or only its outline while it is still to be earned. */
  show: (item: WardrobeItem, earned: boolean) => void;
  /** Paints a small picture of an item. They are taken one per frame, in the order asked for. */
  portray: (item: WardrobeItem, earned: boolean, into: HTMLCanvasElement) => void;
  dispose: () => void;
}

interface Model {
  group: THREE.Group;
  greet?: (amount: number) => void;
  walk?: (t: number) => void;
  dispose: () => void;
}

const PLINTH = 0.16;
const TOY = { width: 2.05, height: 1.95 };
const FRONT = { outfit: 0.2, vehicle: 0.72 };
const SPIN = 0.42;
const TWIRL_SECONDS = 1.15;
const GREETING_SECONDS = 3.6;
/** What the caption covers at the bottom of the picture, in pixels. */
const CAPTION = 112;
const FRAME = { top: 2.68, bottom: -0.12, width: 2.2 };
const FIELD_OF_VIEW = 26;
const PORTRAIT = { width: 176, height: 208 };
const FOLDS = 34;

function buildCurtain(): THREE.Mesh {
  const geometry = new THREE.CylinderGeometry(3.1, 3.25, 5.2, 240, 10, true, Math.PI * 0.62, Math.PI * 0.76);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const angle = Math.atan2(z, x);
    const fold = 1 + Math.sin(angle * FOLDS + Math.sin(y * 0.7) * 0.35) * 0.03 + Math.sin(angle * 13) * 0.016;
    position.setX(i, x * fold);
    position.setZ(i, z * fold);
  }
  geometry.computeVertexNormals();
  const velvet = new THREE.MeshStandardMaterial({ color: 0x7a1420, roughness: 0.82, side: THREE.DoubleSide });
  const curtain = new THREE.Mesh(geometry, velvet);
  curtain.position.y = 2.4;
  curtain.receiveShadow = true;
  return curtain;
}

function buildRoom(scene: THREE.Scene) {
  scene.background = new THREE.Color(0x14080b);
  const wood = new THREE.MeshStandardMaterial({ color: 0x3b1a10, roughness: 0.4 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd2a24c, roughness: 0.3, metalness: 0.85 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 48).rotateX(-Math.PI / 2), wood);
  floor.receiveShadow = true;
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.98, PLINTH, 64), wood);
  table.position.y = PLINTH / 2;
  table.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.022, 10, 80), brass);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = PLINTH - 0.012;
  scene.add(floor, table, rim, buildCurtain());

  scene.add(new THREE.HemisphereLight(0xffe6cf, 0x3a1a1c, 0.7));
  const key = new THREE.SpotLight(0xffe9c8, 62, 14, 0.42, 0.55, 1.7);
  key.position.set(-1.9, 4.6, 3.7);
  key.target.position.set(0, 0.9, 0);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const edge = new THREE.PointLight(0xffc7a0, 5, 5, 1.8);
  edge.position.set(1.2, 2.5, -1);
  scene.add(key, key.target, edge);
}

function buildModel(item: WardrobeItem, quality: QualityTier): Model {
  if (item.type === 'outfit') {
    const { group, tipHat, walk, dispose } = buildFugitive(item.id, quality === 'high' ? 'near' : 'far');
    return { group, greet: tipHat, walk, dispose };
  }
  const { group, hitMesh } = createVehicle(item.kind, WESTMINSTER, 'classic', item.id, quality);
  dropBorrowedReflections({ group });
  lightVehicles(group, 1);
  const lamps: THREE.Object3D[] = [];
  group.traverse((object) => {
    if (object instanceof THREE.Light) lamps.push(object);
  });
  for (const object of [hitMesh, ...lamps]) object.removeFromParent();
  hitMesh.geometry.dispose();
  (hitMesh.material as THREE.Material).dispose();
  const bounds = new THREE.Box3().setFromObject(group);
  const size = bounds.getSize(new THREE.Vector3());
  const scale = Math.min(
    TOY.width / Math.hypot(size.x, size.z),
    TOY.height / (bounds.max.y - Math.max(0, bounds.min.y))
  );
  const centre = bounds.getCenter(new THREE.Vector3());
  for (const child of group.children)
    child.position.sub(new THREE.Vector3(centre.x, Math.max(0, bounds.min.y), centre.z));
  for (const part of mergeStatic(group)) part.castShadow = true;
  const toy = new THREE.Group();
  toy.add(group);
  group.scale.setScalar(scale);
  return {
    group: toy,
    dispose: () =>
      toy.traverse((object) => {
        const { geometry, material } = object as THREE.Mesh;
        if (!geometry) return;
        geometry.dispose();
        // Shared with the street, which uploads them again. Letting go frees this room's renderer.
        for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
        (material as THREE.Material).dispose();
      }),
  };
}

/** A curtained fitting room with a turntable, for trying on disguises and looking over the fleet. */
export function createWardrobeStage({ canvas, quality, still }: WardrobeStageOptions): WardrobeStage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  buildRoom(scene);
  const booth = new THREE.Scene();
  booth.add(new THREE.HemisphereLight(0xfff2e2, 0x5a4a52, 1.5));
  const lamp = new THREE.DirectionalLight(0xffffff, 2.4);
  lamp.position.set(-2, 3, 4);
  booth.add(lamp);
  const reflections = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const surroundings = reflections.fromScene(room, 0.04);
  room.dispose();
  reflections.dispose();
  for (const place of [scene, booth]) {
    place.environment = surroundings.texture;
    place.environmentIntensity = 0.27;
  }

  const outline = new THREE.MeshBasicMaterial({ color: 0x0a0508, side: THREE.DoubleSide });
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 30);
  const portraitCamera = new THREE.PerspectiveCamera(24, PORTRAIT.width / PORTRAIT.height, 0.1, 30);
  const table = new THREE.Group();
  table.position.y = PLINTH;
  scene.add(table);

  const queue: { item: WardrobeItem; earned: boolean; into: HTMLCanvasElement }[] = [];
  let model: Model | null = null;
  let front = FRONT.outfit;
  let twirl: { from: number; to: number; at: number } | null = null;
  let greetedAt = Number.NEGATIVE_INFINITY;
  let push = 0;
  let grip: { id: number; x: number } | null = null;

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    const clear = Math.max(0.5, 1 - CAPTION / clientHeight);
    const height = Math.max((FRAME.top - FRAME.bottom) / clear, FRAME.width / camera.aspect);
    const centre = Math.max(FRAME.top - height / 2, 0.6);
    camera.position.set(0, centre + 0.4, height / 2 / Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2)));
    camera.lookAt(0, centre, 0);
    camera.updateProjectionMatrix();
  }
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  resize();

  function release(gone: Model) {
    gone.group.removeFromParent();
    gone.dispose();
  }

  /** Outlines swap the materials away, so the originals are collected first and let go with the model. */
  function build(item: WardrobeItem, earned: boolean, detail: QualityTier): Model {
    const made = buildModel(item, detail);
    if (earned) return made;
    const originals = new Set<THREE.MeshStandardMaterial>();
    made.group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      originals.add(object.material);
      object.material = outline;
    });
    return {
      group: made.group,
      dispose: () => {
        made.group.traverse((object) => (object as THREE.Mesh).geometry?.dispose());
        for (const material of originals) {
          material.map?.dispose();
          material.dispose();
        }
      },
    };
  }

  function photograph({ item, earned, into }: (typeof queue)[number]) {
    const print = into.getContext('2d');
    if (!print) return;
    const sitter = build(item, earned, 'low');
    sitter.group.rotation.y = item.type === 'outfit' ? 0.3 : 0.62;
    booth.add(sitter.group);
    const tall = item.type === 'outfit' ? 1.17 : 0.8;
    portraitCamera.position.set(0, item.type === 'outfit' ? 1.45 : 1.75, item.type === 'outfit' ? 5.75 : 6.3);
    portraitCamera.lookAt(0, tall, 0);
    const ratio = renderer.getPixelRatio();
    const [width, height] = [PORTRAIT.width, PORTRAIT.height];
    renderer.setViewport(0, 0, width / ratio, height / ratio);
    renderer.setScissor(0, 0, width / ratio, height / ratio);
    renderer.setScissorTest(true);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(booth, portraitCamera);
    into.width = width;
    into.height = height;
    print.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, canvas.width / ratio, canvas.height / ratio);
    release(sitter);
  }

  /** Lingers while he faces you, hurries round the back, and greets you each time he comes about. */
  function turn(now: number, dt: number) {
    const { rotation } = table;
    if (twirl) {
      const through = Math.min(1, (now - twirl.at) / 1000 / TWIRL_SECONDS);
      rotation.y = THREE.MathUtils.lerp(twirl.from, twirl.to, 1 - (1 - through) ** 3);
      if (through < 1) return;
      twirl = null;
      greetedAt = now;
    }
    if (grip) return;
    push *= Math.exp(-dt * 3);
    const before = Math.sin(rotation.y - front);
    const facing = Math.cos(rotation.y - front);
    if (!still) rotation.y += (SPIN * (1.35 - 1.05 * facing) + push) * dt;
    if (facing > 0 && before < -0.35 && Math.sin(rotation.y - front) >= -0.35) greetedAt = now;
  }

  function greet(now: number) {
    if (!model?.greet) return;
    const since = (now - greetedAt) / 1000;
    const { smoothstep } = THREE.MathUtils;
    model.greet(since < GREETING_SECONDS ? smoothstep(since, 0.1, 0.65) - smoothstep(since, 2.7, 3.4) : 0);
  }

  let last = performance.now();
  let raf = requestAnimationFrame(function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const next = queue.shift();
    if (next) photograph(next);
    if (canvas.clientHeight === 0) return;
    turn(now, dt);
    greet(now);
    renderer.render(scene, camera);
  });

  const hold = (event: PointerEvent) => {
    grip = { id: event.pointerId, x: event.clientX };
    twirl = null;
    canvas.setPointerCapture(event.pointerId);
  };
  const drag = (event: PointerEvent) => {
    if (grip?.id !== event.pointerId) return;
    const step = (event.clientX - grip.x) * 0.012;
    table.rotation.y += step;
    push = still ? 0 : THREE.MathUtils.clamp(step * 40, -9, 9);
    grip.x = event.clientX;
  };
  const letGo = () => {
    grip = null;
  };
  canvas.addEventListener('pointerdown', hold);
  canvas.addEventListener('pointermove', drag);
  canvas.addEventListener('pointerup', letGo);
  canvas.addEventListener('pointercancel', letGo);

  return {
    show: (item, earned) => {
      if (model) release(model);
      model = build(item, earned, quality);
      const first = front === FRONT[item.type] && greetedAt === Number.NEGATIVE_INFINITY;
      front = FRONT[item.type];
      const now = performance.now();
      const from = THREE.MathUtils.euclideanModulo(table.rotation.y - front, Math.PI * 2) + front;
      if (still || first) table.rotation.y = front;
      else twirl = { from, to: front + Math.PI * (from - front > Math.PI ? 4 : 2), at: now };
      greetedAt = still ? Number.NEGATIVE_INFINITY : now;
      table.add(model.group);
    },
    portray: (item, earned, into) => {
      const waiting = queue.findIndex((job) => job.into === into);
      if (waiting >= 0) queue.splice(waiting, 1);
      queue.push({ item, earned, into });
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
      canvas.removeEventListener('pointerdown', hold);
      canvas.removeEventListener('pointermove', drag);
      canvas.removeEventListener('pointerup', letGo);
      canvas.removeEventListener('pointercancel', letGo);
      if (model) release(model);
      queue.length = 0;
      scene.traverse((object) => {
        const { geometry, material } = object as THREE.Mesh;
        geometry?.dispose();
        (material as THREE.Material | undefined)?.dispose();
      });
      outline.dispose();
      surroundings.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

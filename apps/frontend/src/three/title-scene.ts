import * as THREE from 'three';
import { WESTMINSTER } from '../core/map-data';
import type { TitleSound } from '../core/title-score';
import type { OutfitId } from '../core/wardrobe';
import { getActiveDirections } from '../game/connections';
import { buildFugitive } from './fugitive';
import { buildIntersection } from './intersection';
import { TAXI_YELLOW } from './palette';
import type { QualityTier } from './post-processing';
import { TITLE_STILL, titleCue, titleSounds, WALK_SECONDS } from './title-timeline';
import { addEveningDetails, createBus, createTaxi } from './vehicles';
import { createWeather } from './weather';
import { createWorld } from './world';

export interface TitleSceneOptions {
  canvas: HTMLCanvasElement;
  quality: QualityTier;
  outfit: OutfitId;
  /** Reduced motion: hold the frame where he looks at the camera. */
  still: boolean;
  onReady: () => void;
  onSound: (sound: TitleSound) => void;
}

export interface TitleScene {
  setPlaying: (playing: boolean) => void;
  setOutfit: (outfit: OutfitId) => void;
  dispose: () => void;
}

const CAB = { x: 2.9, z: 2 };
const BUS_LANE = -1.2;
const DOOR = { width: 1.02, height: 1.24, front: -0.4, y: 1.05 };
const DOOR_SWING = 1.25;
/** Long enough for the reflections to arrive before the picture is held. */
const STILL_SETTLE_MS = 2500;

function cabInterior(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const paint = canvas.getContext('2d');
  if (paint) {
    paint.fillStyle = '#0d0705';
    paint.fillRect(0, 0, 128, 160);
    const lamp = paint.createRadialGradient(64, 10, 2, 64, 10, 130);
    lamp.addColorStop(0, '#ffc27a');
    lamp.addColorStop(0.25, '#9c5423');
    lamp.addColorStop(1, 'rgba(20, 9, 5, 0)');
    paint.fillStyle = lamp;
    paint.fillRect(0, 0, 128, 160);
    paint.fillStyle = 'rgba(38, 13, 10, 0.92)';
    paint.beginPath();
    paint.roundRect(-14, 44, 52, 90, 12);
    paint.roundRect(-14, 100, 118, 34, 10);
    paint.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildCab() {
  const cab = createTaxi(WESTMINSTER);
  cab.group.traverse((obj) => {
    const { material } = obj as THREE.Mesh;
    if (material instanceof THREE.MeshStandardMaterial && material.color.getHex() === TAXI_YELLOW) {
      material.color.setHex(0x0b0c10);
    }
  });
  addEveningDetails(cab, 'X 24');

  const inside = new THREE.Mesh(
    new THREE.PlaneGeometry(DOOR.width - 0.06, DOOR.height - 0.06),
    new THREE.MeshBasicMaterial({ map: cabInterior() })
  );
  inside.rotation.y = -Math.PI / 2;
  inside.position.set(-0.985, DOOR.y, DOOR.front - DOOR.width / 2);

  const door = new THREE.Group();
  door.position.set(-1.0, DOOR.y, DOOR.front);
  const paint = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.3, metalness: 0.2 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x2a3446, roughness: 0.08, metalness: 0.3 });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.05, DOOR.height, DOOR.width), paint);
  panel.position.z = -DOOR.width / 2;
  panel.castShadow = true;
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, DOOR.width - 0.18), glass);
  pane.position.set(0, 0.31, -DOOR.width / 2);
  door.add(panel, pane);

  const cabin = new THREE.PointLight(0xffb566, 0, 5, 1.6);
  cabin.position.set(-1.5, 1.35, DOOR.front - DOOR.width / 2);
  cab.group.add(inside, door, cabin);
  return {
    group: cab.group,
    openDoor: (amount: number) => {
      door.rotation.y = DOOR_SWING * amount;
      cabin.intensity = 9 * amount;
    },
  };
}

function releaseAll(root: THREE.Object3D) {
  root.traverse((obj) => {
    const { geometry, material } = obj as THREE.Mesh;
    geometry?.dispose();
    for (const m of Array.isArray(material) ? material : material ? [material] : []) {
      (m as THREE.MeshBasicMaterial).map?.dispose();
      m.dispose();
    }
  });
}

/** Dusk on the Embankment, with Mr. X catching a cab behind the menu. */
export function createTitleScene({ canvas, quality, outfit, still, onReady, onSound }: TitleSceneOptions): TitleScene {
  const world = createWorld(canvas, { reflections: quality === 'high' });
  const { scene, camera } = world;
  world.setQuality(quality);
  world.setAtmosphere('waterloo');
  const set = buildIntersection(
    scene,
    WESTMINSTER,
    getActiveDirections(WESTMINSTER),
    undefined,
    undefined,
    undefined,
    undefined,
    'westminster'
  );
  const rain = createWeather(scene);
  rain.setStyle('streaks');
  rain.setEnabled(!still);

  const cab = buildCab();
  const bus = createBus(WESTMINSTER);
  addEveningDetails(bus, 'SW1 24');
  bus.group.rotation.y = Math.PI;
  let wanted = outfit;
  let worn = outfit;
  let him = buildFugitive(outfit);
  const kerbLight = new THREE.SpotLight(0xffe2b8, 300, 20, 0.5, 0.8, 1.6);
  kerbLight.position.set(-3.2, 7.4, 0.4);
  kerbLight.target.position.set(1, 0.9, 1);
  scene.add(cab.group, bus.group, him.group, kerbLight, kerbLight.target);

  const doorway = new THREE.Vector3(CAB.x - 1.75, 0.09, CAB.z + DOOR.front - DOOR.width / 2);
  const start = new THREE.Vector3(doorway.x - 0.5, 0.09, doorway.z - 4.7);
  const seat = new THREE.Vector3(CAB.x + 0.1, 0.3, doorway.z);
  const heading = Math.atan2(doorway.x - start.x, doorway.z - start.z);

  function frame(pushIn = 0) {
    const aspect = window.innerWidth / window.innerHeight;
    const wide = aspect >= 1;
    camera.fov = (wide ? 47 : 66) - 4 * pushIn;
    camera.position.set(-6.9, 1.5, wide ? -0.6 : 0.6);
    // The menu sits left on wide screens and low on tall ones, so the action keeps out of its way.
    camera.lookAt(6, wide ? 4 : 0.35, wide ? -2.1 : 1.2);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }

  let clock = still ? TITLE_STILL : 0;
  function pose(t: number) {
    const cue = titleCue(t);
    frame(cue.look);
    bus.group.position.set(BUS_LANE, 0, cue.bus);
    cab.group.position.set(CAB.x, 0, CAB.z + cue.cab);
    cab.openDoor(cue.door);
    him.group.visible = cue.walk !== null;
    if (cue.walk === null) return;
    const walking = cue.walk > 0 && cue.walk < 1;
    him.group.position.y = 0;
    if (walking) him.walk(cue.walk * WALK_SECONDS);
    else him.tipHat(Math.max(0, cue.look * 1.6 - 0.6));
    const bob = walking ? him.group.position.y : 0;
    him.group.position.lerpVectors(start, doorway, cue.walk).lerp(seat, cue.board);
    him.group.position.y += bob;
    him.group.scale.y = 1 - 0.26 * cue.board;
    const towardsCab = THREE.MathUtils.lerp(heading, Math.PI / 2, cue.board);
    him.group.rotation.y = THREE.MathUtils.lerp(towardsCab, -Math.PI / 2, cue.look);
  }

  function change() {
    if (worn === wanted) return;
    worn = wanted;
    him.group.removeFromParent();
    him.dispose();
    him = buildFugitive(worn);
    scene.add(him.group);
    pose(clock);
  }

  let settleTimer = 0;
  let disposed = false;
  let playing = true;
  const stopTick = world.addTick((dt, t) => {
    if (!still) {
      titleSounds(clock, clock + dt).forEach(onSound);
      clock += dt;
    }
    pose(clock);
    set.tick?.(clock);
    rain.tick(dt, t);
  });
  pose(clock);
  world.setPaused(true);

  function sync() {
    window.clearTimeout(settleTimer);
    world.setPaused(!playing);
    if (playing && still) settleTimer = window.setTimeout(() => world.setPaused(true), STILL_SETTLE_MS);
  }

  function release() {
    stopTick();
    him.dispose();
    set.dispose();
    rain.dispose();
    releaseAll(scene);
    world.destroy();
    world.renderer.forceContextLoss();
  }

  let compiling = true;
  void world.renderer
    .compileAsync(scene, camera)
    .catch((error: unknown) => console.error('Title scene: could not compile', error))
    .finally(() => {
      compiling = false;
      if (disposed) return release();
      change();
      sync();
      onReady();
    });

  return {
    setPlaying: (next) => {
      playing = next;
      if (!compiling && !disposed) sync();
    },
    setOutfit: (next) => {
      wanted = next;
      if (!compiling && !disposed) change();
    },
    dispose: () => {
      disposed = true;
      window.clearTimeout(settleTimer);
      world.setPaused(true);
      // Three keeps polling the shader programs until they compile, so they must outlive that.
      if (!compiling) release();
    },
  };
}

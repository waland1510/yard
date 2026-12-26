import * as THREE from 'three';
import { WESTMINSTER } from '../core/map-data';
import { timeOfYear } from '../core/seasons';
import type { TitleSound } from '../core/title-score';
import type { OutfitId } from '../core/wardrobe';
import { getActiveDirections } from '../game/connections';
import { buildFugitive } from './fugitive';
import { buildIntersection } from './intersection';
import { markLamp } from './lamp-light';
import { markRestless } from './mesh-flags';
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
  /** In training the cab waits for the player, then the camera goes after it. */
  pursuing?: () => boolean;
  onReady: () => void;
  onSound: (sound: TitleSound) => void;
}

export interface TitleScene {
  setPlaying: (playing: boolean) => void;
  dispose: () => void;
}

const CAB = { x: 2.9, z: 2 };
const BUS_LANE = -1.2;
const DOOR = { width: 0.94, height: 1.24, front: -0.02, y: 0.99 };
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

function buildCab(fine: boolean) {
  const cab = createTaxi(WESTMINSTER, { body: 0x0b0c10 }, fine);
  addEveningDetails(cab, 'X 24');

  const inside = new THREE.Mesh(
    new THREE.PlaneGeometry(DOOR.width - 0.06, DOOR.height - 0.06),
    new THREE.MeshBasicMaterial({ map: cabInterior() })
  );
  inside.rotation.y = -Math.PI / 2;
  inside.position.set(-0.945, DOOR.y, DOOR.front - DOOR.width / 2);

  const door = new THREE.Group();
  door.position.set(-0.955, DOOR.y, DOOR.front);
  const paint = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.3, metalness: 0.2 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x2a3446, roughness: 0.08, metalness: 0.3 });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.05, DOOR.height, DOOR.width), paint);
  panel.position.z = -DOOR.width / 2;
  panel.castShadow = true;
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, DOOR.width - 0.18), glass);
  pane.position.set(0, 0.31, -DOOR.width / 2);
  door.add(panel, pane);

  cab.group.add(inside, door);
  const cabin = markLamp(
    cab.group,
    { colour: 0xffb566, intensity: 0, reach: 5, key: true },
    { x: -1.5, y: 1.35, z: DOOR.front - DOOR.width / 2 }
  );
  return {
    group: cab.group,
    openDoor: (amount: number) => {
      door.visible = inside.visible = amount > 0;
      door.rotation.y = DOOR_SWING * amount;
      cabin.intensity = 0.16 * amount;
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
export function createTitleScene({
  canvas,
  quality,
  outfit,
  still,
  onReady,
  onSound,
  pursuing,
}: TitleSceneOptions): TitleScene {
  const world = createWorld(canvas, { quality, reflections: quality === 'high' });
  const { scene, camera } = world;
  const time = timeOfYear('classic');
  world.setAtmosphere('waterloo', time);
  const set = buildIntersection(
    scene,
    WESTMINSTER,
    getActiveDirections(WESTMINSTER),
    undefined,
    undefined,
    undefined,
    'westminster',
    // On phones the far bank casts no shadow, and this low sun would turn wet ground white.
    { quality, wet: quality === 'high', time }
  );
  const rain = createWeather(scene);
  rain.setStyle('streaks');
  rain.setEnabled(!still && time?.season !== 'winter');

  const cab = buildCab(quality === 'high');
  const bus = createBus(WESTMINSTER, {}, quality === 'high');
  addEveningDetails(bus, 'SW1 24');
  bus.group.rotation.y = Math.PI;
  const him = buildFugitive(outfit, quality === 'high' ? 'near' : 'far');
  const stage = new THREE.Group();
  // A real light would make every shader of the title useless to the streets that come after it.
  markLamp(stage, { colour: 0xffe2b8, intensity: 9, reach: 12, hooded: true, key: true }, { x: -0.6, y: 6.6, z: 0.6 });
  scene.add(cab.group, bus.group, him.group, stage);
  for (const { group } of [cab, bus, him]) markRestless(group);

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

  let pursuitStart: number | undefined;
  let clock = still || pursuing ? TITLE_STILL : 0;
  function pose(t: number) {
    const cue = titleCue(t);
    frame(cue.look);
    if (pursuing) {
      const wide = camera.aspect >= 1;
      const follow = THREE.MathUtils.smoothstep(cue.cab, 0, 12);
      const distance = Math.max(0, cue.cab - 3);
      camera.position.set(-4.7 + follow * 6.8, 1.36 + follow * 0.36, 1 - follow * 5 + distance);
      camera.lookAt(CAB.x, wide ? 1.36 : -0.45, CAB.z + cue.cab - (wide ? 2.4 * (1 - follow) : 0));
    }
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

  let settleTimer = 0;
  let disposed = false;
  let playing = true;
  const stopTick = world.addTick((dt, t) => {
    if (!still && (!pursuing || pursuing())) {
      // Keep the cab in sync with the cut to the map, even when frames are slow.
      pursuitStart ??= t;
      const next = pursuing ? Math.min(17, TITLE_STILL + (t - pursuitStart) * 1.4) : clock + dt;
      titleSounds(clock, next).forEach(onSound);
      clock = next;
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

  let ready = false;
  void raiseCurtain();

  async function raiseCurtain() {
    await world.prepare();
    if (disposed) return;
    ready = true;
    sync();
    onReady();
  }

  return {
    setPlaying: (next) => {
      playing = next;
      if (ready && !disposed) sync();
    },
    dispose: () => {
      disposed = true;
      window.clearTimeout(settleTimer);
      stopTick();
      him.dispose();
      set.dispose();
      rain.dispose();
      releaseAll(scene);
      world.destroy();
      world.renderer.forceContextLoss();
    },
  };
}

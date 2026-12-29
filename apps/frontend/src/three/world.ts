import * as THREE from 'three';
import type { TimeOfYear } from '../core/seasons';
import { createAir, fillAir } from './air';
import { atmosphereNamed } from './atmospheres';
import { createDetailGovernor } from './detail-governor';
import { layCover } from './ground-cover';
import { lightLamps } from './lamp-light';
import { createPostProcessing, type QualityTier } from './post-processing';
import { createRehearsal } from './rehearsal';
import { createShelter } from './shelter';
import { createSkyDome } from './sky-dome';
import { type SkyPalette, skyPalette } from './sky-palette';
import { createStreetMirror } from './street-mirror';
import { aimSunShadow, SOFT_RADIUS } from './sun-shadow';
import { setVehicleDaylight, setVehicleEnvironment } from './vehicles';
import { createWeather } from './weather';

export interface Backdrop {
  behind: THREE.Color | THREE.Texture | null;
  haze: THREE.Color;
  range: readonly [near: number, far: number];
}

export interface World {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  addTick: (fn: (dt: number, t: number, own: number) => void) => () => void;
  /** Switch the post-processing fidelity tier (#3). */
  setQuality: (tier: QualityTier) => void;
  /** Apply a theme's sky, fog and lighting. */
  setAtmosphere: (themeId: string, time?: TimeOfYear | null) => void;
  setBackdrop: (backdrop: Backdrop | null) => void;
  setRoofs: (roofs: readonly THREE.Box3[]) => void;
  setShelter: (street: THREE.Object3D, except: readonly THREE.Object3D[]) => void;
  readonly daylight: number;
  setPaused: (paused: boolean) => void;
  /** Something opaque lies over the street: draw it only when it has been rebuilt. */
  setCovered: (covered: boolean) => void;
  /** Call it after adding to the scene: the last frame is held until the new shaders are ready. */
  prepare: (signal?: AbortSignal) => Promise<void>;
  /** Gets hidden sets ready while the picture goes on, so that nothing stops when they are shown. */
  prepareHidden: (sets: readonly THREE.Object3D[], signal?: AbortSignal) => Promise<void>;
  /** Keep the sharpness as it is, so a cinematic never changes halfway. */
  holdDetail: (held: boolean) => void;
  /** How fast the street runs: 1 is normal, lower is slow motion. */
  setPace: (pace: number) => void;
  setTorch: (on: boolean) => void;
  destroy: () => void;
}

interface TierSettings {
  maxPixelRatio: number;
  shadowMapSize: number;
  rain: boolean;
}

const TIER_SETTINGS: Record<QualityTier, TierSettings> = {
  low: { maxPixelRatio: 1, shadowMapSize: 1024, rain: false },
  high: { maxPixelRatio: 2, shadowMapSize: 4096, rain: true },
};

// Reuse at 60 Hz, but refresh every frame at 30 Hz so walking shadows keep up on a slower phone.
const SHADOW_REUSE_MS = 25;

function texturesOf(root: THREE.Object3D): Set<THREE.Texture> {
  const found = new Set<THREE.Texture>();
  root.traverse((obj) => {
    const { material } = obj as THREE.Mesh;
    for (const m of Array.isArray(material) ? material : material ? [material] : []) {
      for (const value of Object.values(m)) {
        if (value instanceof THREE.Texture && !value.isRenderTargetTexture) found.add(value);
      }
    }
  });
  return found;
}

interface WorldOptions {
  quality?: QualityTier;
  reflections?: boolean;
}

export function createWorld(
  canvas: HTMLCanvasElement,
  { quality = 'high', reflections = true }: WorldOptions = {}
): World {
  let tier = quality;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

  const scene = new THREE.Scene();
  const lamps = lightLamps(scene, tier);

  const heavens = createSkyDome(renderer);
  scene.add(heavens.dome, heavens.stars);
  let palette: SkyPalette | null = null;
  const openSky: Backdrop = { behind: null, haze: new THREE.Color(1, 1, 1), range: [45, 170] };
  let backdrop = openSky;
  let framesOwed = 0;
  let shadowAt = -Infinity;
  const shadowEye = new THREE.Vector3();
  const shadowView = new THREE.Quaternion();
  let drawn = false;
  let stale = true;
  const leaving = new AbortController();

  const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.05, 400);
  camera.position.set(0, 1.7, 0);

  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(TIER_SETTINGS[tier].shadowMapSize);
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // The count of lights never changes between stops: every material would be compiled again.
  const bounce = new THREE.DirectionalLight(0xffffff, 0);
  scene.add(bounce);

  const hemi = new THREE.HemisphereLight();
  scene.add(hemi);
  scene.add(new THREE.AmbientLight(0xffffff, 0.06));

  // Binding the first render target allocates it. Start at the requested tier even for shader preparation.
  const post = createPostProcessing(renderer, scene, camera, tier);
  // Procedural weather (#9) — tier-gated rain, toggled by setQuality.
  const shelter = createShelter(renderer);
  const weather = createWeather(scene, shelter.uniforms);
  let time: TimeOfYear | null = null;
  let daylight = 0;
  const streetMirror = createStreetMirror(renderer, scene, camera);
  const rehearsal = createRehearsal(renderer, scene, camera, post.compile);

  const tickFns: Parameters<World['addTick']>[0][] = [];
  let raf = 0;
  let paused = false;
  let covered = false;
  let preparing: Promise<void> | null = null;
  let detailHeld = false;
  let fullPixelRatio = 1;
  let governor = createDetailGovernor(fullPixelRatio);
  let last = performance.now();
  let pace = 1;
  const key = new THREE.Vector3(0, 1, 0);
  const stillAir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let streetTime = 0;

  /** Resizing wipes the canvas, so this is left to the frame that fills it again. */
  function applyDetail() {
    // setPixelRatio alone would first reallocate the canvas at the previous viewport size.
    const { innerWidth: width, innerHeight: height } = window;
    renderer.setDrawingBufferSize(width, height, governor.pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    post.setQuality(tier);
    post.resize(governor.pixelRatio / fullPixelRatio);
  }

  function fitScreen() {
    const full = Math.min(window.devicePixelRatio, TIER_SETTINGS[tier].maxPixelRatio);
    // A phone resizes whenever its address bar moves, which is no reason to forget what it can manage.
    if (full !== fullPixelRatio) governor = createDetailGovernor(full);
    fullPixelRatio = full;
    stale = true;
    framesOwed = 2;
  }
  function setQuality(next: QualityTier) {
    const settings = TIER_SETTINGS[next];
    if (next !== tier) {
      tier = next;
      paintSky();
    }
    sun.shadow.radius = tier === 'high' ? SOFT_RADIUS : 1;
    if (sun.shadow.mapSize.x !== settings.shadowMapSize) {
      sun.shadow.mapSize.setScalar(settings.shadowMapSize);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    lamps.setQuality(tier);
    streetMirror.setEnabled(tier === 'high');
    weather.setEnabled(settings.rain);
    weather.setQuality(tier);
    fitScreen();
  }
  setQuality(tier);
  applyDetail();
  stale = false;

  // A rebuilt street is still drawn under its cover, so its shaders are ready and the old one never shows.
  scene.addEventListener('childadded', () => {
    framesOwed = 2;
    governor.settle();
  });

  const dropped = new Set<THREE.Texture>();
  /** Must wait until the next street is in `scene`, or textures that both use are uploaded again. */
  function unloadTextures() {
    const kept = texturesOf(scene);
    for (const texture of dropped) if (!kept.has(texture)) texture.dispose();
    dropped.clear();
  }
  scene.addEventListener('childremoved', ({ child }) => {
    shadowAt = -Infinity;
    if (dropped.size === 0) queueMicrotask(unloadTextures);
    for (const texture of texturesOf(child)) dropped.add(texture);
  });

  function draw(now: number) {
    // A rehearsal can overwrite the shadow map with just one prop. Only reuse consecutive
    // street frames, and never carry a shadow over a turn, ride, new set or resumption.
    const steady = tier === 'low' && !detailHeld && !covered && !paused && backdrop === openSky && !framesOwed;
    if (
      steady &&
      now - shadowAt < SHADOW_REUSE_MS &&
      shadowEye.equals(camera.position) &&
      shadowView.equals(camera.quaternion)
    ) {
      sun.shadow.autoUpdate = false;
      try {
        post.render();
      } finally {
        sun.shadow.autoUpdate = true;
      }
      return;
    }
    shadowAt = steady ? now : -Infinity;
    shadowEye.copy(camera.position);
    shadowView.copy(camera.quaternion);
    post.render();
  }

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    if (preparing || (paused ? !(drawn && stale) : covered && framesOwed === 0)) return;
    framesOwed = Math.max(0, framesOwed - 1);
    if (stale || (!covered && !detailHeld && governor.frame(now - last))) applyDetail();
    stale = false;
    drawn = true;
    const passed = (now - last) / 1000;
    const elapsed = passed * pace;
    const [dt, own] = [Math.min(0.05, elapsed), Math.min(0.05, passed)];
    last = now;
    streetTime += elapsed;
    const t = streetTime;
    for (const fn of tickFns) fn(dt, t, own);
    weather.tick(dt, t);
    if (!stillAir) heavens.drift(t);
    settleSky();
    shelter.refresh();
    streetMirror.refresh();
    draw(now);
  }
  raf = requestAnimationFrame(loop);

  async function rehearse() {
    try {
      post.setQuality(tier);
      settleSky();
      await rehearsal.run(leaving.signal);
      if (leaving.signal.aborted) return;
      settleSky();
      streetMirror.refresh();
    } catch (error) {
      console.error('Street: could not prepare its shaders', error);
    } finally {
      preparing = null;
      framesOwed = 2;
      governor.settle();
    }
  }

  function settleSky() {
    const open = backdrop === openSky;
    heavens.dome.visible = open && palette !== null && tier === 'high';
    heavens.stars.visible = open && palette !== null && tier === 'low' && palette.stars > 0;
    fillAir(open ? palette : null, openSky.range[1]);
    layCover(open ? time : null);
    aimSunShadow(sun, key, open ? camera : null);
  }

  /** Nothing else may set the scene's fog or background: putting an old one back undoes a change of tier. */
  function hangBackdrop() {
    const { behind, haze, range } = backdrop;
    scene.fog = tier === 'high' ? createAir(haze, ...range) : new THREE.Fog(haze, ...range);
    scene.background = behind;
  }
  hangBackdrop();

  function paintSky() {
    if (palette) {
      const { haze, range } = openSky;
      // The fog of the low tier has one colour all round, so the sky must end in that one too.
      fillAir(tier === 'low' ? { ...palette, hazeAway: haze, hazeGlow: haze } : palette, range[1]);
      openSky.behind = tier === 'low' ? heavens.picture() : null;
      if (reflections) {
        scene.environment = heavens.reflections();
        setVehicleEnvironment(scene.environment, scene);
      }
    }
    hangBackdrop();
    streetMirror.invalidate();
  }

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    fitScreen();
  }
  window.addEventListener('resize', onResize);

  // Three uploads textures again by itself, but can't redraw a picture that was made on the card.
  function onRestored() {
    paintSky();
    shelter.redraw();
    fitScreen();
  }
  canvas.addEventListener('webglcontextrestored', onRestored);

  return {
    scene,
    camera,
    renderer,
    addTick(fn) {
      tickFns.push(fn);
      return () => {
        const i = tickFns.indexOf(fn);
        if (i >= 0) tickFns.splice(i, 1);
      };
    },
    setRoofs: weather.setRoofs,
    setShelter: shelter.under,
    get daylight() {
      return daylight;
    },
    setAtmosphere(themeId, now = null) {
      shadowAt = -Infinity;
      const a = atmosphereNamed(themeId);
      weather.setStyle(stillAir ? 'none' : (a.weather ?? 'none'));
      time = a.indoors ? null : now;
      weather.setSeason(stillAir ? null : (time?.season ?? null));
      palette = skyPalette(a);
      openSky.range = a.fogRange ?? [45, 170];
      openSky.haze.copy(palette.hazeAway).lerp(palette.hazeGlow, 0.25);
      renderer.setClearColor(openSky.haze, 1);
      heavens.dress(a, palette);
      paintSky();
      scene.environmentIntensity = Math.min(1, (a.environment ?? 0.3) * 2.8);
      key.copy(palette.key);
      sun.color.setHex(a.sunColor);
      sun.intensity = a.sunIntensity;
      daylight = THREE.MathUtils.smoothstep(a.sunIntensity, 1.1, 2.6);
      post.setGrade(a.londonGrade ?? 1 - 0.35 * daylight, a.vivid ?? 0);
      setVehicleDaylight(daylight * THREE.MathUtils.smoothstep(a.environment ?? 0.3, 0.12, 0.3), scene);
      bounce.position.set(-key.x, Math.hypot(key.x, key.z) * 1.05, -key.z);
      bounce.color.setHex(sun.color.r > sun.color.b ? 0xa3caff : 0xffbf85);
      bounce.intensity = 0.46 - daylight * 0.15;
      sun.shadow.intensity = 0.84 + 0.1 * daylight;
      hemi.color.setHex(a.hemiSky);
      hemi.groundColor.setHex(a.hemiGround);
      hemi.intensity = a.hemiIntensity * THREE.MathUtils.lerp(1.5, 0.62, palette.day);
    },
    setBackdrop(next) {
      shadowAt = -Infinity;
      backdrop = next ?? openSky;
      hangBackdrop();
    },
    setPace(v) {
      pace = v;
    },
    setTorch(on) {
      post.setTorch(on ? 1 : 0);
    },
    setPaused(v) {
      shadowAt = -Infinity;
      paused = v;
      governor.settle();
    },
    setCovered(v) {
      covered = v;
      framesOwed = 2;
      governor.settle();
    },
    async prepare(signal) {
      preparing ??= rehearse();
      const abandoned = new Promise<void>((resolve) => {
        if (signal?.aborted) resolve();
        signal?.addEventListener('abort', () => resolve(), { once: true });
      });
      await Promise.race([preparing, abandoned]);
    },
    async prepareHidden(sets, signal) {
      const enough = new AbortController();
      const stop = () => enough.abort();
      if (leaving.signal.aborted || signal?.aborted) stop();
      leaving.signal.addEventListener('abort', stop);
      signal?.addEventListener('abort', stop);
      try {
        await rehearsal.runHidden(sets, enough.signal);
      } catch (error) {
        console.error('Street: could not prepare its shaders', error);
      } finally {
        leaving.signal.removeEventListener('abort', stop);
        signal?.removeEventListener('abort', stop);
      }
    },
    holdDetail(v) {
      detailHeld = v;
      governor.settle();
    },
    setQuality,
    destroy() {
      leaving.abort();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      weather.dispose();
      shelter.dispose();
      lamps.dispose();
      post.dispose();
      streetMirror.dispose();
      heavens.dispose();
      // In development React mounts twice, and the next renderer gets this canvas with its state as it is.
      renderer.state.reset();
      renderer.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (mat) {
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else (mat as THREE.Material).dispose();
        }
      });
      void rehearsal.release();
    },
  };
}

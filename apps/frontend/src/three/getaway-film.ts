import type { RoleType } from '@yard/shared-utils';
import * as THREE from 'three';
import type { Beat, ChaseLeg, ChaseStory } from '../core/chase-story';
import { timeOfYear } from '../core/seasons';
import type { Look } from '../core/wardrobe';
import { getActiveDirections } from '../game/connections';
import { cityLook } from './film-cities';
import { buildFugitive, type Fugitive } from './fugitive';
import { buildIntersection, type IntersectionBuild } from './intersection';
import { markRestless } from './mesh-flags';
import { buildNightCity } from './night-city';
import { cityPosition } from './night-scale';
import { billboard, glowTexture } from './night-sky';
import type { QualityTier } from './post-processing';
import { reflectsStreet } from './street-mirror';
import { createVehicle } from './vehicle-factory';
import { addEveningDetails, type VehicleHandle } from './vehicles';
import { wetUniforms } from './wet-ground';
import { createWorld } from './world';
import { landmarkStaging } from './worlds';

export interface GetawayFilmOptions {
  canvas: HTMLCanvasElement;
  story: ChaseStory;
  storyboard: readonly Beat[];
  themeId: string;
  /** What Mr. X and his transport look like to whoever is watching. */
  look: Look;
  quality: QualityTier;
  routeColor: string;
  detectiveColors: Readonly<Partial<Record<RoleType, string>>>;
  onBeat: (beat: Beat, index: number) => void;
  /** Where the suspect stands on screen (0..1), or null while he is out of shot. */
  onSuspect: (at: { x: number; y: number } | null) => void;
  onEnd: () => void;
}

export interface GetawayFilm {
  /** The best frame of the film, for the front page. Null until it has been shot. */
  still: () => HTMLCanvasElement | null;
  dispose: () => void;
}

const STILL_SIZE = { width: 1200, height: 760 };
const ROUTE_HEIGHT: Record<ChaseLeg['transport'], number> = { taxi: 1.5, bus: 2.3, underground: 0.7, river: 0.6 };
const FUGITIVE_RUN = 0.62;
const SMOOTH_FRAME_MS = 45;
const MAX_WAIT_MS = 4000;

interface StreetScene {
  beat: Extract<Beat, { kind: 'cutaway' }>;
  set: IntersectionBuild;
  fugitive: Fugitive;
  vehicle: VehicleHandle | null;
  from: THREE.Vector3;
  to: THREE.Vector3;
  tilt: number;
}

function ease(t: number): number {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

/** A portrait screen sees a narrow slice of the city, so the camera steps back to compensate. */
const stepBack = (aspect: number) => Math.max(1, 1.15 / aspect);

function hdr(color: string, strength: number): THREE.Color {
  return new THREE.Color(color).multiplyScalar(strength);
}

function legCurve(leg: ChaseLeg): THREE.QuadraticBezierCurve3 {
  const to = cityPosition(leg.to, 0.45);
  const from = leg.from === null ? to.clone() : cityPosition(leg.from, 0.45);
  const middle = from.clone().lerp(to, 0.5);
  middle.y += ROUTE_HEIGHT[leg.transport] + from.distanceTo(to) * 0.06;
  return new THREE.QuadraticBezierCurve3(from, middle, to);
}

function buildRoute(story: ChaseStory, color: string) {
  const group = new THREE.Group();
  const core = new THREE.MeshBasicMaterial({ color: hdr(color, 2.3) });
  const halo = new THREE.MeshBasicMaterial({
    color: hdr(color, 1.2),
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const legs = story.legs.map((leg) => {
    const curve = legCurve(leg);
    if (leg.from === null) return { curve, tubes: [] };
    const tubes = [
      new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.12, 6), core),
      new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.42, 8), halo),
    ];
    for (const tube of tubes) {
      tube.geometry.setDrawRange(0, 0);
      group.add(tube);
    }
    return { curve, tubes };
  });
  return {
    group,
    curve: (i: number) => legs[i].curve,
    draw: (i: number, progress: number) => {
      for (const { geometry } of legs[i].tubes) {
        const perSegment = (geometry.index?.count ?? 0) / 32;
        geometry.setDrawRange(0, Math.round(32 * progress) * perSegment);
      }
    },
  };
}

function buildDetectives(story: ChaseStory, colors: GetawayFilmOptions['detectiveColors'], glow: THREE.Texture) {
  const group = new THREE.Group();
  const roles = [...new Set(story.legs.flatMap((leg) => [...leg.after.keys()]))];
  const squad = roles.map((role, i) => {
    const color = colors[role] ?? '#8db8e8';
    const marker = new THREE.Group();
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 14, 10),
      new THREE.MeshBasicMaterial({ color: hdr(color, 2.2) })
    );
    head.position.y = 0.55;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.55, 5.5, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      })
    );
    beam.position.y = 2.9;
    const siren = billboard(glow, 2.4, color, true);
    siren.position.y = 0.6;
    marker.add(head, beam, siren);
    marker.visible = false;
    group.add(marker);

    const path = story.legs.flatMap((leg) => {
      const node = leg.after.get(role);
      return node === undefined ? [] : [cityPosition(node, 0.3)];
    });
    const trail = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(path),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 })
    );
    trail.geometry.setDrawRange(0, 0);
    trail.frustumCulled = false;
    group.add(trail);
    return { role, marker, siren, trail, phase: i * 1.7, firstLeg: story.legs.findIndex((leg) => leg.after.has(role)) };
  });

  return {
    group,
    place: (legIndex: number, progress: number) => {
      const leg = story.legs[legIndex];
      for (const { role, marker, trail, firstLeg } of squad) {
        const after = leg.after.get(role);
        if (after === undefined) continue;
        const before = leg.before.get(role) ?? after;
        marker.visible = leg.before.has(role) || progress > 0;
        marker.position.copy(cityPosition(before)).lerp(cityPosition(after), ease(progress));
        trail.geometry.setDrawRange(0, legIndex - firstLeg + (progress >= 1 ? 1 : 0));
      }
    },
    flash: (t: number, alarm: number) => {
      for (const { siren, phase } of squad) {
        const beat = Math.sin(t * 9 + phase);
        siren.material.color.set(beat > 0 ? 0x5a8cff : 0xff4a3d).multiplyScalar(1 + alarm * 1.6);
        siren.material.size = 2.4 + Math.abs(beat) * (0.9 + alarm);
      }
    },
    position: (role: RoleType) => squad.find((d) => d.role === role)?.marker.position ?? null,
  };
}

function buildStreetScene(
  scene: THREE.Scene,
  beat: StreetScene['beat'],
  leg: ChaseLeg,
  { themeId, look, quality }: Pick<GetawayFilmOptions, 'themeId' | 'look' | 'quality'>
): StreetScene {
  const { landmark } = beat;
  const staging = landmarkStaging(landmark, themeId);
  const set = buildIntersection(scene, leg.to, getActiveDirections(leg.to), undefined, undefined, undefined, landmark, {
    theme: themeId,
    quality,
    time: timeOfYear(themeId),
  });
  const { yaw, pitch, height = 1.7 } = staging.view;
  const ahead = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  // Far enough away that his shoes clear the bottom of the frame at this camera pitch.
  const distance = THREE.MathUtils.clamp(height / Math.tan(Math.max(0.12, 0.42 - pitch)), 6.2, 13);
  const tilt = Math.min(pitch, 0.47 - Math.atan(height / distance));
  const at = (forward: number, side: number) =>
    ahead.clone().multiplyScalar(forward).addScaledVector(right, side).setY(0.09);

  const fugitive = buildFugitive(look.outfit, quality === 'high' ? 'near' : 'far');
  const from = at(distance - 0.6, -distance * 0.3);
  const to = at(distance + 0.9, distance * 0.05);
  fugitive.group.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
  set.group.add(fugitive.group);
  markRestless(fugitive.group);

  let vehicle: VehicleHandle | null = null;
  if (leg.transport === 'taxi' || leg.transport === 'bus') {
    vehicle = createVehicle(leg.transport, leg.to, themeId, look.vehicles[leg.transport], quality);
    // At a quay, keep the getaway car parallel to the bank and clear of the runner.
    const position = staging.riverfront
      ? at(distance - 1.4, 6)
      : at(distance + (leg.transport === 'bus' ? 7 : 4.5), distance * 0.34);
    vehicle.group.position.copy(position).setY(0);
    vehicle.group.rotation.y = staging.riverfront ? yaw + Math.PI / 2 : Math.atan2(ahead.x, ahead.z);
    addEveningDetails(vehicle, staging.plate);
    set.group.add(vehicle.group);
  }
  set.group.visible = false;
  scene.remove(set.group);
  return { beat, set, fugitive, vehicle, from, to, tilt };
}

export function createGetawayFilm(options: GetawayFilmOptions): GetawayFilm {
  const { canvas, story, storyboard, onBeat, onSuspect, onEnd } = options;
  const world = createWorld(canvas, { quality: options.quality });
  const { scene, camera } = world;

  const look = cityLook(options.themeId);
  const { haze, hazeRange } = look.paint;
  const routeColor = look.route ?? options.routeColor;
  const sky = look.sky();
  const glow = glowTexture();
  const aerial = new THREE.Group();
  const city = buildNightCity(look, options.quality === 'high');
  const route = buildRoute(story, routeColor);
  const detectives = buildDetectives(story, options.detectiveColors, glow);
  aerial.add(city.group, route.group, detectives.group);

  const suspect = new THREE.Group();
  const suspectCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 18, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.2, 3.6) })
  );
  const suspectGlow = billboard(glow, 3.4, hdr(routeColor, 2.4), true);
  suspect.add(suspectCore, suspectGlow);
  suspect.visible = false;
  aerial.add(suspect);
  scene.add(aerial);

  const streets = new Map<Beat, StreetScene>();
  for (const beat of storyboard) {
    if (beat.kind === 'cutaway') streets.set(beat, buildStreetScene(scene, beat, story.legs[beat.leg], options));
  }
  const latestFirst = [...storyboard].reverse();
  const stillBeat =
    latestFirst.find((b) => b.kind === 'cutaway' && (b.leg === story.closeCall || b.leg === story.legs.length - 1)) ??
    latestFirst.find((b) => b.kind === 'cutaway') ??
    latestFirst[0];

  const extent = new THREE.Box3().setFromPoints(
    story.legs.length > 0 ? story.legs.map((leg) => cityPosition(leg.to)) : [cityPosition(story.finalNode)]
  );
  const extentCentre = extent.getCenter(new THREE.Vector3());
  const extentSize = Math.max(24, extent.getSize(new THREE.Vector3()).length());

  const target = extentCentre.clone();
  const orbit = { azimuth: 0.5, distance: 52, height: 25 };
  const projected = new THREE.Vector3();
  let beatIndex = -1;
  let beatTime = 0;
  let waiting = 0;
  let lastTick = performance.now();
  let still: HTMLCanvasElement | null = null;
  let ended = false;
  let ready = false;
  let steppedBack = 0;

  showCity();

  function showCity() {
    world.setAtmosphere('marylebone');
    hangHaze();
  }

  /** The haze moves back with the camera, or an upright screen would see nothing else. */
  function hangHaze() {
    steppedBack = stepBack(camera.aspect);
    city.seeFurther(steppedBack);
    const [from, to] = hazeRange;
    world.setBackdrop({ behind: sky, haze: new THREE.Color(haze), range: [from * steppedBack, to * steppedBack] });
  }

  function enter(index: number) {
    const previous = storyboard[beatIndex];
    beatIndex = index;
    beatTime = 0;
    const beat = storyboard[index];
    if (previous?.kind === 'leg') {
      route.draw(previous.leg, 1);
      detectives.place(previous.leg, 1);
    }
    const street = streets.get(beat);
    for (const s of streets.values()) s.set.group.visible = s === street;
    aerial.visible = !street;
    if (street) {
      world.setBackdrop(null);
      world.setAtmosphere(street.beat.landmark, timeOfYear(options.themeId));
    } else if (!previous || previous.kind === 'cutaway') showCity();
    onSuspect(null);
    onBeat(beat, index);
  }

  function aim(dt: number, goal: { target: THREE.Vector3; distance: number; height: number; spin: number }) {
    const pull = 1 - Math.exp(-dt * 2.3);
    target.lerp(goal.target, pull);
    orbit.distance += (goal.distance - orbit.distance) * pull;
    orbit.height += (goal.height - orbit.height) * pull;
    orbit.azimuth += goal.spin * dt;
    if (stepBack(camera.aspect) !== steppedBack) hangHaze();
    const reach = orbit.distance * steppedBack;
    camera.position.set(
      target.x + Math.sin(orbit.azimuth) * reach,
      orbit.height * Math.max(1, 1.05 / camera.aspect),
      target.z + Math.cos(orbit.azimuth) * reach
    );
    camera.lookAt(target);
  }

  function playLeg(beat: Extract<Beat, { kind: 'leg' }>, progress: number, dt: number, t: number) {
    const leg = story.legs[beat.leg];
    const run = ease(progress / FUGITIVE_RUN);
    const reply = THREE.MathUtils.clamp((progress - FUGITIVE_RUN * 0.7) / (1 - FUGITIVE_RUN * 0.7), 0, 1);
    route.draw(beat.leg, run);
    detectives.place(beat.leg, reply);
    detectives.flash(t, beat.closeCall ? 1 : 0);
    suspect.visible = true;
    route.curve(beat.leg).getPoint(run, suspect.position);

    const hunter = beat.closeCall && leg.hunter ? detectives.position(leg.hunter) : null;
    const focus = suspect.position.clone();
    const apart = hunter ? focus.distanceTo(hunter) : 0;
    if (hunter) focus.lerp(hunter, 0.5 * ease(progress * 2));
    aim(
      dt,
      hunter
        ? { target: focus, distance: Math.max(9.5, apart * 1.05), height: Math.max(6.2, apart * 0.7), spin: 0.2 }
        : { target: focus, distance: 21, height: 15, spin: 0.05 }
    );
  }

  function playStreet({ beat, fugitive, from, to, tilt }: StreetScene, t: number) {
    const { yaw, height = 1.7 } = landmarkStaging(beat.landmark, options.themeId).view;
    const progress = beatTime / beat.duration;
    fugitive.walk(beatTime);
    const { y } = fugitive.group.position;
    fugitive.group.position.lerpVectors(from, to, progress);
    fugitive.group.position.y += y;
    camera.position.set(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(-0.5 + progress * 1.1);
    camera.position.y = height;
    camera.rotation.set(tilt, yaw + (0.5 - progress) * 0.05, Math.sin(t * 0.9) * 0.004, 'YXZ');
    camera.updateMatrixWorld();
    projected.copy(fugitive.chest).add(fugitive.group.position).project(camera);
    onSuspect({ x: projected.x / 2 + 0.5, y: 0.5 - projected.y / 2 });
  }

  // The first mirror on a wet road compiles a shader on the spot, so one is made behind the curtain.
  const puddle = new THREE.Group();
  if (streets.size > 0) reflectsStreet(puddle, wetUniforms());
  scene.add(puddle);
  world.holdDetail(true);

  async function prepareStreets() {
    scene.remove(puddle);
    const sets = [...streets.values()].map(({ set }) => set.group);
    for (const set of sets) scene.add(set);
    await world.prepareHidden(sets);
    ready = true;
    world.holdDetail(false);
  }

  const stopTick = world.addTick((dt, t) => {
    if (beatIndex < 0) {
      // Compiling the sets stalls the first frames; hold the curtain until playback is smooth.
      const now = performance.now();
      const stall = now - lastTick;
      lastTick = now;
      waiting += stall;
      if (stall > SMOOTH_FRAME_MS && waiting < MAX_WAIT_MS) return;
      enter(0);
      void prepareStreets();
    }
    beatTime += dt;
    let beat = storyboard[beatIndex];
    while (beatTime >= beat.duration && beatIndex < storyboard.length - 1) {
      const overshoot = beatTime - beat.duration;
      // With cold shaders the title stays a little longer, so that no cut has to wait for its street.
      if (beatIndex === 0 && !ready && overshoot * 1000 < MAX_WAIT_MS) break;
      enter(beatIndex + 1);
      beatTime = Math.min(overshoot, dt);
      beat = storyboard[beatIndex];
    }
    const progress = Math.min(1, beatTime / beat.duration);

    const street = streets.get(beat);
    if (street) {
      street.set.tick(t, beatTime);
      playStreet(street, t);
      return;
    }
    city.tick(t);
    suspectGlow.material.size = 3.4 + Math.sin(t * 7) * 0.6;
    if (beat.kind === 'title') {
      const first = story.legs[0];
      const opening = first ? cityPosition(first.to) : extentCentre;
      aim(dt * 0.5, { target: opening, distance: 26, height: 17, spin: 0.09 });
    } else if (beat.kind === 'leg') {
      playLeg(beat, progress, dt, t);
    } else {
      detectives.flash(t, 0);
      aim(dt * 0.7, { target: extentCentre, distance: extentSize * 0.42, height: extentSize * 0.5, spin: 0.12 });
    }
  });

  function shoot() {
    const beat = storyboard[beatIndex];
    if (still || !beat || beat !== stillBeat || beatTime < beat.duration * 0.62) return;
    const frame = document.createElement('canvas');
    frame.width = STILL_SIZE.width;
    frame.height = STILL_SIZE.height;
    const scale = Math.max(frame.width / canvas.width, frame.height / canvas.height);
    const [w, h] = [canvas.width * scale, canvas.height * scale];
    frame.getContext('2d')?.drawImage(canvas, (frame.width - w) / 2, (frame.height - h) / 2, w, h);
    still = frame;
  }

  // Runs after the world's own frame callback, while the drawing buffer still holds the picture.
  let raf = requestAnimationFrame(function afterRender() {
    raf = requestAnimationFrame(afterRender);
    shoot();
    if (ended || beatIndex < storyboard.length - 1 || beatTime < storyboard[beatIndex].duration) return;
    ended = true;
    onEnd();
  });

  return {
    still: () => still,
    dispose: () => {
      cancelAnimationFrame(raf);
      stopTick();
      for (const { set, fugitive } of streets.values()) {
        fugitive.dispose();
        set.dispose();
      }
      city.dispose();
      sky.dispose();
      glow.dispose();
      world.destroy();
    },
  };
}

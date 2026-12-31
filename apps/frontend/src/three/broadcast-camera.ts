import { Role } from '@yard/shared-utils';
import * as THREE from 'three';
import type { Shot } from '../broadcast/coverage';
import { cityLook, loadCity } from './film-cities';
import { buildNightCity } from './night-city';
import { cityPosition } from './night-scale';
import { billboard, glowTexture } from './night-sky';
import { createWorld } from './world';

function beacon(color: string, glow: THREE.Texture) {
  const group = new THREE.Group();
  const light = billboard(glow, 4.8, new THREE.Color(color).multiplyScalar(2), true);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false })
  );
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.87, 1, 48),
    new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(light, core, ring);
  return { group, ring };
}

export async function prepareCity(theme: string) {
  await loadCity(theme);
  return cityLook(theme);
}

export function broadcastCamera(
  canvas: HTMLCanvasElement,
  look: ReturnType<typeof cityLook>,
  colors: Record<string, string>
) {
  const world = createWorld(canvas, { quality: 'low', reflections: false });
  const { scene, camera } = world;
  const { haze, hazeRange } = look.paint;
  const sky = look.sky();
  const glow = glowTexture();
  const city = buildNightCity(look, false);
  world.setAtmosphere('marylebone');
  city.seeFurther(1.7);
  world.setBackdrop({ behind: sky, haze: new THREE.Color(haze), range: [hazeRange[0] * 1.7, hazeRange[1] * 1.7] });
  scene.add(city.group);
  const pins = new Map(Object.values(Role).map((role) => [role, beacon(colors[role], glow)]));
  for (const { group } of pins.values()) scene.add(group);
  const path = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({
      color: 0xffdc87,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      opacity: 0.92,
    })
  );
  scene.add(path);

  let shot: Shot = { pins: [], focus: null, replay: false };
  let overhead = false;
  let reduced = false;
  let elapsed = 0;
  let arc: THREE.QuadraticBezierCurve3 | null = null;
  const target = new THREE.Vector3();
  const aim = new THREE.Vector3();
  const eye = new THREE.Vector3();

  function show(next: Shot, top: boolean, still: boolean) {
    overhead = top;
    reduced = still;
    if (shot === next) return;
    shot = next;
    elapsed = 0;
    arc = null;
    path.visible = false;
    for (const { group } of pins.values()) group.visible = false;
    for (const { role, node } of shot.pins) {
      const pin = pins.get(role);
      if (!pin) continue;
      pin.group.visible = true;
      pin.group.position.copy(cityPosition(node, 2));
    }
    const focus = shot.focus;
    if (!focus || focus.role === 'culprit' || focus.from === null || focus.from === focus.node) return;
    const a = cityPosition(focus.from, 2);
    const b = cityPosition(focus.node, 2);
    const peak = a.clone().lerp(b, 0.5);
    peak.y += Math.min(5, a.distanceTo(b) * 0.3);
    arc = new THREE.QuadraticBezierCurve3(a, peak, b);
    path.geometry.dispose();
    path.geometry = new THREE.TubeGeometry(arc, 64, 0.085, 5, false);
    path.visible = true;
  }

  const stop = world.addTick((dt, t) => {
    elapsed += dt;
    city.tick(reduced ? 0 : t);
    const { focus, replay } = shot;
    const active = focus && pins.get(focus.role);
    const time = elapsed / (replay ? 2 : 1);
    const progress = reduced || overhead ? 1 : THREE.MathUtils.smoothstep(time, 0, 1.85);
    if (arc && active) {
      arc.getPoint(progress, active.group.position);
      path.geometry.setDrawRange(0, Math.floor(64 * progress) * 30);
    }
    for (const pin of pins.values()) {
      const pulse = reduced ? 0 : (time * 0.66) % 1;
      pin.group.scale.setScalar(overhead ? Math.min(7, 2.1 / Math.min(1, camera.aspect)) : 1);
      pin.ring.scale.setScalar(pin === active ? 1 + pulse * 1.5 : 0.7);
      pin.ring.material.opacity = pin === active ? 1 - 0.85 * pulse : 0.75;
    }
    // A hidden ticket always cuts to the same neutral city panorama.
    const wide = overhead || !active;
    if (wide) target.set(0, 0, 0);
    else target.copy(active.group.position);
    const angle = overhead || reduced ? 0 : (replay ? -0.86 : 0.44) + time * (wide ? 0.043 : 0.13);
    const pull = 1 - THREE.MathUtils.smoothstep(time, 0, 2.8);
    const radius = wide ? 54 : 13 + (reduced ? 0 : 9 * pull);
    if (overhead) eye.set(0, Math.max(91, 95 / camera.aspect), 13.01);
    else
      eye.set(radius * Math.sin(angle), wide ? 32 : reduced ? 14 : 8 + 10 * pull, radius * Math.cos(angle)).add(target);
    aim.copy(target);
    // Leave room for the lower third.
    aim.y -= wide ? 8 : 2;
    if (overhead) aim.z = 13;
    camera.position.copy(eye);
    camera.lookAt(aim);
  });
  return {
    show,
    dispose() {
      stop();
      scene.remove(city.group);
      city.dispose();
      glow.dispose();
      sky.dispose();
      world.destroy();
    },
  };
}

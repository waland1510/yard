// First-person TOUCH controls — the phone counterpart to the pointer-lock controls
// (controls.ts). Pointer lock is unavailable on iOS/Android, so instead:
//   - one-finger drag rotates the camera (yaw around world Y, pitch clamped)
//   - a tap (negligible movement, short duration) picks the vehicle under the finger
//     via a raycast from the tap's NDC position and fires onVehicleClick
//   - the vehicle under a resting finger, or else the one nearest the middle of the view,
//     is lit up like the one in the crosshair on a desktop
//
// It implements the SAME PovControls interface as the mouse controls so the rest of the
// FPV pipeline (game.tsx, ride.ts) is agnostic to which one is mounted. There is no
// pointer-lock concept here, so `isPointerLocked()` always returns false; game.tsx gates
// the touch HUD on its own "engaged" state instead.

import * as THREE from 'three';
import { EASY_FEEL } from '../core/walking-feel';
import { createZoom, EYE_HEIGHT, Gaze, type PovControls, type PovControlsOpts } from './controls';
import type { Standing } from './step-out';
import { createStroll, type Stroll } from './stroll';
import { isInside } from './vehicle-kit';
import { createVehiclePicker } from './vehicle-picker';
import type { VehicleHandle } from './vehicles';

// Radians of rotation per pixel dragged. Coarser than the mouse value (a touch swipe is
// a deliberate, larger gesture) — ~200px sweeps roughly a right angle.
const TOUCH_SENSITIVITY = 0.005;
// A touch that moves less than this (px) and ends quickly is treated as a tap, not a drag.
const TAP_MOVE_THRESHOLD = 12;
const TAP_TIME_LIMIT = 450;
// How far off centre, in radians, a vehicle still counts as the one being looked at.
const LOOK_REACH = 0.24;

export type TouchControls = PovControls & Pick<Stroll, 'steer' | 'jump' | 'crouch'>;

export function createTouchControls({
  canvas,
  camera,
  getVehicles,
  onVehicleClick,
  onHoverChange,
  addTick,
  getFooting,
  getCompany,
  getFeel = () => EASY_FEEL,
  onFootfall,
  isCovered = () => false,
}: PovControlsOpts): TouchControls {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gaze = new Gaze(camera);
  let enabled = true;
  const stroll = createStroll({
    eye: gaze.eye,
    getFooting,
    getCompany,
    getState: () => {
      if (isCovered()) return 'away';
      if (!enabled) return 'riding';
      return gaze.aboard ? 'aboard' : 'walking';
    },
    turnBy: (angle) => gaze.turnBy(angle),
    onWalked: (metres) => gaze.level(metres),
    isSteady: () => still || !getFeel().bobbing,
    onFootfall,
  });

  function standAt(standing: Standing) {
    gaze.standAt(standing);
    stroll.restart();
  }

  function resetView(yaw = 0, pitch = 0, height = EYE_HEIGHT) {
    standAt({ position: new THREE.Vector3(0, height, 0), yaw, pitch });
  }

  resetView();
  const openView = createZoom({ camera, getFeel, haste: stroll.haste, still });

  const picker = createVehiclePicker(camera, getVehicles);
  const point = new THREE.Vector2();
  let hovered: VehicleHandle | null = null;
  let pressed: VehicleHandle | null = null;

  // Active single-touch gesture tracking.
  let activeId: number | null = null;
  let lastX = 0;
  let lastY = 0;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let movedDistance = 0;

  function pickAt(clientX: number, clientY: number): VehicleHandle | null {
    const rect = canvas.getBoundingClientRect();
    point.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    return picker.at(point);
  }

  function setHover(v: VehicleHandle | null) {
    const changed = hovered !== v;
    if (changed) hovered?.setHover(false);
    hovered = v;
    hovered?.setHover(true, isInside(hovered, camera.position));
    if (changed) onHoverChange(v);
  }

  function onTouchStart(e: TouchEvent) {
    if (!enabled) return;
    // No touchend comes here from an element that has left the page, so `activeId` may be stale.
    if (activeId !== null && findActive(e.touches)) return;
    const t = e.changedTouches[0];
    activeId = t.identifier;
    lastX = startX = t.clientX;
    lastY = startY = t.clientY;
    startTime = e.timeStamp;
    movedDistance = 0;
    pressed = e.target === canvas ? pickAt(t.clientX, t.clientY) : null;
  }

  function findActive(list: TouchList): Touch | null {
    for (let i = 0; i < list.length; i++) {
      if (list[i].identifier === activeId) return list[i];
    }
    return null;
  }

  function onTouchMove(e: TouchEvent) {
    if (!enabled || activeId === null) return;
    const t = findActive(e.changedTouches);
    if (!t) return;
    // Prevent the page from scrolling/refreshing under the drag.
    if (e.cancelable) e.preventDefault();
    const dx = t.clientX - lastX;
    const dy = t.clientY - lastY;
    lastX = t.clientX;
    lastY = t.clientY;
    movedDistance += Math.hypot(dx, dy);
    if (movedDistance >= TAP_MOVE_THRESHOLD) pressed = null;
    const { sensitivity, inverted } = getFeel();
    const share = TOUCH_SENSITIVITY * sensitivity;
    gaze.turnBy(-dx * share, -dy * share * (inverted ? -1 : 1));
    gaze.settle(stroll.sway);
  }

  function onTouchEnd(e: TouchEvent) {
    if (activeId === null) return;
    const t = findActive(e.changedTouches);
    if (!t) return;
    const duration = e.timeStamp - startTime;
    const totalMove = Math.hypot(t.clientX - startX, t.clientY - startY);
    const wasTap =
      enabled && movedDistance < TAP_MOVE_THRESHOLD && totalMove < TAP_MOVE_THRESHOLD && duration < TAP_TIME_LIMIT;
    activeId = null;
    pressed = null;
    if (wasTap && e.target === canvas) {
      const v = pickAt(t.clientX, t.clientY);
      if (v) onVehicleClick(v);
    }
  }

  function onTouchCancel() {
    activeId = null;
    pressed = null;
  }

  const tickOff = addTick((dt) => {
    stroll.tick(dt, gaze.yaw);
    openView(dt);
    if (!enabled) return;
    gaze.settle(stroll.sway);
    setHover(pressed ?? picker.ahead(LOOK_REACH));
  });

  // `passive: false` on touchmove so preventDefault() can suppress page scroll.
  canvas.addEventListener('touchstart', onTouchStart, { passive: true });
  canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  canvas.addEventListener('touchend', onTouchEnd, { passive: true });
  canvas.addEventListener('touchcancel', onTouchCancel, { passive: true });

  // Labels lie over the canvas, so a drag that starts on one never reaches the listeners above.
  const onNames = (handle: (e: TouchEvent) => void) => (e: TouchEvent) => {
    if (e.target instanceof Element && e.target.closest('.vehicle-label')) handle(e);
  };
  const overNames = [
    ['touchstart', onNames(onTouchStart)],
    ['touchmove', onNames(onTouchMove)],
    ['touchend', onNames(onTouchEnd)],
    ['touchcancel', onNames(onTouchCancel)],
  ] as const;
  for (const [type, handle] of overNames) window.addEventListener(type, handle, { passive: true });

  return {
    enable: () => {
      enabled = true;
    },
    disable: () => {
      enabled = false;
      activeId = null;
      pressed = null;
      setHover(null);
    },
    resetView,
    standAt,
    goAboard: (carrier) => {
      const shift = gaze.goAboard(carrier);
      if (shift) stroll.shift(shift);
      else stroll.restart();
    },
    turnBy: (yaw, pitch) => gaze.turnBy(yaw, pitch),
    steer: stroll.steer,
    jump: stroll.jump,
    crouch: stroll.crouch,
    // No pointer lock on touch.
    isPointerLocked: () => false,
    detach: () => {
      tickOff();
      stroll.detach();
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('touchcancel', onTouchCancel);
      for (const [type, handle] of overNames) window.removeEventListener(type, handle);
    },
  };
}

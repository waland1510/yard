import * as THREE from 'three';
import { EASY_FEEL, type Feel } from '../core/walking-feel';
import type { Footing } from './footing';
import type { Standing } from './step-out';
import { createStroll, type Footfall, type Shift, type Sway } from './stroll';
import type { Company } from './throng';
import { isInside } from './vehicle-kit';
import { createVehiclePicker } from './vehicle-picker';
import type { VehicleHandle } from './vehicles';

export interface PovControlsOpts {
  canvas: HTMLCanvasElement;
  camera: THREE.PerspectiveCamera;
  getVehicles: () => readonly VehicleHandle[];
  onVehicleClick: (v: VehicleHandle) => void;
  onHoverChange: (v: VehicleHandle | null) => void;
  /** Per-frame hook registration — used to drive the screen-center hover ray. */
  addTick: (fn: (dt: number) => void) => () => void;
  getFooting: () => Footing | null;
  getCompany?: () => Pick<Company, 'clear'> | null;
  getFeel?: () => Feel;
  onUse?: (seen: VehicleHandle | null) => void;
  onFootfall?: (kind: Footfall, force: number) => void;
  onTorch?: () => void;
  isCovered?: () => boolean;
}

export interface PovControls {
  enable: () => void;
  /** Must leave the mouse locked: asking for it again would take another click. */
  disable: () => void;
  detach: () => void;
  /** Re-park the camera at eye height facing `yaw` radians around world Y (0 = north,
   *  -PI/2 = east). Called on node change / after a ride completes. Does not
   *  auto-request pointer lock — the caller owns lock acquisition via user-gesture
   *  handlers. */
  resetView: (yaw?: number, pitch?: number, height?: number) => void;
  standAt: (standing: Standing) => void;
  goAboard: (carrier: THREE.Object3D | null) => void;
  turnBy: (yaw: number, pitch?: number) => void;
  /** True while document.pointerLockElement === canvas. The game.tsx
   *  pointerlockchange listener mirrors this into React state. */
  isPointerLocked: () => boolean;
}

const MOUSE_SENSITIVITY = 0.0022;
const PITCH_LIMIT = Math.PI / 2 - 0.05;
export const EYE_HEIGHT = 1.7;
const RIGHT_BUTTON = 2;
const CLOSER = { key: 'KeyZ', view: 24, pace: 11 };
const RUSH = 7;
const LEVELS = { share: 0.55, unless: 0.06 };

export class Gaze {
  readonly eye = new THREE.Vector3(0, EYE_HEIGHT, 0);
  yaw = 0;
  pitch = 0;
  private carrier: THREE.Object3D | null = null;
  private tilted: number | null = null;
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly turn = new THREE.Quaternion();
  private readonly lean = new THREE.Vector3();

  constructor(private readonly camera: THREE.PerspectiveCamera) {}

  get aboard() {
    return this.carrier !== null;
  }

  turnBy(yaw: number, pitch = 0) {
    this.yaw += yaw;
    this.pitch = THREE.MathUtils.clamp(this.pitch + pitch, -PITCH_LIMIT, PITCH_LIMIT);
    if (this.tilted === null) return;
    this.tilted += Math.abs(pitch);
    if (this.tilted > LEVELS.unless) this.tilted = null;
  }

  level(metres: number) {
    if (this.tilted === null) return;
    this.pitch *= Math.exp(-LEVELS.share * metres);
    if (Math.abs(this.pitch) > 0.001) return;
    this.pitch = 0;
    this.tilted = null;
  }

  settle(sway?: Sway) {
    const { camera, eye, carrier, lean } = this;
    lean.set(0, 0, 0);
    if (sway) lean.copy(sway.lean);
    camera.position.copy(eye).add(lean);
    if (sway) {
      camera.position.x += Math.cos(this.yaw) * sway.side;
      camera.position.z -= Math.sin(this.yaw) * sway.side;
      camera.position.y += sway.up;
    }
    camera.quaternion.setFromEuler(this.euler.set(this.pitch, this.yaw, 0));
    if (!carrier) return;
    carrier.updateWorldMatrix(true, false);
    camera.position.applyMatrix4(carrier.matrixWorld);
    camera.quaternion.premultiply(carrier.getWorldQuaternion(this.turn));
  }

  standAt({ position, yaw, pitch }: Standing) {
    this.carrier = null;
    this.eye.copy(position);
    this.yaw = yaw;
    this.pitch = pitch;
    this.tilted = pitch ? 0 : null;
    this.settle();
  }

  goAboard(carrier: THREE.Object3D | null): Shift | null {
    const { camera } = this;
    const turn = this.carrier?.getWorldQuaternion(new THREE.Quaternion()) ?? new THREE.Quaternion();
    const before = this.eye.y;
    const inTheWorld = (point: THREE.Vector3) => this.carrier?.localToWorld(point) ?? point;
    const head = inTheWorld(this.eye.clone().add(this.lean));
    // ride.ts and boarding.ts move the camera without `eye`, so the two may be apart here.
    const { x, y, z } = head.sub(camera.position);
    const walked = Math.hypot(x, z) < 0.05 && Math.abs(y) < 0.1;
    this.eye.copy(walked ? inTheWorld(this.eye.clone()) : camera.position);
    this.turn.copy(camera.quaternion);
    if (carrier) {
      carrier.updateWorldMatrix(true, false);
      carrier.worldToLocal(this.eye);
      const back = carrier.getWorldQuaternion(new THREE.Quaternion()).invert();
      this.turn.premultiply(back);
      turn.premultiply(back);
    }
    this.euler.setFromQuaternion(this.turn);
    this.yaw = this.euler.y;
    this.pitch = THREE.MathUtils.clamp(this.euler.x, -PITCH_LIMIT, PITCH_LIMIT);
    this.carrier = carrier;
    return walked ? { higher: this.eye.y - before, turn } : null;
  }
}

interface ZoomOptions {
  camera: THREE.PerspectiveCamera;
  getFeel: () => Feel;
  haste: () => number;
  still: boolean;
}

export function createZoom({ camera, getFeel, haste, still }: ZoomOptions) {
  return (dt: number, closer = false) => {
    const goal = closer ? CLOSER.view : getFeel().view + (still ? 0 : haste() * RUSH);
    const next = camera.fov + (goal - camera.fov) * (still ? 1 : 1 - Math.exp(-CLOSER.pace * dt));
    const view = Math.abs(next - goal) < 0.02 ? goal : next;
    if (view === camera.fov) return;
    camera.fov = view;
    camera.updateProjectionMatrix();
  };
}

export function createPovControls({
  canvas,
  camera,
  getVehicles,
  onVehicleClick,
  onHoverChange,
  addTick,
  getFooting,
  getCompany,
  getFeel = () => EASY_FEEL,
  onUse = (seen) => seen && onVehicleClick(seen),
  onFootfall,
  onTorch,
  isCovered = () => false,
}: PovControlsOpts): PovControls {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gaze = new Gaze(camera);
  let enabled = true;
  let lookingCloser = false;

  const isLocked = () => document.pointerLockElement === canvas;
  const isInHand = () => enabled && isLocked() && !isCovered();
  const stroll = createStroll({
    eye: gaze.eye,
    getFooting,
    getCompany,
    getState: () => {
      if (!isLocked() || isCovered()) return 'away';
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

  let hovered: VehicleHandle | null = null;
  const picker = createVehiclePicker(camera, getVehicles);

  function setHover(v: VehicleHandle | null) {
    const changed = hovered !== v;
    if (changed) hovered?.setHover(false);
    hovered = v;
    hovered?.setHover(true, isInside(hovered, camera.position));
    if (changed) onHoverChange(v);
  }

  const reach = () => camera.fov / EASY_FEEL.view;

  function onPointerMove(e: PointerEvent) {
    if (!isInHand()) return;
    const { sensitivity, inverted } = getFeel();
    const share = MOUSE_SENSITIVITY * sensitivity * Math.min(1, reach());
    gaze.turnBy(-e.movementX * share, -e.movementY * share * (inverted ? -1 : 1));
    gaze.settle(stroll.sway);
  }

  function onClick() {
    if (!enabled) return;
    if (!isLocked()) {
      // First click engages pointer lock. requestPointerLock() must be invoked
      // synchronously from a user gesture handler — that's why we do it here
      // rather than via a React effect.
      canvas.requestPointerLock();
      return;
    }
    // Already locked: this click is a vehicle pick from the screen center.
    const v = picker.ahead();
    if (v) onVehicleClick(v);
  }

  function onButton(event: MouseEvent) {
    if (event.button === RIGHT_BUTTON) lookingCloser = event.type === 'mousedown' && isLocked();
  }
  const onMenu = (event: Event) => {
    if (isLocked()) event.preventDefault();
  };

  function onKey(event: KeyboardEvent) {
    const { code } = event;
    if ((code === CLOSER.key || code.startsWith('Meta')) && event.type === 'keyup') lookingCloser = false;
    if (event.type === 'keyup' || !isInHand()) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented || event.repeat) return;
    if (code === CLOSER.key) lookingCloser = true;
    else if (code === 'KeyE') onUse(picker.ahead());
    else if (code === 'KeyF') onTorch?.();
    else return;
    event.preventDefault();
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('contextmenu', onMenu);
  window.addEventListener('mousedown', onButton);
  window.addEventListener('mouseup', onButton);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);

  // Per-frame: keep the hover state in sync with where the camera is pointing.
  // When pointer lock is released we clear hover so the HUD doesn't keep
  // highlighting a vehicle the player has stopped looking at.
  const tickOff = addTick((dt) => {
    stroll.tick(dt, gaze.yaw);
    lookingCloser &&= isLocked();
    openView(dt, lookingCloser && isInHand());
    if (!enabled) return;
    gaze.settle(stroll.sway);
    setHover(isInHand() ? picker.ahead() : null);
  });

  return {
    enable: () => {
      enabled = true;
    },
    disable: () => {
      enabled = false;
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
    isPointerLocked: isLocked,
    detach: () => {
      tickOff();
      stroll.detach();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('contextmenu', onMenu);
      window.removeEventListener('mousedown', onButton);
      window.removeEventListener('mouseup', onButton);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      if (isLocked()) document.exitPointerLock();
    },
  };
}

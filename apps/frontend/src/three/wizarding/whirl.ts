import * as THREE from 'three';
import { eachFrame } from '../in-turns';
import type { NextStop, RideStage } from '../ride-stage';
import { createRoomFooting } from '../room-footing';
import { block, type VehicleHandle } from '../vehicle-kit';
import { type AllRound, photograph } from './whirl-picture';
import { createShell, type Look, type Shell, type Skin, type Uniforms } from './whirl-shell';

const EYE = 1.7;
const FOOTHOLD = block(-0.2, -0.2, -0.2, 0.2, 0, 0.2);
const CALM = { leave: 0.9, pass: 0.9, arrive: 0.9 };
const CALM_PACE = 0.12;
const PICTURE = { sharp: 1024, plain: 512 };

export type Part = 'leave' | 'pass' | 'arrive';
type Act = (seconds: number, dt: number) => void;

export interface Cast {
  common: Shell['common'];
  own: Uniforms;
  setSolid: Shell['setSolid'];
  /** Goes with the player. Over the effect one sees only what is `transparent` and has a higher `renderOrder`. */
  set: THREE.Object3D;
  skins: Readonly<Record<string, Skin>>;
  fine: boolean;
  /** In the frame of `set`. Not to be asked while one joins: the camera follows a frame later. */
  look: () => THREE.Vector3;
  /** `metres` count upwards: it takes less than 0 to sink. */
  sink: (metres: number) => void;
}

export interface Play extends Record<Part, Act> {
  mayArrive?: () => boolean;
}

const FRAMES_TO_AIM = 3;

export function stillPicture(aim: () => void = () => undefined): Play {
  let frames = 0;
  return {
    leave: () => undefined,
    pass() {
      frames += 1;
      if (frames <= FRAMES_TO_AIM) aim();
    },
    arrive: () => undefined,
  };
}

export interface Whirl extends Look {
  /** At least: `pass` goes on until the next street is built. */
  seconds: Record<Part, number>;
  /** Seconds into `leave`: the effect is hidden until then, and the clock waits there until the picture is ready. */
  bends: number;
  cue?: number;
  notInPicture?: (part: THREE.Object3D) => boolean;
  /** With reduced motion only `pass` is ever called, so the uniforms have to start out right for it. */
  play: (cast: Cast, uniforms: Uniforms) => Play;
  /** Where one looks on arrival, in the frame of the vehicle. */
  facing: THREE.Vector3;
  join?: (
    vehicle: VehicleHandle,
    coming: boolean,
    cast: Cast
  ) => {
    /** On arrival the seconds count from `cue`: before it they are less than 0. */
    stir: (part: Part, seconds: number, dt: number) => void;
    end: () => void;
  };
}

export async function whirl(stage: RideStage, design: Whirl): Promise<void> {
  const { vehicle, world, signal, setPhase } = stage;
  const { camera, scene, renderer } = world;
  const calm = !renderer || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = (renderer?.getRenderTarget()?.samples ?? 0) > 0;
  const seconds = calm ? CALM : design.seconds;

  const uniforms = design.uniforms();
  const shell = createShell(design.glsl, uniforms, calm);
  const { common } = shell;
  const set = new THREE.Group();
  set.name = 'whirl';
  shell.mesh.visible = false;
  set.add(shell.mesh);
  const carrier = new THREE.Object3D();
  carrier.name = 'whirled';
  carrier.add(set);
  const pictures: AllRound[] = [];
  let ground = 0;

  const inside = (point: THREE.Vector3) => carrier.worldToLocal(point);
  const look = () => {
    const turn = carrier.getWorldQuaternion(new THREE.Quaternion()).invert();
    return camera.getWorldDirection(new THREE.Vector3()).applyQuaternion(turn);
  };
  const eyes = () => camera.getWorldPosition(new THREE.Vector3());
  const cast: Cast = {
    common,
    own: uniforms,
    setSolid: shell.setSolid,
    set,
    skins: design.skins?.({ ...common, ...uniforms }, fine) ?? {},
    fine,
    look,
    sink(metres) {
      carrier.position.y = ground + metres;
    },
  };
  const play = design.play(cast, uniforms);
  const join = calm ? undefined : design.join;

  function pictureOf(slot: 'before' | 'after', eye: THREE.Vector3): AllRound | null {
    const { x, z } = carrier.getWorldDirection(new THREE.Vector3());
    const across = Math.hypot(x, z) || 1;
    common[slot === 'before' ? 'turnBefore' : 'turnAfter'].value.set(z / across, x / across);
    if (calm) return null;
    const picture = photograph(renderer, scene, carrier.localToWorld(eye), fine ? PICTURE.sharp : PICTURE.plain);
    pictures.push(picture);
    common[slot].value = picture.texture;
    return picture;
  }

  function expose(picture: AllRound | null, { group }: VehicleHandle): boolean {
    if (!picture) return true;
    const hidden: THREE.Object3D[] = [set];
    group.traverse((part) => {
      if (part.visible && design.notInPicture?.(part)) hidden.push(part);
    });
    for (const part of hidden) part.visible = false;
    try {
      return picture.take();
    } finally {
      for (const part of hidden) part.visible = true;
    }
  }

  function run(act: Act, done: (seconds: number) => boolean, hold = () => Number.POSITIVE_INFINITY): Promise<void> {
    let clock = 0;
    return eachFrame(signal, (elapsed) => {
      const dt = calm ? elapsed * CALM_PACE : elapsed;
      clock = Math.max(clock, Math.min(clock + elapsed, hold()));
      common.time.value += dt;
      if (calm) play.pass(clock, dt);
      act(clock, dt);
      return done(clock);
    });
  }
  function fadeTo(share: number) {
    common.level.value = THREE.MathUtils.smoothstep(share, 0, 1);
    shell.setSolid(share >= 1);
  }

  let company: ReturnType<NonNullable<Whirl['join']>> | undefined;
  try {
    const { x, y, z } = vehicle.group.worldToLocal(eyes());
    ground = y - EYE;
    carrier.position.set(x, ground, z);
    vehicle.group.add(carrier);
    company = join?.(vehicle, false, cast);
    stage.walkIn(carrier, createRoomFooting([FOOTHOLD]));
    setPhase('riding');

    const old = pictureOf('before', new THREE.Vector3(0, EYE, 0));
    let whole = false;
    await run(
      (t, dt) => {
        whole ||= expose(old, vehicle);
        if (calm) fadeTo(t / seconds.leave);
        else play.leave(t, dt);
        shell.mesh.visible = calm || t >= design.bends;
        company?.stir('leave', t, dt);
      },
      (t) => t >= seconds.leave,
      () => (whole ? Number.POSITIVE_INFINITY : design.bends)
    );
    if (signal.aborted) return;

    let stop: NextStop | null = null;
    let failed = false;
    const changing = stage.changeStreets();
    changing.then(
      (next) => {
        stop = next;
      },
      () => {
        failed = true;
      }
    );
    let passed = 0;
    const pass: Act = (_t, dt) => {
      passed += dt;
      if (!calm) play.pass(passed, dt);
      company?.stir('pass', passed, dt);
    };
    await run(pass, (t) => failed || (stop !== null && t >= seconds.pass));
    if (signal.aborted) return;
    const { back, reveal } = await changing;
    if (!back) {
      reveal();
      return;
    }

    company?.end();
    company = undefined;
    const eye = inside(eyes());
    ground = standIn(back, carrier, eye, look(), design.facing);
    reveal();
    company = join?.(back, true, cast);
    const fresh = pictureOf('after', eye.setY(EYE));
    await run(pass, () => expose(fresh, back));
    if (!calm) await run(pass, () => play.mayArrive?.() ?? true);
    if (signal.aborted) return;

    let heard = false;
    await run(
      (t, dt) => {
        if (!heard && (calm || t >= (design.cue ?? 0))) {
          heard = true;
          setPhase('arriving');
        }
        if (calm) fadeTo(1 - t / seconds.arrive);
        else play.arrive(t, dt);
        company?.stir('arrive', t - (design.cue ?? 0), dt);
      },
      (t) => t >= seconds.arrive
    );
    if (!signal.aborted) setPhase('alighting');
  } finally {
    company?.end();
    carrier.position.y = ground;
    set.removeFromParent();
    set.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      part.geometry.dispose();
      part.material.dispose();
    });
    for (const { material } of Object.values(cast.skins)) material.dispose();
    for (const picture of pictures) picture.dispose();
  }
}

/** Nobody notices the turn, as long as everything in sight hangs on `carrier`. */
function standIn(
  { entrance, group }: VehicleHandle,
  carrier: THREE.Object3D,
  eye: THREE.Vector3,
  look: THREE.Vector3,
  facing: THREE.Vector3
): number {
  const [spot] = entrance?.inside(new THREE.Vector3(0, EYE, 0)).slice(-1) ?? [];
  const { x, y, z } = spot ?? new THREE.Vector3(0, EYE, 0);
  const turn = Math.atan2(facing.x, facing.z) - Math.atan2(look.x, look.z);
  const off = eye.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, turn);
  carrier.rotation.set(0, turn, 0);
  carrier.position.set(x - off.x, y - EYE, z - off.z);
  group.add(carrier);
  return carrier.position.y;
}

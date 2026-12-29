import * as THREE from 'three';
import { DIRECTION_FORWARD, type Direction } from './intersection';
import { markRestless } from './mesh-flags';

export interface PoliceLights {
  /** Bring the lights up the road from `from`; 0 sends them away. */
  aim: (from: Direction, level: number) => void;
  /** `spin` slows the turning beams without slowing their arrival. */
  tick: (dt: number, spin: number, daylight?: number) => void;
  dispose: () => void;
}

const BEAM_CANDELA = 560;
const BY_DAY = 0.1;
const BEAM_REACH = 70;
const FAR = 64;
const NEAR = 21;
/** They have no car to stand on, and whoever came nearer would walk or ride right through them. */
const BACKS_OFF = 17;
/** Two beams at this rate cross any wall under twice a second, well below what can trigger seizures. */
const TURNS_PER_SECOND = 0.8;
const ARRIVE_PER_SECOND = 0.55;

function glowTexture(colour: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.18, colour);
    glow.addColorStop(0.5, `${colour}59`);
    glow.addColorStop(1, `${colour}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
}

/**
 * Twin lights turning at the end of a road. Create them before the street is first drawn and keep
 * them: changing how many lights a scene has makes Three.js rebuild every shader in it.
 */
export function createPoliceLights(scene: THREE.Scene, beam = '#377aff', flare = beam): PoliceLights {
  const car = new THREE.Group();
  markRestless(car);
  const texture = glowTexture(beam);
  const eye = new THREE.Vector3();
  const beams = [0, Math.PI].map((phase) => {
    const light = new THREE.SpotLight(phase ? flare : beam, 0, BEAM_REACH, 0.5, 0.7, 1.1);
    light.position.y = 1.7;
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: texture, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })
    );
    glow.position.set(phase ? 0.55 : -0.55, 1.7, 0);
    glow.frustumCulled = false;
    glow.onBeforeRender = (_renderer, _scene, camera) => eye.setFromMatrixPosition(camera.matrixWorld);
    car.add(light, light.target, glow);
    return { light, glow, phase };
  });
  scene.add(car);

  let wanted = 0;
  let level = 0;
  let angle = 0;
  let distance = FAR;
  let road = DIRECTION_FORWARD.north;

  return {
    aim: (from, next) => {
      const arm = DIRECTION_FORWARD[from];
      if (arm !== road || level < 0.02) distance = FAR;
      road = arm;
      wanted = next;
    },
    tick: (dt, spin, daylight = 0) => {
      const near = 1 - Math.exp(-dt * ARRIVE_PER_SECOND);
      level += (wanted - level) * (1 - Math.exp(-dt * 1.6));
      distance += ((wanted > 0 ? NEAR : FAR) - distance) * near;
      angle += dt * spin * TURNS_PER_SECOND * Math.PI * 2;
      const here = level > 0.01;
      car.position.copy(road).multiplyScalar(Math.max(distance, eye.dot(road) + BACKS_OFF));
      car.rotation.y = Math.atan2(road.x, road.z);
      const home = Math.atan2(-road.x, -road.z) - car.rotation.y;
      for (const { light, glow, phase } of beams) {
        const turn = angle + phase;
        light.target.position.set(Math.sin(turn) * 10, 3.4, Math.cos(turn) * 10);
        light.intensity = here ? BEAM_CANDELA * level * THREE.MathUtils.lerp(1, BY_DAY, daylight) : 0;
        const facing = Math.max(0, Math.cos(turn - home)) ** 6;
        glow.visible = here;
        glow.material.opacity = level * (0.12 + 0.88 * facing);
        glow.scale.setScalar(1.2 + facing * 4.2);
      }
    },
    dispose: () => {
      scene.remove(car);
      for (const { light, glow } of beams) {
        light.dispose();
        glow.material.dispose();
      }
      texture.dispose();
    },
  };
}

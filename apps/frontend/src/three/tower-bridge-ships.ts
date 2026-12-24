import * as THREE from 'three';
import { LIFT_PERIOD, STEAMER_CROSSING } from '../core/bridge-timing';
import { markRestless } from './mesh-flags';
import { type MonumentLook, raiseMonument } from './monument';
import { noise } from './night-shaders';
import { makeRng } from './rng';
import { StreetKit } from './street-kit';
import { cruiser, paddler } from './thames-boats';

export const BRIDGE_DEPTH = 52;
export const HALF_GAP = 8.45;
export const DECK = 6.3;
export const RIVER_LEVEL = 0.046;
export const OPEN_ANGLE = 1.16;

export function liftAngle(seconds: number) {
  const t = seconds % LIFT_PERIOD;
  const rise = THREE.MathUtils.smootherstep(t, 0.65, 5.8);
  const fall = THREE.MathUtils.smootherstep(t, 11.6, 17.5);
  return (rise - fall) * OPEN_ANGLE;
}

// A straight run between the piers followed by a constant-radius turn to starboard.
// Continue off camera before wrapping, with the stern clear of both bascules.
export function shipCourse(seconds: number, steamer: boolean, out: THREE.Vector4) {
  if (!steamer) {
    const t = (seconds + 15) % LIFT_PERIOD;
    return out.set((t - 19) * 5.4, 38.5, Math.PI / 2, 1);
  }
  const t = ((seconds + 5) % LIFT_PERIOD) - 5;
  const travel = (t - STEAMER_CROSSING) * 4;
  const radius = 10.5;
  const turn = Math.max(0, travel - 10);
  const angle = Math.min(Math.PI / 2, turn / radius);
  const x = radius * (Math.cos(angle) - 1) - Math.max(0, turn - (radius * Math.PI) / 2);
  const depth = BRIDGE_DEPTH - Math.min(10, travel) - radius * Math.sin(angle);
  return out.set(x, depth, -angle, 1);
}

export function bridgeShip(steamer: boolean, look: MonumentLook) {
  const ship = new THREE.Group();
  ship.name = steamer ? 'thames-steamer' : 'river-launch';
  const kit = new StreetKit(look.quality === 'high', makeRng(steamer ? 1894 : 1938));
  if (steamer) paddler(kit);
  else cruiser(kit);
  raiseMonument(kit, ship, look);
  markRestless(ship);
  const time = { value: 0 };
  if (steamer) {
    // Anchor a thin, wind-blown plume at the funnel as the vessel turns.
    const steam = new THREE.Mesh(
      new THREE.PlaneGeometry(7, 6),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time },
        vertexShader: `
        varying vec2 vUv;
        void main(){
          vUv=uv;
          vec4 stack=modelViewMatrix*vec4(0.,0.,0.,1.);
          stack.xy+=position.xy+vec2(.0,3.);
          gl_Position=projectionMatrix*stack;
        }`,
        fragmentShader: `
        varying vec2 vUv;
        uniform float time;
        ${noise}
        void main(){
          vec2 q=vUv*vec2(5.,4.)-vec2(time*.43,time*.97);
          float n=noiseAt(q)+.38*noiseAt(q*2.5);
          float x=vUv.x-.5-vUv.y*.29+.19*vUv.y*(n-.62);
          float w=.063+vUv.y*.19;
          float a=(1.-smoothstep(.012,w,abs(x)))*(1.-smoothstep(.04,.94,vUv.y));
          gl_FragColor=vec4(.2,.23,.29,.42*a*smoothstep(.18,1.13,n));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      })
    );
    steam.name = 'funnel-steam';
    steam.position.set(0, 7.18, -2.87);
    ship.add(steam);
  } else ship.scale.set(0.84, 0.83, 1.28);
  const track = new THREE.Vector4();
  function move(t: number) {
    shipCourse(t, steamer, track);
    time.value = t;
    ship.visible = Math.abs(track.x) < 95 && track.y < 94;
    ship.position.set(track.x, RIVER_LEVEL + 0.044 * Math.sin(t * 1.68), -track.y);
    ship.rotation.set(0.012 * Math.sin(t * 1.12), track.z, 0.024 * Math.sin(t * 1.64), 'YXZ');
  }
  return { ship, move, track };
}

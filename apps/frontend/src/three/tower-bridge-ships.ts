import * as THREE from 'three';
import { LIFT_PERIOD, STEAMER_CROSSING } from '../core/bridge-timing';
import { landmarkDetails } from './landmark-details';
import { noise } from './night-shaders';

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

export function bridgeShip(steamer: boolean) {
  const ship = new THREE.Group();
  ship.name = steamer ? 'thames-steamer' : 'river-launch';
  const { block, round, cube, addTo } = landmarkDetails();
  const metal = (color: number) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.25,
      metalness: 0.23,
      roughness: 0.33,
    });
  const navy = metal(0x0a1b35);
  const enamel = metal(0xe0ebff);
  const copper = metal(0xd37435);
  const red = metal(0xe32820);
  const light = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
  const cabin = light(3.24, 1.35, 0.29);
  const beacon = light(3.1, 3.62, 4.6);
  const port = light(4, 0.016, 0.025);
  const starboard = light(0.015, 3.2, 0.76);
  const bulb = new THREE.SphereGeometry(1, 8, 6);
  const hull = new THREE.Shape();
  hull.moveTo(-1.86, -5.7);
  hull.quadraticCurveTo(0, -6.8, 1.86, -5.7);
  hull.lineTo(1.86, 3.35);
  hull.quadraticCurveTo(1.84, 5.7, 0, 7.1);
  hull.quadraticCurveTo(-1.84, 5.7, -1.86, 3.35);
  hull.closePath();
  const shell = new THREE.ExtrudeGeometry(hull, { depth: 1, bevelEnabled: false });
  shell.rotateX(Math.PI / 2);
  block(red, 0, 0.31, 0, 0.95, 0.56, 0.95, 0, shell);
  block(navy, 0, 1.48, 0, 1, 1.19, 1, 0, shell);
  block(enamel, 0, 1.56, 0, 1.01, 0.13, 1.01, 0, shell);
  block(copper, 0, 1.61, 0, 0.98, 0.06, 0.98, 0, shell);
  for (const side of [-1, 1]) {
    block(enamel, side * 1.79, 2.08, -0.94, 0.055, 0.055, 9.36);
    for (let i = 0; i <= 12; i++) {
      block(enamel, side * 1.79, 1.82, -5.58 + i * 0.77, 0.04, 0.5, 0.04);
      if (i % 2) block(cabin, side * 1.87, 0.95, -5.52 + i * 0.74, 0.11, 0.115, 0.113, 0, bulb);
    }
    block(side === 1 ? port : starboard, side * 1.6, 3.48, 3.33, 0.13, 0.125, 0.14, 0, bulb);
  }
  for (let floor = 0; floor < (steamer ? 2 : 1); floor++) {
    const y = 2.47 + floor * 1.6;
    const len = floor ? 4.52 : 8.47;
    const front = floor ? 3 : 3.52;
    const z = front - len / 2;
    block(enamel, 0, y, z, 3, 1.58, len);
    block(navy, 0, y + 0.115, z, 3.04, 1.04, len + 0.08);
    block(enamel, 0, y + 0.86, z, 3.49, 0.16, len + 0.39);
    block(steamer ? copper : red, 0, y + 0.97, z, 3.56, 0.11, len + 0.45);
    for (let i = -2; i <= 2; i++) {
      block(i === 0 && floor ? navy : cabin, i * 0.56, y + 0.1, front + 0.063, 0.462, 0.75, 0.065);
    }
    for (const side of [-1, 1]) {
      for (let d = 0.42; d < len; d += 0.81) block(cabin, side * 1.55, y + 0.11, front - d, 0.055, 0.77, 0.61);
    }
  }
  const buoy = new THREE.TorusGeometry(0.41, 0.105, 8, 28);
  block(red, 0, 2.28, 3.67, 1, 1, 1, 0, buoy);
  block(beacon, 0, 1.67, 6.69, 0.111, 0.19, 0.11, 0, bulb);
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
          gl_FragColor=vec4(.42,.55,.78,.49*a*smoothstep(.18,1.13,n));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      })
    );
    steam.name = 'funnel-steam';
    steam.position.set(0, 7.18, -2.87);
    ship.add(steam);
    block(navy, 0, 5.25, -2.87, 0.72, 3.71, 0.72, 0, round);
    block(red, 0, 5.68, -2.87, 0.736, 1.58, 0.736, 0, round);
    block(copper, 0, 7.11, -2.87, 0.81, 0.174, 0.81, 0, round);
    block(copper, 0, 8.09, 1.5, 0.078, 6.39, 0.078, 0, round);
    for (const y of [7.62, 9.76]) {
      const w = y < 8 ? 4.1 : 2.6;
      block(copper, 0, y, 1.5, w, 0.086, 0.086);
      for (const side of [-1, 1]) {
        block(beacon, (side * w) / 2, y, 1.5, 0.105, 0.103, 0.096, 0, bulb);
        block(
          navy,
          (side * w) / 4,
          y + 0.739,
          1.5,
          0.037,
          Math.hypot(1.48, w / 2),
          0.038,
          0,
          cube,
          side * Math.atan2(w / 2, 1.48)
        );
      }
    }
    block(red, 0.71, 10.86, 1.5, 1.4, 0.69, 0.078);
    block(beacon, 0, 11.43, 1.5, 0.164, 0.16, 0.151, 0, bulb);
  } else {
    block(navy, 0, 4, 0, 0.072, 1.18, 0.072, 0, round);
    block(beacon, 0, 4.66, 0, 0.11, 0.13, 0.11, 0, bulb);
    ship.scale.set(0.84, 0.83, 1.28);
  }
  addTo(ship);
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

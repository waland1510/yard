import * as THREE from 'three';
import { markRestless } from '../mesh-flags';
import { noise } from '../night-shaders';
import { RIVER_LEVEL } from '../tower-bridge-ships';
import { spouts } from './tower-bridge-ship';

const ROUND = 86;
const DEEP = -23;
const BEGIN = 11.4;
const [RISEN, DIVES, GONE] = [18, 72, 80];
const smooth = THREE.MathUtils.smootherstep;

/** How deep the ship lies and how wet it is: it comes up, stays a minute and goes down again. */
export function voyage(seconds: number) {
  const t = (seconds + BEGIN) % ROUND;
  const rising = t < DIVES;
  const sunk = rising ? 1 - smooth(t, 0, RISEN) : smooth(t, DIVES, GONE);
  return {
    y: DEEP * sunk,
    pitch: (rising ? 1.25 : -0.9) * sunk * (1 - sunk),
    pour: rising ? 1 - smooth(t, RISEN - 1, RISEN + 9) * 0.88 : 0.12,
    stir: rising ? 1 - smooth(t, RISEN, RISEN + 7) * 0.75 : 0.25 + smooth(t, DIVES, DIVES + 3) * 0.75,
  };
}

export function falls(group: THREE.Group, ship: THREE.Object3D, fine: boolean, rng: () => number) {
  const from = spouts(210, rng).slice(0, fine ? 210 : 70);
  const drops = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0xa9b9ee, transparent: true, opacity: 0.34, depthWrite: false }),
    from.length
  );
  drops.name = 'ship-water';
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  drops.frustumCulled = false;
  group.add(drops);
  const [spot, drop] = [new THREE.Vector3(), new THREE.Object3D()];
  return (t: number, pour: number) => {
    ship.updateMatrixWorld(true);
    from.forEach((point, i) => {
      spot.copy(point).applyMatrix4(ship.matrix);
      const height = spot.y - RIVER_LEVEL;
      const share = (t * (1.1 + (i % 7) * 0.09) + i * 0.618) % 1;
      const long = Math.min(height, 0.7 + (i % 5) * 0.5) * (0.4 + share);
      const open = height > 0.3 && (i * 0.377) % 1 < pour;
      drop.position.set(spot.x, Math.max(RIVER_LEVEL + long / 2, spot.y - share ** 1.7 * height), spot.z);
      drop.scale.set(open ? 0.05 + (i % 4) * 0.03 : 0, long, 0.07);
      drop.updateMatrix();
      drops.setMatrixAt(i, drop.matrix);
    });
    drops.instanceMatrix.needsUpdate = true;
  };
}

/** Broken water where the hull stands in the river. */
export function churn(group: THREE.Group, [half, broad]: readonly [number, number]) {
  const uniforms = { time: { value: 0 }, stir: { value: 1 }, hull: { value: new THREE.Vector2(half, broad) } };
  const foam = new THREE.Mesh(
    new THREE.PlaneGeometry((half + 8) * 2, (broad + 8) * 2).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 at;
      void main(){
        at=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 at;
      uniform float time,stir;
      uniform vec2 hull;
      ${noise}
      void main(){
        float bow=max(0.,abs(at.x)-hull.x+hull.y);
        float off=length(vec2(bow,at.y))-hull.y*(1.-.35*smoothstep(.5,1.,abs(at.x)/hull.x));
        float lace=noiseAt(at*1.5+vec2(time*.4,-time*.3))*.6+noiseAt(at*4.1-vec2(time*.7,time*.2))*.4;
        float ring=1.-smoothstep(0.,4.6*stir+.5,abs(off));
        float swell=.5+.5*sin(off*3.2-time*2.6);
        float foam=smoothstep(.62,1.02,lace+ring*.4)*ring*(.5+.5*swell);
        gl_FragColor=vec4(vec3(.42,.44,.66),foam*(.4+.5*stir));
        #include <colorspace_fragment>
      }`,
    })
  );
  foam.name = 'ship-foam';
  foam.position.y = RIVER_LEVEL + 0.05;
  markRestless(foam);
  group.add(foam);
  return { foam, uniforms };
}

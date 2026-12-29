import * as THREE from 'three';
import { DISC } from '../front-shapes';
import { GOLD } from '../panem-fire';
import { BLACK_GLASS } from '../panem-regalia';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';
import type { Burning } from './covent-garden-gown';

const GROUND = 0.066;
export const STAGE = { z: -9.9, round: 2.75, half: 1.25, back: -13.5, top: 0.5 } as const;
export const HOOP = { z: -13.35, y: 3.32, radius: 2.72 } as const;
const TAU = Math.PI * 2;
const WARM = lit(0xffe2b0, 2.1);

const outline = (() => {
  const { half, round, z, back } = STAGE;
  const lip = Math.asin(half / round);
  const shape = new THREE.Shape();
  shape.moveTo(half, -back);
  shape.lineTo(half, -z + Math.cos(lip) * round);
  shape.absarc(0, -z, round, Math.PI / 2 - lip, Math.PI / 2 + lip - TAU, true);
  shape.lineTo(-half, -back);
  shape.closePath();
  return shape;
})();

const mirrorFragment = `
varying vec3 vSpot;
varying vec3 vRay;
uniform float time,burn,heat,heal,size;
uniform vec3 stage,hoop;
float skirt(float h){return .17+.6*pow(max(0.,1.-h/1.1),2.4);}
void main(){
  vec3 ray=normalize(vRay);
  float facing=clamp(-ray.y,0.,1.);
  float sheen=.16+.84*pow(1.-facing,4.);
  vec3 up=vec3(ray.x,-ray.y,ray.z);
  vec3 seen=mix(vec3(.10,.085,.075),vec3(.05,.085,.1),smoothstep(0.,.5,up.y));
  float toHoop=(hoop.z-vSpot.z)/min(ray.z,-.001);
  vec3 there=vSpot+up*toHoop;
  float off=length(vec2(there.x,there.y-hoop.y));
  seen+=vec3(1.9,1.35,.75)*exp(-abs(off-hoop.x)*9.);
  seen=mix(seen,vec3(.07,.035,.13),1.-smoothstep(hoop.x-.12,hoop.x,off));
  vec2 from=(vSpot.xz-stage.xz)/size,way=up.xz;
  float turn=dot(way,way);
  float near=clamp(-dot(from,way)/turn,0.,9.);
  for(int i=0;i<5;i++){
    float t=near*(.55+.18*float(i));
    float h=t*up.y;
    float r=length(from+way*t);
    float met=1.-smoothstep(skirt(h)-.05,skirt(h)+.03,r);
    if(met>.01){
      float black=(1.-step(burn,h))*(1.-heal);
      float pleat=.6+.4*sin(atan(from.x+way.x*t,from.y+way.y*t)*26.);
      vec3 cloth=mix(vec3(.8,.76,.7)*pleat,vec3(.03,.035,.05),black);
      cloth+=vec3(2.4,.8,.14)*heat*exp(-abs(h-burn)*7.);
      seen=mix(seen,cloth,met);
      break;
    }
  }
  float reach=length(from);
  seen+=vec3(1.5,.5,.09)*heat*exp(-reach*2.1)*.5*(.85+.15*sin(time*9.)*sin(time*5.3));
  vec3 color=vec3(.008,.009,.012)+seen*sheen;
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Black glass that shows the hoop of light and the hem of the dress, burnt as far as the dress itself is. */
function mirror(fire: Burning, size: number) {
  const { z, top } = STAGE;
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(outline, 24).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: {
        ...fire,
        size: { value: size },
        stage: { value: new THREE.Vector3(0, top, z) },
        hoop: { value: new THREE.Vector3(HOOP.radius, HOOP.y - top, HOOP.z) },
      },
      vertexShader: `
      varying vec3 vSpot;
      varying vec3 vRay;
      void main(){
        vSpot=vec3(position.x,0.,position.z);
        vRay=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: mirrorFragment,
    })
  );
  mesh.name = 'mirror-stage';
  mesh.position.y = top;
  return mesh;
}

const hoopRing = (tube: number, sides: number, steps: number) => new THREE.TorusGeometry(1, tube, sides, steps);

function silk(fine: boolean) {
  const [folds, rings] = [fine ? 72 : 36, fine ? 5 : 3];
  const [places, tones, faces]: [number[], number[], number[]] = [[], [], []];
  const [rim, heart, now] = [new THREE.Color(0x2c1650), new THREE.Color(0x1c8f8a), new THREE.Color()];
  for (let r = 0; r <= rings; r++)
    for (let c = 0; c <= folds * 2; c++) {
      const [out, angle, proud] = [r / rings, (c / (folds * 2)) * TAU, c % 2];
      places.push(Math.cos(angle) * out, Math.sin(angle) * out, proud * 0.035 * out);
      now
        .copy(heart)
        .lerp(rim, Math.min(1, out * 1.25) ** 0.7)
        .multiplyScalar(proud ? 1.15 : 0.55);
      tones.push(now.r, now.g, now.b);
    }
  const across = folds * 2 + 1;
  for (let r = 0; r < rings; r++)
    for (let c = 0; c < folds * 2; c++) {
      const a = r * across + c;
      faces.push(a, a + across, a + 1, a + 1, a + across, a + across + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function rim(kit: StreetKit) {
  const { half, round, z, back, top } = STAGE;
  const lip = Math.asin(half / round);
  const steps = kit.fine ? 44 : 20;
  const on = (i: number, out: number): Point => {
    const angle = lip + (i / steps) * (TAU - lip * 2);
    return [Math.sin(angle) * (round + out), 0, z - Math.cos(angle) * (round + out)];
  };
  const wall = (a: Point, b: Point) => {
    const [ax, , az] = a;
    const across: Point = [b[0] - ax, 0, b[2] - az];
    kit.sheet('trim', BLACK_GLASS, [ax, GROUND, az], across, [0, top - GROUND, 0], 0x2a2d36);
    for (const [y, thick, colour] of [
      [top - 0.02, 0.028, GOLD],
      [GROUND + 0.05, 0.024, GOLD],
    ] as const)
      kit.rod('trim', colour, [ax, y, az], [b[0], y, b[2]], thick);
    kit.rod('glow', WARM, [ax, top - 0.13, az], [b[0], top - 0.13, b[2]], 0.03);
  };
  for (let i = 0; i < steps; i++) wall(on(i + 1, 0), on(i, 0));
  const joint = z - Math.cos(lip) * round;
  wall([-half, 0, back], [-half, 0, joint]);
  wall([half, 0, joint], [half, 0, back]);
  if (!kit.fine) return;
  for (let i = 1; i < steps; i += 4) {
    const [x, , at] = on(i, 0.02);
    const angle = lip + (i / steps) * (TAU - lip * 2);
    kit.at(x, GROUND + 0.09, at, Math.PI - angle, () =>
      kit.slab('trim', GOLD, [0, 0.12, 0], [0.05, 0.05, 0.02], [0, 0, 0.785])
    );
  }
}

function framework(kit: StreetKit, radius: number) {
  const [spokes, hub, web] = [12, radius * 0.2, radius * 0.6];
  kit.shape(DISC, 'trim', 0x26303a, [0, 0, 0], [radius, radius, 1]);
  for (let i = 0; i < spokes; i++) {
    const turn = (i / spokes) * TAU;
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    const middle = (hub + radius) / 2;
    kit.slab('trim', GOLD, [x * middle, y * middle, 0.03], [radius - hub, 0.055, 0.06], [0, 0, turn]);
    const [half, far] = [Math.PI / spokes, web / Math.cos(Math.PI / spokes)];
    kit.rod(
      'trim',
      GOLD,
      [Math.cos(turn - half) * far, Math.sin(turn - half) * far, 0.05],
      [Math.cos(turn + half) * far, Math.sin(turn + half) * far, 0.05],
      0.022
    );
  }
  kit.shape(DISC, 'trim', GOLD, [0, 0, 0.07], [hub + 0.05, hub + 0.05, 1]);
  kit.shape(DISC, 'trim', 0x7d1a1a, [0, 0, 0.075], [hub - 0.03, hub - 0.03, 1]);
  kit.box('trim', 0x3a434d, [0, -radius * 0.92, 0.14], [0.9, 0.5, 0.26]);
  for (let i = 0; i < 4; i++)
    kit.box(
      'glow',
      lit(i % 2 ? 0xffb45a : 0x7fe0c0, 1.4),
      [-0.3 + i * 0.2, -radius * 0.92 + 0.36, 0.272],
      [0.05, 0.05, 0.01]
    );
}

/** A hoop of light on a black glass walk that ends in a round. */
export function catwalk({ kit, group, fine, onTick }: Stage, fire: Burning, size: number) {
  rim(kit);
  group.add(mirror(fire, size));

  const { z, y, radius } = HOOP;
  const steps = fine ? 64 : 32;
  const [light, frame, pleats] = [hoopRing(0.022, 6, steps), hoopRing(0.05, 8, steps), silk(fine)];
  kit.shape(light, 'glow', lit(0xffe7bd, 2.6), [0, y, z + 0.17], [radius, radius, radius]);
  kit.shape(light, 'glow', lit(0xffb45a, 1.7), [0, y, z + 0.15], [radius - 0.34, radius - 0.34, radius * 0.5]);
  kit.shape(frame, 'trim', GOLD, [0, y, z], [radius + 0.1, radius + 0.1, radius]);
  kit.shape(pleats, 'trim', 0xffffff, [0, y, z + 0.02], [radius, radius, 1]);
  kit.at(0, y, z - 0.03, Math.PI, () => framework(kit, radius));
  for (const made of [light, frame, pleats]) made.dispose();
  for (const side of [-1, 1]) {
    kit.box('trim', BLACK_GLASS, [side * 2.1, GROUND, z], [0.7, 1.5, 0.5]);
    kit.box('trim', GOLD, [side * 2.1, GROUND + 1.5, z], [0.78, 0.07, 0.56]);
  }
  kit.light({ colour: 0xffd9a0, intensity: 0.9, reach: 11, size: 1.4, key: true }, [0, y, z + 1.2]);
  onTick((t) => {
    fire.time.value = t;
  });
}

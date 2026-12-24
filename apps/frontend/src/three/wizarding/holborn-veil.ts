import * as THREE from 'three';
import { FINE_RING } from '../front-shapes';
import { patchMaterial } from '../material-patch';
import { modelled } from '../modelled';
import { noise, vertexShader } from '../night-shaders';
import type { Point, StreetKit } from '../street-kit';

const SPRING = 4.45;
const RIM = 3.27;
const HALF = 3;
const COUNT = 13;
/** Seconds: every sign lights in turn, the veil opens, and then the wall forgets it all. */
const ROUND = 24;
const EACH = 0.55;
const FADE = 20;
const START = 10;

type Stroke = readonly [x0: number, y0: number, x1: number, y1: number];
interface Sign {
  strokes?: readonly Stroke[];
  rings?: readonly (readonly [x: number, y: number, r: number])[];
}

const UP: readonly Stroke[] = [
  [-0.5, -0.4, 0.5, -0.4],
  [-0.5, -0.4, 0, 0.5],
  [0.5, -0.4, 0, 0.5],
];
const DOWN = UP.map(([a, b, c, d]): Stroke => [a, -b, c, -d]);
const BAR: Stroke = [-0.42, 0.06, 0.42, 0.06];

const SIGNS: readonly Sign[] = [
  { rings: [[0, 0, 0.42]], strokes: [[-0.08, 0, 0.08, 0]] },
  { strokes: UP },
  {
    rings: [[0, 0.2, 0.26]],
    strokes: [
      [0, -0.06, 0, -0.55],
      [-0.24, -0.32, 0.24, -0.32],
    ],
  },
  { strokes: [...DOWN, BAR] },
  {
    strokes: [
      [-0.4, 0.45, 0.4, 0.45],
      [0.4, 0.45, -0.4, -0.45],
      [-0.4, -0.45, 0.4, -0.45],
      [-0.2, 0, 0.2, 0],
    ],
  },
  {
    rings: [[0, 0, 0.2]],
    strokes: [
      [0, 0.24, 0, 0.55],
      [0, -0.24, 0, -0.55],
      [-0.24, 0, -0.55, 0],
      [0.24, 0, 0.55, 0],
    ],
  },
  {
    rings: [
      [0, 0, 0.6],
      [0, 0, 0.22],
    ],
    strokes: [
      [-0.95, 0, -0.6, 0],
      [0.6, 0, 0.95, 0],
      [0, 0.6, 0, 0.95],
    ],
  },
  {
    rings: [
      [0, 0.02, 0.24],
      [0, 0.42, 0.12],
    ],
    strokes: [[0, -0.22, 0, -0.58]],
  },
  {
    strokes: [
      [0, -0.55, 0, 0.55],
      [0, 0.5, 0.36, 0.2],
      [0, 0.1, 0.36, -0.2],
      [-0.3, -0.35, 0, -0.55],
    ],
  },
  { strokes: [...UP, BAR] },
  {
    strokes: [
      [-0.4, -0.5, 0.4, 0.5],
      [0.4, -0.5, -0.4, 0.5],
      [-0.4, 0.5, 0.4, 0.5],
      [-0.4, -0.5, 0.4, -0.5],
    ],
  },
  { strokes: DOWN },
  {
    rings: [
      [-0.14, 0, 0.38],
      [0.16, 0, 0.38],
    ],
  },
];

function sign(kit: StreetKit, { strokes = [], rings = [] }: Sign, order: number) {
  const mark = new THREE.Color(order / 16, 0, 0);
  for (const [x0, y0, x1, y1] of strokes) {
    const long = Math.hypot(x1 - x0, y1 - y0) + 0.09;
    const middle: Point = [(x0 + x1) / 2, (y0 + y1) / 2, 0];
    kit.slab('solid', mark, middle, [long, 0.11, 0.06], [0, 0, Math.atan2(y1 - y0, x1 - x0)]);
  }
  for (const [x, y, r] of rings) kit.shape(FINE_RING, 'solid', mark, [x, y, 0], [r, r, 0.6]);
}

function signs() {
  return modelled((kit) => {
    const place = new THREE.Matrix4();
    SIGNS.forEach((each, i) => {
      const angle = Math.PI * (1 - (i + 0.5) / COUNT);
      const size = i === 6 ? 0.62 : 0.5;
      place
        .makeRotationZ(angle - Math.PI / 2)
        .scale(new THREE.Vector3(size, size, 1))
        .setPosition(Math.cos(angle) * RIM, SPRING + Math.sin(angle) * RIM, 0);
      kit.within(place, () => sign(kit, each, i));
    });
  });
}

const GLOW = 'vec3(.16, .95, .82)';

/** Thirteen signs light one by one round the arch, and once they all burn the way in opens. */
export function veiledArch(group: THREE.Group, front: number) {
  const clock = { value: 0 };
  const open = { value: 1 };
  const paint = patchMaterial(new THREE.MeshBasicMaterial({ vertexColors: true }), 'holborn:signs', (shader) => {
    shader.uniforms.clock = clock;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float clock;\nvoid main() {')
      .replace(
        '#include <color_fragment>',
        `float due = clock - floor(vColor.r * 16. + .5) * ${EACH.toFixed(2)};
      float burning = smoothstep(0., .25, due) * (1. - smoothstep(${FADE}., ${FADE + 1.5}, clock));
      float flare = burning * exp(-max(due, 0.) * 1.6);
      diffuseColor.rgb = mix(vec3(.05, .04, .05), ${GLOW} * 2.1 + vec3(.5), burning) + vec3(1.6) * flare;`
      );
  });
  const ring = new THREE.Mesh(signs(), paint);
  ring.name = 'arch-signs';
  ring.position.z = front;

  const magic = (fragment: string) =>
    new THREE.ShaderMaterial({
      uniforms: { time: clock, open },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time, open;
      ${noise}
      ${fragment}`,
    });
  const tall = SPRING + HALF;
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF * 2, tall),
    magic(`
    void main(){
      vec2 p=vec2((vUv.x-.5)*${(HALF * 2).toFixed(1)},vUv.y*${tall.toFixed(2)});
      float edge=${HALF.toFixed(1)}-length(vec2(p.x,max(0.,p.y-${SPRING})));
      if(edge<0.) discard;
      vec2 q=p-vec2(0.,3.7);
      float r=length(q);
      float turn=r*.95-time*.42;
      q=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*q;
      float n=noiseAt(q*1.15+7.)*.62+noiseAt(q*2.7+31.)*.27+noiseAt(q*6.1)*.11;
      float bands=smoothstep(.42,.78,n);
      float rim=exp(-edge*2.6)+.5*exp(-p.y*1.8);
      vec2 cell=floor(p*7.);
      vec2 spot=fract(p*7.)-.5;
      float star=step(.93,hash(cell))*(1.-smoothstep(0.,.22,length(spot)))*(.5+.5*sin(time*3.+hash(cell+9.)*40.));
      vec3 light=mix(vec3(.23,.2,.78),${GLOW},bands)*(.2+bands*.85+rim*1.5)+vec3(1.,.93,.7)*star*2.;
      float grown=smoothstep(0.,.25,open*1.25-r*.06);
      gl_FragColor=vec4(light*grown,open*.8);
    }`)
  );
  veil.name = 'arch-veil';
  veil.position.set(0, tall / 2 + 0.05, front - 1.3);
  const spill = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 12),
    magic(`
    void main(){
      vec2 p=vec2((vUv.x-.5)*13.,(1.-vUv.y)*12.);
      float wide=2.7+p.y*.3;
      float fan=1.-smoothstep(wide*.55,wide,abs(p.x));
      float grain=noiseAt(p*vec2(3.,.9)+vec2(0.,time*.35))*.6+noiseAt(p*vec2(9.,31.))*.4;
      gl_FragColor=vec4(${GLOW}*.62+vec3(.05,.03,.2),open*fan*exp(-p.y*.27)*smoothstep(.2,.8,grain)*.75);
    }`)
  );
  spill.name = 'veil-light';
  spill.rotation.x = -Math.PI / 2;
  spill.position.set(0, 0.1, front + 5.6);
  group.add(ring, veil, spill);

  return (t: number) => {
    clock.value = (t + START) % ROUND;
    const { smoothstep } = THREE.MathUtils;
    const all = COUNT * EACH;
    open.value = smoothstep(clock.value, all, all + 1.6) * (1 - smoothstep(clock.value, FADE, FADE + 1.8));
  };
}

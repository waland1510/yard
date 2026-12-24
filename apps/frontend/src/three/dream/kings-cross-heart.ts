import * as THREE from 'three';
import { HEART } from '../confections';
import { smooth } from '../figure-sculpt';
import { modelled } from '../modelled';
import { vertexShader } from '../night-shaders';
import { BREACH, FUNNEL, HALL, hallPicture, WALL } from '../stagecraft/kings-cross-engine';
import { BULB, lit, type StreetKit } from '../street-kit';
import { heartLine } from './hyde-park-loft';

const REACH = 3.05;

/** Rays that turn behind a heart, and through the heart the way to the seaside. */
export function sweetheartWindow(group: THREE.Group, fine: boolean) {
  const time = { value: 0 };
  const window = hallPicture(
    fine,
    new THREE.ShaderMaterial({
      fog: false,
      uniforms: { time },
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      void main(){
        vec2 from=vUv-vec2(0.,${(BREACH - 0.1).toFixed(2)});
        float r=length(from);
        float turn=atan(from.y,from.x)/6.28318*18.+time*.12;
        float wedge=abs(fract(turn)-.5);
        vec3 paint=mix(vec3(.17,.62,.56),vec3(.5,.88,.8),smoothstep(.24,.26,wedge));
        vec2 dot2=fract(vUv*1.9+.25*mod(floor(vUv.y*1.9),2.)*vec2(2.,0.))-.5;
        paint=mix(paint,vec3(1.,.96,.92),(1.-smoothstep(.1,.13,length(dot2)))*smoothstep(3.,5.6,r)*.8);
        paint=mix(paint,vec3(.95,.62,.76),smoothstep(5.55,5.65,length(vUv)));
        gl_FragColor=vec4(paint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  window.name = 'sweetheart-window';
  group.add(window);
  if (!fine) {
    const twin = window.clone();
    twin.position.x = -HALL.x;
    group.add(twin);
  }
  return (t: number) => {
    time.value = t;
  };
}

/** The frame the engine comes through, sewn with bulbs. */
export function heartFrame(kit: StreetKit) {
  const line = heartLine(kit.fine ? 40 : 22);
  const [cx, cy, z] = [HALL.x, HALL.spring + BREACH + 0.15, kit.fine ? WALL - 0.62 : WALL + 0.18];
  const inside = new THREE.Shape(line.map(([x, y]) => new THREE.Vector2(x * REACH, y * REACH)));
  const heart = new THREE.ShapeGeometry(inside);
  kit.shape(heart, 'trim', 0x8f0f4e, [cx, cy, z], [1, 1, 1]);
  heart.dispose();
  line.forEach(([x, y], i) => {
    const [nx, ny] = line[(i + 1) % line.length];
    kit.rod(
      'trim',
      0xff3f94,
      [cx + x * REACH, cy + y * REACH, z + 0.15],
      [cx + nx * REACH, cy + ny * REACH, z + 0.15],
      0.24
    );
    if (i % 2 === 0 || kit.fine)
      kit.shape(BULB, 'glow', lit(0xfff2cc, 1.6), [cx + x * REACH, cy + y * REACH, z + 0.42], [0.1, 0.1, 0.08]);
  });
}

/** What London paints on one picture for the simple tier: bars across the far hall, and shop windows. */
export function plainFront(kit: StreetKit) {
  const z = WALL + 0.16;
  for (let i = 1; i < 6; i++) {
    const angle = (i / 6) * Math.PI;
    const tip = [-HALL.x + Math.cos(angle) * 5.9, HALL.spring + Math.sin(angle) * 5.9, z] as const;
    kit.rod('trim', 0xfffaf2, [-HALL.x, HALL.spring, z], tip, 0.07);
  }
  for (const x of [-12.75, -9.75, -6.75, -3.75, 3.75, 6.75, 9.75, 12.75]) {
    kit.sheet('trim', 0xfffaf2, [x - 1.36, 0, z], [2.72, 0, 0], [0, 3.56, 0]);
    kit.sheet('trim', 0x9fd8dc, [x - 1.2, 0.5, z + 0.02], [2.4, 0, 0], [0, 2.9, 0], 0xe6f7f2);
    for (const dx of [-0.4, 0.4])
      kit.sheet('trim', 0xfffaf2, [x + dx - 0.04, 0.5, z + 0.04], [0.08, 0, 0], [0, 2.9, 0]);
  }
}

const PUFFS = 11;
const TINTS = [0xff9cc8, 0xffffff, 0xff6fae, 0xffc9de];

/** Hearts out of the funnel, and the one over the clock that turns to look at everybody. */
export function heartSteam(group: THREE.Group) {
  const hearts = new THREE.InstancedMesh(
    modelled((kit) => kit.shape(HEART, 'solid', 0xffffff, [0, -0.5, 0], [1, 1, 1.7])),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }),
    PUFFS + 1
  );
  hearts.name = 'heart-steam';
  hearts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  hearts.frustumCulled = false;
  for (let i = 0; i < PUFFS; i++) hearts.setColorAt(i, new THREE.Color(TINTS[i % TINTS.length]));
  hearts.setColorAt(PUFFS, new THREE.Color(0xff3f94));
  group.add(hearts);
  const heart = new THREE.Object3D();
  return (t: number, visitSeconds = 99) => {
    for (let i = 0; i < PUFFS; i++) {
      const u = (t * 0.09 + i / PUFFS) % 1;
      heart.position.set(
        FUNNEL[0] + u * u * 3.4 + 0.5 * Math.sin(t * 0.7 + i * 2) * u,
        FUNNEL[1] + 0.2 + u * 8.6,
        FUNNEL[2] + 0.5 * u
      );
      heart.rotation.set(0, 0.7 * Math.sin(t * 0.8 + i), 0.22 * Math.sin(t * 0.9 + i * 1.7));
      heart.scale.setScalar(
        (0.45 + 1.25 * u) * Math.min(1, u * 9, (1 - u) * 5) * smooth(2.4, 3.6, visitSeconds) + 0.0001
      );
      heart.updateMatrix();
      hearts.setMatrixAt(i, heart.matrix);
    }
    heart.position.set(0, 21, WALL - 0.9);
    heart.rotation.set(0, 0.8 * Math.sin(t * 0.6), 0);
    heart.scale.setScalar(2.7 + 0.1 * Math.sin(t * 2.6));
    heart.updateMatrix();
    hearts.setMatrixAt(PUFFS, heart.matrix);
    hearts.instanceMatrix.needsUpdate = true;
  };
}

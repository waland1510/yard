import * as THREE from 'three';
import { DISC, DRUM, FINE_RING } from '../front-shapes';
import { noise } from '../night-shaders';
import { type Cast, clay, type Limb, sculpt, sculptAhead } from '../sculpture';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

const BENDS: readonly (readonly [x: number, y: number, thick: number])[] = [
  [-2.5, 2.35, 0.1],
  [-1.95, 2.3, 0.12],
  [-1.45, 1.85, 0.17],
  [-1.05, 1.15, 0.25],
  [-0.5, 0.62, 0.36],
  [0.1, 0.55, 0.5],
  [0.5, 0.95, 0.62],
  [0.62, 1.4, 0.68],
];
const gourd = clay(
  BENDS.slice(1).map(
    ([x, y, thick], i): Limb => ({
      from: [BENDS[i][0], BENDS[i][1], 0],
      to: [x, y, 0],
      thick: [BENDS[i][2], thick],
    })
  ),
  0.3
);
const BOWL: Point = [0.62, 1.86, 0];

const castAt = (fine: boolean): Cast => ({
  low: [-2.8, -0.2, -0.85],
  high: [1.5, 2.6, 0.85],
  cell: fine ? 0.07 : 0.13,
  colour: new THREE.Color(0xe08a42),
  patina: new THREE.Color(0x7a3a18),
});

export const pipeAhead = (fine: boolean) => sculptAhead(gourd, castAt(fine));

/** A calabash pipe three metres long, for a roof. Returns where its smoke comes from. */
export function roofPipe(kit: StreetKit, [x, y, z]: Point): Point {
  kit.at(x, y, z, 0, () => {
    kit.shape(sculpt(gourd, castAt(kit.fine)), 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    const [bx, by] = BOWL;
    kit.shape(DRUM, 'solid', 0xece0c8, [bx, by - 0.12, 0], [0.76, 0.34, 0.76]);
    kit.shape(FINE_RING, 'solid', 0xf6eddb, [bx, by + 0.22, 0], [0.7, 0.7, 1.3], [Math.PI / 2, 0, 0]);
    kit.shape(FINE_RING, 'trim', 0xd9a441, [bx, by - 0.12, 0], [0.75, 0.75, 1], [Math.PI / 2, 0, 0]);
    kit.shape(DISC, 'glow', lit(0xff7a2a, 2.1), [bx, by + 0.2, 0], [0.62, 0.62, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(DRUM, 'trim', 0xd9a441, [-1.78, 2.02, 0], [0.18, 0.2, 0.18], [0, 0, 0.72]);
    kit.shape(DRUM, 'solid', 0x1c1418, [-2.75, 2.28, 0], [0.13, 0.32, 0.13], [0, 0, -1.35]);
    kit.light({ colour: 0xff9a4a, intensity: 0.3, reach: 5 }, [bx, by + 0.7, 0.5]);
  });
  return [x + BOWL[0], y + BOWL[1] + 0.3, z];
}

const RISE = 7.5;

export function smokeRings({ group, fine, onTick }: Stage, [x, y, z]: Point) {
  const ring = new THREE.TorusGeometry(1, 0.2, fine ? 8 : 6, fine ? 28 : 16);
  const count = 5;
  const smoke = new THREE.InstancedMesh(
    ring,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec3 facing;
      varying vec3 seen;
      varying float fade;
      varying vec2 vUv;
      void main(){
        vUv=uv;
        mat4 place=modelMatrix*instanceMatrix;
        vec4 at=viewMatrix*place*vec4(position,1.);
        seen=-at.xyz;
        facing=mat3(viewMatrix)*mat3(place)*normal;
        float up=(instanceMatrix[3].y)/${RISE.toFixed(1)};
        fade=smoothstep(0.,.08,up)*(1.-smoothstep(.5,1.,up));
        gl_Position=projectionMatrix*at;
      }`,
      fragmentShader: `
      varying vec3 facing;
      varying vec3 seen;
      varying float fade;
      varying vec2 vUv;
      ${noise}
      void main(){
        float soft=pow(abs(dot(normalize(facing),normalize(seen))),1.7);
        float curl=.55+.45*noiseAt(vUv*vec2(26.,6.));
        gl_FragColor=vec4(vec3(.8,.72,.92),soft*curl*fade*.62);
      }`,
    }),
    count
  );
  smoke.name = 'smoke-rings';
  smoke.position.set(x, y, z);
  smoke.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  smoke.frustumCulled = false;
  group.add(smoke);
  const puff = new THREE.Object3D();
  onTick((t) => {
    for (let i = 0; i < count; i++) {
      const up = (t * 0.085 + i / count + 0.06) % 1;
      const size = 0.42 + up * 1.25;
      puff.position.set(up * up * 2.2 + Math.sin(t * 0.6 + i * 2) * 0.12 * up, up * RISE, 0);
      puff.rotation.set(Math.PI / 2 - 0.42 + 0.22 * Math.sin(i * 2.6), 0.3 * Math.sin(t * 0.3 + i), 0, 'YXZ');
      puff.scale.set(size, size, 0.62 + up * 0.3);
      puff.updateMatrix();
      smoke.setMatrixAt(i, puff.matrix);
    }
    smoke.instanceMatrix.needsUpdate = true;
  });
}

export function crystalBall({ kit, group, fine, onTick }: Stage, [x, y, z]: Point, size: number) {
  const brass = 0xc9923f;
  kit.shape(DRUM, 'trim', brass, [x, y, z], [size * 0.72, 0.09, size * 0.72]);
  kit.shape(DISC, 'trim', brass, [x, y + 0.09, z], [size * 0.72, size * 0.72, 1], [-Math.PI / 2, 0, 0]);
  kit.shape(DRUM, 'trim', 0x7d5520, [x, y + 0.09, z], [size * 0.42, size * 0.3, size * 0.42]);
  const middle = y + 0.09 + size * 1.16;
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.3;
    const [dx, dz] = [Math.cos(angle) * size, Math.sin(angle) * size];
    kit.rod(
      'trim',
      brass,
      [x + dx * 0.4, y + 0.2, z + dz * 0.4],
      [x + dx * 0.98, middle - size * 0.35, z + dz * 0.98],
      0.045
    );
    kit.ball('trim', 0xf2c97a, [x + dx * 0.98, middle - size * 0.32, z + dz * 0.98], [0.075, 0.075, 0.075]);
  }
  kit.light({ colour: 0xb08cff, intensity: 0.55, reach: 6, size: 0.6 }, [x, middle, z + size + 0.3]);
  const time = { value: 0 };
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(size, fine ? 28 : 16, fine ? 20 : 12),
    new THREE.ShaderMaterial({
      uniforms: { time },
      vertexShader: `
      varying vec3 facing;
      varying vec3 seen;
      varying vec3 p;
      void main(){
        p=position/${size.toFixed(3)};
        facing=normalMatrix*normal;
        vec4 at=modelViewMatrix*vec4(position,1.);
        seen=-at.xyz;
        gl_Position=projectionMatrix*at;
      }`,
      fragmentShader: `
      varying vec3 facing;
      varying vec3 seen;
      varying vec3 p;
      uniform float time;
      ${noise}
      void main(){
        float front=dot(normalize(facing),normalize(seen));
        float turn=time*.35+2.4*length(p.xy);
        vec2 q=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p.xy;
        float mist=noiseAt(q*3.+time*.2)*.65+noiseAt(q*7.-time*.31)*.35;
        vec3 c=mix(vec3(.2,.08,.62),vec3(.55,1.05,1.5),smoothstep(.34,.72,mist));
        c+=vec3(1.5,1.2,.75)*pow(max(0.,1.-length(p.xy)*1.7),2.)*(.65+.35*sin(time*1.4));
        c+=vec3(.9,.75,1.5)*pow(1.-max(0.,front),3.);
        c+=vec3(1.6)*(1.-smoothstep(.05,.17,length(p.xy-vec2(-.36,.44))));
        gl_FragColor=vec4(c,1.);
      }`,
    })
  );
  ball.name = 'crystal-ball';
  ball.position.set(x, middle, z);
  group.add(ball);
  onTick((t) => {
    time.value = t;
  });
}

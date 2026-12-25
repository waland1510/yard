import * as THREE from 'three';
import { noise } from '../night-shaders';
import { makeRng } from '../rng';
import { type Burning, girthAt } from './covent-garden-gown';

const TAU = Math.PI * 2;

const flameVertex = `
attribute vec3 tongue;
varying vec2 vUv;
varying float vLayer;
uniform float time,burn,heat;
uniform vec4 rim;
void main(){
  vUv=uv;
  vLayer=tongue.z;
  float angle=tongue.x,up=tongue.y;
  float reach=mix(rim.x,cos(angle)>0.?rim.y:rim.z,cos(angle)*cos(angle));
  float gust=sin(time*2.3+angle*3.+tongue.z*4.)*.5+sin(time*3.7-angle*5.)*.5;
  float tall=(.4+.2*tongue.z+.08*gust)*heat;
  reach+=.025+.05*tongue.z+.07*sin(up*2.6)*(.6+.4*gust)-up*up*rim.w;
  vec3 at=vec3(sin(angle)*reach,burn-.05+up*tall,cos(angle)*reach);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
}`;

const flameFragment = `
varying vec2 vUv;
varying float vLayer;
uniform float time,heat;
${noise}
void main(){
  float up=vUv.y;
  float across=vUv.x*(26.+6.*vLayer)+vLayer*17.;
  float slow=noiseAt(vec2(across*.5,up*1.6-time*1.7));
  float quick=noiseAt(vec2(across*1.7,up*4.2-time*3.6));
  float body=smoothstep(.02,.34,slow*.72+quick*.42-up*.86-.06)*smoothstep(0.,.1,up+.04);
  if(body<.02)discard;
  float hot=body*(1.12-up);
  vec3 paint=mix(vec3(1.3,.17,.03),vec3(2.1,.7,.09),smoothstep(.12,.5,hot));
  paint=mix(paint,vec3(2.7,1.9,.7),smoothstep(.52,1.,hot));
  gl_FragColor=vec4(paint,min(1.,body*.92)*smoothstep(0.,.2,heat));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function tongues(columns: number, rows: number) {
  const [places, uv, tongue, faces]: number[][] = [[], [], [], []];
  for (let layer = 0; layer < 2; layer++) {
    const first = places.length / 3;
    for (let r = 0; r <= rows; r++)
      for (let c = 0; c <= columns; c++) {
        const angle = (c / columns) * TAU;
        places.push(Math.sin(angle) * 0.5, r / rows, Math.cos(angle) * 0.5);
        uv.push(c / columns, r / rows);
        tongue.push(angle, r / rows, layer);
      }
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < columns; c++) {
        const a = first + r * (columns + 1) + c;
        faces.push(a, a + 1, a + columns + 1, a + 1, a + columns + 2, a + columns + 1);
      }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('tongue', new THREE.Float32BufferAttribute(tongue, 3));
  geometry.setIndex(faces);
  return geometry;
}

const sparkVertex = `
attribute vec4 spark;
varying vec2 vUv;
varying float vLife;
uniform float time,burn,heat;
uniform vec4 rim;
void main(){
  float life=fract(time*(.2+.16*spark.y)+spark.x);
  vLife=life;
  vUv=position.xy*2.;
  float angle=spark.z+sin(time*.6+spark.x*20.)*.3;
  float reach=mix(rim.x,cos(angle)>0.?rim.y:rim.z,cos(angle)*cos(angle))+.06+life*.34*spark.w;
  vec3 at=vec3(sin(angle)*reach,burn+.05+life*(.7+1.2*spark.y),cos(angle)*reach);
  at.x+=.09*sin(time*2.1+spark.x*40.)*life;
  vec4 seen=modelViewMatrix*vec4(at,1.);
  seen.xy+=position.xy*(.028+.03*spark.w)*(1.-life*.7)*smoothstep(.05,.4,heat);
  gl_Position=projectionMatrix*seen;
}`;

const sparkFragment = `
varying vec2 vUv;
varying float vLife;
uniform float heat;
void main(){
  float body=1.-smoothstep(.2,1.,length(vUv));
  if(body<.02)discard;
  gl_FragColor=vec4(mix(vec3(3.2,1.7,.5),vec3(1.9,.35,.06),vLife),body*(1.-vLife*vLife)*heat);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function sparks(count: number) {
  const rng = makeRng(88);
  const quad = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute('position', quad.getAttribute('position'));
  const each = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) each.set([rng(), rng(), rng() * TAU, 0.4 + rng() * 0.6], i * 4);
  geometry.setAttribute('spark', new THREE.InstancedBufferAttribute(each, 4));
  geometry.instanceCount = count;
  return geometry;
}

/** The fire that climbs the dress and what flies up from it, in two drawing calls. */
export function dressFire(model: THREE.Object3D, fire: Burning, fine: boolean) {
  const rim = { value: new THREE.Vector4() };
  const uniforms = { ...fire, rim };
  const burningAir = {
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  } as const;
  const flame = new THREE.Mesh(
    fine ? tongues(84, 7) : tongues(40, 4),
    new THREE.ShaderMaterial({ ...burningAir, vertexShader: flameVertex, fragmentShader: flameFragment })
  );
  flame.name = 'dress-fire';
  const embers = new THREE.Mesh(
    sparks(fine ? 90 : 30),
    new THREE.ShaderMaterial({
      ...burningAir,
      vertexShader: sparkVertex,
      fragmentShader: sparkFragment,
      blending: THREE.AdditiveBlending,
    })
  );
  embers.name = 'dress-sparks';
  for (const [i, mesh] of [flame, embers].entries()) {
    mesh.frustumCulled = false;
    mesh.renderOrder = 3 + i;
    model.add(mesh);
  }
  return () => {
    const y = fire.burn.value;
    rim.value.set(girthAt(y, Math.PI / 2), girthAt(y, 0), girthAt(y, Math.PI), 0.12 + 0.1 * Math.max(0, 0.6 - y));
  };
}

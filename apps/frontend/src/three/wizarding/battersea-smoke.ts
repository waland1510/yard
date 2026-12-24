import * as THREE from 'three';
import { markRestless } from '../mesh-flags';
import { noise } from '../night-shaders';

export interface Plume {
  from: readonly [x: number, y: number, z: number];
  colour: THREE.Color;
  /** Radius of a puff as it leaves and as it fades. */
  size: readonly [number, number];
  /** How far a puff climbs and how far the wind takes it. */
  climb: number;
  drift: number;
  puffs: number;
}

const HOME = new THREE.Vector3(0, 30, -50);

/** Thick coloured smoke in rolling puffs. All the plumes together are one drawing call. */
export function billows(group: THREE.Group, plumes: readonly Plume[]) {
  const count = plumes.reduce((sum, { puffs }) => sum + puffs, 0);
  const puff = new THREE.InstancedBufferGeometry();
  const card = new THREE.PlaneGeometry(2, 2);
  puff.setIndex(card.index);
  puff.setAttribute('position', card.attributes.position);
  const [from, tint, way] = [3, 3, 4].map(
    (size) => new THREE.InstancedBufferAttribute(new Float32Array(count * size), size)
  );
  const age = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  let i = 0;
  for (const { from: at, colour, size, climb, drift, puffs } of plumes)
    for (let k = 0; k < puffs; k++, i++) {
      from.setXYZ(i, at[0] - HOME.x, at[1] - HOME.y, at[2] - HOME.z);
      tint.setXYZ(i, colour.r, colour.g, colour.b);
      way.setXYZW(i, size[0], size[1], climb, drift);
      age.setX(i, 1 - (k + 0.5 + 0.3 * Math.sin(k * 5.1)) / puffs);
    }
  puff.setAttribute('from', from);
  puff.setAttribute('tint', tint);
  puff.setAttribute('way', way);
  puff.setAttribute('start', age);
  puff.instanceCount = count;
  const time = { value: 0 };
  const smoke = new THREE.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 from, tint;
      attribute vec4 way;
      attribute float start;
      uniform float time;
      varying vec2 at;
      varying vec3 dye;
      varying vec2 life;
      void main(){
        float age=fract(start+time*.052);
        float turn=floor(start+time*.052)*1.7+start*41.;
        vec3 middle=from;
        middle.y+=way.z*(1.-pow(1.-age,2.2));
        middle.x+=way.w*pow(age,1.55)+sin(turn)*way.y*.22*age;
        middle.z+=cos(turn*1.3)*way.y*.25*age;
        float size=mix(way.x,way.y,pow(age,.72))*(.85+.3*fract(turn*.37));
        at=position.xy;
        dye=tint;
        life=vec2(age,turn);
        vec4 eye=modelViewMatrix*vec4(middle,1.);
        eye.xy+=position.xy*size*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec2 at;
      varying vec3 dye;
      varying vec2 life;
      ${noise}
      void main(){
        vec2 on=at+life.y;
        float lumps=noiseAt(on*2.1+life.x*2.)*.62+noiseAt(on*5.3-life.x*3.)*.38;
        float edge=length(at)+.62*(lumps-.42);
        float body=1.-smoothstep(.42,.92,edge);
        float light=.5+.42*dot(at,vec2(-.45,.75))+.55*(lumps-.45);
        vec3 c=dye*mix(.2,1.12,clamp(light,0.,1.));
        c+=dye*1.6*exp(-13.*life.x);
        c=mix(c,vec3(.15,.11,.26),.35*life.x);
        float fade=smoothstep(0.,.03,life.x)*(1.-smoothstep(.5,1.,life.x));
        gl_FragColor=vec4(c,body*fade*.82);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(puff, smoke);
  mesh.name = 'potion-smoke';
  mesh.position.copy(HOME);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  markRestless(mesh);
  group.add(mesh);
  return time;
}

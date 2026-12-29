import * as THREE from 'three';
import { markRestless, markWater } from './mesh-flags';
import { noise, vertexShader } from './night-shaders';
import type { QualityTier } from './post-processing';
import { openWater, type Vessel } from './water-surface';

export const WATER_LEVEL = 0.11;
export const BRIDGE_DISTANCE = 48;
export const ARCH_SPAN = 11.4;

function paintedLake(
  surface: THREE.BufferGeometry,
  time: THREE.IUniform<number>,
  boat: THREE.Group,
  birds: THREE.Group[]
) {
  const position = new THREE.Vector2();
  const endOn = { value: 0 };
  const flock = birds.map(() => new THREE.Vector2());
  const lake = new THREE.Mesh(
    surface,
    new THREE.ShaderMaterial({
      vertexShader,
      fog: true,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        time,
        boat: { value: position },
        endOn,
        flock: { value: flock },
        distanceToBridge: { value: BRIDGE_DISTANCE },
        span: { value: ARCH_SPAN },
      },
      fragmentShader: `
      varying vec2 vUv;
      uniform float time, distanceToBridge, span, endOn, fogNear, fogFar;
      uniform vec3 fogColor;
      uniform vec2 boat, flock[${flock.length}];
      ${noise}
      void main(){
        vec2 p=vec2((vUv.x-.5)*174.,vUv.y*72.+6.);
        vec2 q=p*vec2(1.52,9.1);
        float swell=noiseAt(q*.29+vec2(time*.37,0.));
        float n=.61*noiseAt(q+vec2(.18*time,swell*2.7-time*.85))+.39*noiseAt(q*2.3+time*.77);
        float wave=n-.5;
        float slope=p.x/p.y;
        float glint=abs(slope-.152+wave*.28+.047*(swell-.5));
        float depth=smoothstep(6.,32.,p.y);
        vec3 tint=mix(vec3(.05,.12,.1),vec3(.29,.165,.09),smoothstep(.25,.62,swell));
        tint=mix(tint,vec3(.95,.6,.36),depth);
        float shade=smoothstep(.28,.95,abs(slope+.26*wave));
        tint=mix(tint,vec3(.095,.095,.07),shade*.8);
        float x=(slope+.058*wave)*distanceToBridge;
        float y=3.05*(distanceToBridge/p.y-1.)+wave*1.7;
        float arch=mod(x+span*.5,span)-span*.5;
        float opening=length(vec2(arch/4.85,(y-.23)/3.78));
        float bridge=smoothstep(.95,1.05,opening)*(1.-smoothstep(5.,5.87,y));
        float trees=1.-smoothstep(7.5,11.,y+2.*sin(x*.32)+2.*wave);
        tint=mix(tint,vec3(.24,.16,.11),.63*max(bridge,trees*step(5.5,y)));
        tint*=1.+.7*(swell-.42)+mix(1.2,.4,depth)*wave;
        tint+=vec3(1.,.61,.26)*(exp(-glint*12.)*.59+exp(-glint*53.)*1.66);
        tint+=vec3(1.54,1.06,.51)*smoothstep(.72,.82,n)*(.25+exp(-glint*5.));

        vec2 b=p-boat;
        float width=abs(b.x+.48*wave);
        float broadside=length(vec2(width/2.45,b.y/1.43));
        float stern=length(vec2(width/.82,b.y/2.69));
        float hull=1.-smoothstep(.79,1.24,mix(broadside,stern,endOn));
        tint=mix(tint,vec3(.19,.081,.06)+n*.1,hull*.84);
        for(int i=0;i<${flock.length};i++){
          vec2 d=p-flock[i];
          float scale=i==0?1.:.46;
          float radius=length(d*vec2(1.,1.74))/scale;
          float ring=.5+.5*cos(radius*18.-time*5.+wave);
          tint+=vec3(.35,.32,.21)*smoothstep(.75,1.,ring)*(1.-smoothstep(.8,2.37,radius));
          tint*=.51+.49*smoothstep(.55,1.02,radius);
          float mirror=length((d-vec2(wave*.6,-.66*scale))*vec2(1.56,1.18))/scale;
          tint=mix(tint,vec3(1.,.903,.797),.44*(1.-smoothstep(.21,1.1,mirror)));
        }
        gl_FragColor=vec4(mix(tint,fogColor,smoothstep(fogNear,fogFar,length(p))),1.);
      }`,
    })
  );
  return {
    lake,
    float() {
      position.set(boat.position.x, -boat.position.z);
      endOn.value = Math.sin(boat.rotation.y) ** 2;
      birds.forEach((bird, i) => flock[i].set(bird.position.x, -bird.position.z));
    },
  };
}

function clearLake(
  surface: THREE.BufferGeometry,
  time: THREE.IUniform<number>,
  boat: THREE.Group,
  birds: THREE.Group[]
) {
  const afloat = [boat, ...birds].map((thing) => ({ thing, track: new THREE.Vector4() }));
  const vessels = Object.fromEntries(
    afloat.map(({ thing, track }, i): [string, Vessel] => {
      markRestless(thing);
      return i === 0
        ? ['boat', { track, hull: [2.45, 0.78, 0.8], paint: 0x5a2a16, wake: 0.25 }]
        : [`bird${i}`, { track, hull: [0.55, 0.3, 0.95], turn: -Math.PI / 2, paint: 0xe8e2d6, wake: 0.3 }];
    })
  );
  const lake = openWater('serpentine', surface, {
    body: 0x35432f,
    bank: BRIDGE_DISTANCE,
    chop: 0.05,
    flow: [0.05, -0.08],
    time,
    vessels,
  });
  return {
    lake,
    float() {
      for (const { thing, track } of afloat)
        track.set(thing.position.x, -thing.position.z, thing.rotation.y, thing.scale.x);
    },
  };
}

export function serpentine(group: THREE.Group, boat: THREE.Group, birds: THREE.Group[], quality: QualityTier) {
  const time = { value: 0 };
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 112),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time },
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      void main(){
        vec2 p=(vUv-vec2(.5,0.))*vec2(2.4,1.12);
        vec2 q=p*vec2(4.,23.)+vec2(.015*time,0.);
        q.y+=.85*noiseAt(q*.7);
        float w=.6*noiseAt(q)+.24*noiseAt(q*2.4)+.16*noiseAt(q*5.2);
        vec3 clouds=mix(vec3(1.,.72,.5),vec3(.53,.38,.59),smoothstep(.48,.84,w));
        vec2 s=p-vec2(.152,.245);
        float r=length(s);
        float streak=noiseAt(vec2(p.x*11.+.012*time,p.y*95.));
        float mist=1. - smoothstep(-.052, .046, s.y+.03*(streak-.5));
        float heart=sqrt(max(0.,1.-r*r/.0027));
        vec3 light=vec3(1.,.48,.13)*exp(-7.*r)*1.3;
        light+=mix(vec3(.8,.32,.02),vec3(2.9,1.7,.36),heart)*(1. - smoothstep(.043, .055, r))*(1.-.88*mist);
        float cover=smoothstep(.39,.65,w)*.77;
        float mask=smoothstep(0.,.17,min(vUv.x,1.-vUv.x))*(1.-smoothstep(.64,.99,vUv.y));
        float alpha=max(cover,1.-smoothstep(.07,.51,r));
        gl_FragColor=vec4(mix(vec3(1.,.39,.18),clouds,cover)+light,mask*alpha);
      }`,
    })
  );
  sky.name = 'set-sky';
  sky.position.set(0, 56, -100);
  group.add(sky);
  const surface = new THREE.PlaneGeometry(174, 72).rotateX(-Math.PI / 2).translate(0, WATER_LEVEL, -42);
  const { lake, float } = (quality === 'low' ? paintedLake : clearLake)(surface, time, boat, birds);
  lake.name = 'serpentine';
  markWater(lake);
  group.add(lake);
  return (t: number) => {
    time.value = t;
    float();
  };
}

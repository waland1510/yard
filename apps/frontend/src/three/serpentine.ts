import * as THREE from 'three';
import { noise, vertexShader } from './night-shaders';

export const WATER_LEVEL = 0.11;
export const BRIDGE_DISTANCE = 48;
export const ARCH_SPAN = 11.4;

// The sun and its glitter path share an azimuth. The bridge and the floating
// silhouettes reflect in the ripples without a second scene render on phones.
export function serpentine(group: THREE.Group, boat: THREE.Group, birds: THREE.Group[]) {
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
        vec3 light=vec3(1.,.48,.13)*exp(-7.*r)*1.46;
        light+=vec3(2.,1.8,1.3)*(1.-smoothstep(.056,.059,r));
        float cover=smoothstep(.39,.65,w)*.77;
        float mask=smoothstep(0.,.17,min(vUv.x,1.-vUv.x))*(1.-smoothstep(.64,.99,vUv.y));
        float alpha=max(cover,1.-smoothstep(.07,.51,r));
        gl_FragColor=vec4(mix(vec3(1.,.39,.18),clouds,cover)+light,mask*alpha);
      }`,
    })
  );
  sky.position.set(0, 56, -100);
  group.add(sky);
  const position = new THREE.Vector2();
  const endOn = { value: 0 };
  const flock = birds.map(() => new THREE.Vector2());
  const lake = new THREE.Mesh(
    new THREE.PlaneGeometry(174, 72),
    new THREE.ShaderMaterial({
      vertexShader,
      uniforms: {
        time,
        boat: { value: position },
        endOn,
        flock: { value: flock },
        distanceToBridge: { value: BRIDGE_DISTANCE },
        span: { value: ARCH_SPAN },
      },
      fragmentShader: `
      varying vec2 vUv;
      uniform float time, distanceToBridge, span, endOn;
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
        vec3 tint=mix(vec3(.126,.253,.295),vec3(1.,.694,.421),depth);
        float shade=smoothstep(.28,.95,abs(slope+.26*wave));
        tint=mix(tint,vec3(.081,.197,.188),shade*.8);
        float x=(slope+.058*wave)*distanceToBridge;
        float y=3.05*(distanceToBridge/p.y-1.)+wave*1.7;
        float arch=mod(x+span*.5,span)-span*.5;
        float opening=length(vec2(arch/4.85,(y-.23)/3.78));
        float bridge=smoothstep(.95,1.05,opening)*(1.-smoothstep(5.,5.87,y));
        float trees=1.-smoothstep(7.5,11.,y+2.*sin(x*.32)+2.*wave);
        tint=mix(tint,vec3(.257,.24,.256),.63*max(bridge,trees*step(5.5,y)));
        tint+=vec3(.26,.16,.078)*(swell-.42)+vec3(.33,.25,.19)*wave;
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
        gl_FragColor=vec4(tint,1.);
      }`,
    })
  );
  lake.name = 'serpentine';
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(0, WATER_LEVEL, -42);
  group.add(lake);
  return (t: number) => {
    time.value = t;
    position.set(boat.position.x, -boat.position.z);
    endOn.value = Math.sin(boat.rotation.y) ** 2;
    birds.forEach((bird, i) => flock[i].set(bird.position.x, -bird.position.z));
  };
}

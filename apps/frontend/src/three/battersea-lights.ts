import * as THREE from 'three';
import { POWER_BEAT, POWER_LOOP } from '../core/battersea-score';
import { noise, vertexShader } from './night-shaders';

export const FRONT = 43;
export const STACK_X = 14;
export const BUS_DEPTH = 21;

export function powerClock() {
  return { beat: { value: 0 }, time: { value: 0 }, scale: { value: 1 }, boat: { value: 0 }, boatScale: { value: 1 } };
}
export type PowerClock = ReturnType<typeof powerClock>;

// The coloured rings are drawn twice, on the brickwork and along the reflected sightline.
const installation = `
  uniform float beat;
  vec3 palette(float phase){
    float blend=.5+.5*cos(phase+.392699*beat);
    return mix(vec3(.014,.72,1.95),vec3(1.83,.024,.34),blend);
  }
  vec3 festival(vec2 p){
    float radius=length(p*vec2(.86,1.));
    float wave=radius*2.1-beat*1.570796;
    float ring=abs(fract(wave/6.283185)-.5);
    float rays=abs(sin(12.*atan(p.y,p.x)+.392699*beat));
    float stripe=.13/(.13+19.*ring*ring);
    float fan=pow(rays,12.)*.17;
    vec3 c=palette(radius*.58)*(.092+fan+stripe);
    c+=vec3(.91,.55,.32)*pow(stripe,4.);
    return c;
  }
`;

export function projection(clock: PowerClock) {
  return new THREE.ShaderMaterial({
    uniforms: clock,
    vertexShader,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fragmentShader: `
    varying vec2 vUv;
    ${installation}
    void main(){
      vec2 p=(vUv-.5)*vec2(23.,10.6);
      float fins=smoothstep(.02,.11,abs(fract(vUv.x*17.)-.5));
      gl_FragColor=vec4(festival(p),.34+.34*fins);
    }`,
  });
}

export function chimneyLight(clock: PowerClock, order: number) {
  return new THREE.ShaderMaterial({
    uniforms: { ...clock, order: { value: order } },
    vertexShader: `
      varying vec2 vUv;
      varying float shade;
      void main(){
        vUv=uv;
        shade=.54+.46*dot(normal,normalize(vec3(-.71,.2,.7)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
    varying vec2 vUv;
    varying float shade;
    uniform float order;
    ${installation}
    void main(){
      float index=beat<16.?order:3.-order;
      float phase=mod(beat-index,4.);
      float burst=exp(-1.36*phase)*smoothstep(0.,.15,phase);
      float band=exp(-7.*abs(vUv.y-phase*.79+.12));
      float flute=.83+.17*cos(vUv.x*113.09734);
      vec3 base=vec3(.49,.41,.46)*(.52+vUv.y*.47);
      vec3 flood=palette(.97*order)*(.55*(1.-vUv.y)+1.1*burst);
      gl_FragColor=vec4((base+flood)*flute*shade+band*vec3(.9,.79,.72),1.);
    }`,
  });
}

export function spotlights(clock: PowerClock) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(164, 48),
    new THREE.ShaderMaterial({
      uniforms: clock,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      ${installation}
      ${noise}
      void main(){
        vec2 p=vec2((vUv.x-.5)*164.,vUv.y*48.);
        float air=.51+.52*noiseAt(p*.21+vec2(-beat*.16,0.));
        float sweep=sin(beat*.392699);
        vec3 beams=vec3(0.);
        for(int i=0;i<3;i++){
          float index=float(i);
          float centre=9.+index*6.+p.y*(.36*index+.44*sweep-.16);
          float width=.29+p.y*.116;
          float beam=2.-smoothstep(.04,width,abs(p.x-centre))-smoothstep(.04,width,abs(p.x+centre));
          beams+=palette(index*1.8)*beam;
        }
        gl_FragColor=vec4(beams,air*.45*(1.-smoothstep(.04,.91,vUv.y))*smoothstep(0.,.035,vUv.y));
      }`,
    })
  );
  mesh.position.set(0, 36, -67);
  return mesh;
}

export function tidalRiver(clock: PowerClock) {
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(168, 36),
    new THREE.ShaderMaterial({
      uniforms: clock,
      vertexShader: `
      varying vec2 p;
      varying vec3 eye;
      void main(){
        p=position.xy+vec2(0.,25.);
        eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        eye.y+=25.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      varying vec3 eye;
      uniform float time,scale,boat,boatScale;
      const float front=${FRONT.toFixed(1)};
      const float depth=${BUS_DEPTH.toFixed(1)};
      ${noise}
      ${installation}
      void main(){
        float chop=noiseAt(p*vec2(1.39,13.)+vec2(.39,-1.3)*time);
        float swell=noiseAt(p*vec2(.61,3.43)-vec2(.35,-.74)*time);
        float ripples=(chop-.5)*1.44+(swell-.5)*.89;
        float distanceAlong=max(.1,p.y-eye.y);
        float slope=(p.x-eye.x)/distanceAlong;
        float x=(eye.x+slope*(front-eye.y))/scale+ripples*(.46+.057*(front-p.y));
        float y=eye.z*(front-p.y)/(distanceAlong*scale)+1.2*ripples;
        float spark=smoothstep(.23,.81,chop);
        vec3 c=vec3(.008,.017,.068)+vec3(.033,.064,.16)*swell;
        float stack=abs(abs(x)-${STACK_X.toFixed(1)});
        float rear=abs(abs(x)-${((STACK_X * FRONT) / 63).toFixed(3)});
        vec3 glow=palette(x*.08)*exp(-.55*stack);
        glow+=vec3(.38,.44,.78)*exp(-.7*rear)*smoothstep(8.,19.,y);
        if(abs(x)<11.6 && y<15.)glow+=festival(vec2(x,y-8.261))*smoothstep(.9,3.,y);
        float gold=exp(-abs(mod(x+2.,4.)-2.)*2.4);
        glow+=vec3(1.76,.54,.094)*gold*(.7+.42*cos(x*.31));
        c+=glow*(.073+spark*.59)*(.5+.63*swell);
        float delta=eye.x+slope*(depth-eye.y)-boat+ripples*.48;
        float trail=boat-p.x-4.*boatScale;
        float wake=abs(abs(p.y-depth)-1.03*boatScale-.31*trail+ripples*.48);
        c+=vec3(.65,1.47,1.98)*exp(-wake*2.8)*smoothstep(-1.,1.,trail)*(1.-smoothstep(1.,14.,trail))*spark;
        float hull=1.-smoothstep(3.8*boatScale,4.98*boatScale+.01,abs(delta));
        float cabin=hull*exp(-.24*abs(depth-p.y))*step(p.y,depth);
        c*=1.-.83*hull*exp(-.53*abs(depth-p.y));
        c+=vec3(.57,.72,.86)*spark*hull*exp(-5.*abs(abs(p.y-depth)-1.07*boatScale+.13*ripples));
        c+=vec3(.91,.48,.12)*spark*cabin;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  river.name = 'battersea-thames';
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.122, -25);
  return river;
}

export function advancePower(clock: PowerClock, t: number) {
  clock.beat.value = (t % POWER_LOOP) / POWER_BEAT;
  clock.time.value = t;
}

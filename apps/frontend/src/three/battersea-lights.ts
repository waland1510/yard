import * as THREE from 'three';
import { POWER_BEAT, POWER_LOOP } from '../core/battersea-score';
import { markWater } from './mesh-flags';
import { noise, vertexShader } from './night-shaders';
import type { QualityTier } from './post-processing';
import { tideMark } from './tide-mark';
import { NIGHT_TIDE, openWater } from './water-surface';

export const FRONT = 43;
export const STACK_X = 14;
export const BUS_DEPTH = 21;

export function powerClock() {
  return {
    beat: { value: 0 },
    time: { value: 0 },
    scale: { value: 1 },
    boat: { value: 0 },
    boatScale: { value: 1 },
    bus: { value: new THREE.Vector4(0, BUS_DEPTH, 0, 1) },
  };
}
export type PowerClock = ReturnType<typeof powerClock>;

// The coloured rings are drawn twice, on the brickwork and along the reflected sightline.
const installation = `
  uniform float beat;
  vec3 palette(float phase){
    float blend=.5+.5*cos(phase+.392699*beat);
    return mix(vec3(.014,.72,1.95),vec3(1.83,.024,.34),blend);
  }
  vec3 festival(vec2 p,float blur){
    float radius=length(p*vec2(.86,1.));
    float wave=radius*2.1-beat*1.570796;
    float ring=abs(fract(wave/6.283185)-.5);
    float rays=abs(sin(12.*atan(p.y,p.x)+.392699*beat));
    float width=.0068+blur*blur;
    float stripe=sqrt(.0068*width)/(width+ring*ring);
    float fan=mix(pow(rays,12.),.23,min(1.,blur*4.))*.17;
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
      vec2 inside=smoothstep(vec2(0.),vec2(.05,.09),min(vUv,1.-vUv));
      gl_FragColor=vec4(festival(p,0.),(.24+.26*fins)*inside.x*inside.y);
    }`,
  });
}

export function chimneyLight(clock: PowerClock, order: number) {
  return new THREE.ShaderMaterial({
    uniforms: { ...clock, order: { value: order } },
    vertexShader: `
      varying float rise;
      varying vec3 side;
      void main(){
        rise=uv.y;
        side=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
    varying float rise;
    varying vec3 side;
    uniform float order;
    ${installation}
    ${noise}
    void main(){
      float index=beat<16.?order:3.-order;
      float phase=mod(beat-index,4.);
      float burst=exp(-1.36*phase)*smoothstep(0.,.15,phase);
      float band=exp(-7.*abs(rise-phase*.79+.12));
      vec3 face=normalize(side);
      float round=atan(face.x,face.z);
      float lamp=max(0.,dot(face,normalize(vec3(-.35,0.,1.))));
      float up=exp(-2.4*rise);
      float stain=noiseAt(vec2(round*7.,rise*5.))*.6+noiseAt(vec2(round*19.,rise*31.))*.4;
      vec3 cream=vec3(.66,.6,.51)*(.78+.36*stain)*(1.-.5*smoothstep(.84,1.,rise));
      vec3 sky=mix(vec3(.12,.1,.2),vec3(.22,.17,.24),.5-.5*face.x);
      vec3 light=sky+vec3(1.75,1.28,.84)*up*lamp;
      light+=palette(.97*order)*(.16*up+.62*burst*(1.-.5*rise))*(.25+lamp);
      gl_FragColor=vec4(cream*light+band*burst*vec3(.42,.36,.3)*lamp,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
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
        gl_FragColor=vec4(beams,air*.24*(1.-smoothstep(.04,.91,vUv.y))*smoothstep(0.,.035,vUv.y));
      }`,
    })
  );
  mesh.name = 'power-spotlights';
  mesh.position.set(0, 36, -67);
  return mesh;
}

const SHOW = `
  uniform float scale;
  ${installation}
  vec3 waterLights(vec2 at, float ray, float rise, vec2 tilt) {
    float range = ${FRONT.toFixed(1)} - at.y;
    vec2 on = vec2(at.x + ray * range + tilt.x * 6., rise * range + tilt.y * 8.) / scale;
    float stack = abs(abs(on.x) - ${STACK_X.toFixed(1)});
    vec3 glow = palette(on.x * .08) * exp(-1.1 * stack) * smoothstep(17., 20., on.y) * (1. - smoothstep(27., 32., on.y));
    float blur = fwidth(length(vec2(on.x * .86, on.y - 8.261))) * .334;
    if (abs(on.x) < 11.6 && on.y < 15.) glow += festival(vec2(on.x, on.y - 8.261), blur) * smoothstep(1.5, 4., on.y) * 1.3;
    return glow * 1.5;
  }`;

const RIVER_LEVEL = 0.122;

export const quayTide = () =>
  tideMark(
    [
      [
        [-84, 2.23 - FRONT],
        [84, 2.23 - FRONT],
      ],
    ],
    RIVER_LEVEL,
    0.6
  );

export function tidalRiver(clock: PowerClock, quality: QualityTier) {
  const surface = new THREE.PlaneGeometry(168, 36).rotateX(-Math.PI / 2).translate(0, RIVER_LEVEL, -25);
  if (quality === 'low') return paintedRiver(surface, clock);
  return openWater('battersea-thames', surface, {
    body: NIGHT_TIDE,
    bank: FRONT,
    chop: 0.1,
    flow: [-0.4, 0],
    vessels: {
      bus: { track: clock.bus.value, hull: [5, 1.1, 2.2], paint: 0x0c1837, cabin: new THREE.Color(1.3, 0.62, 0.22) },
    },
    lights: { glsl: SHOW, uniforms: clock },
    disc: { at: [-0.596, 0.33], glow: new THREE.Color(2.2, 1.75, 1.15) },
  });
}

function paintedRiver(surface: THREE.BufferGeometry, clock: PowerClock) {
  const river = new THREE.Mesh(
    surface,
    new THREE.ShaderMaterial({
      uniforms: clock,
      vertexShader: `
      varying vec2 p;
      varying vec3 eye;
      void main(){
        p=vec2(position.x,-position.z);
        eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        eye=vec3(eye.x,-eye.z,eye.y-position.y);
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
        vec3 glow=(palette(x*.08)*.85+vec3(.16,.12,.08))*exp(-.6*stack);
        glow+=vec3(.4,.41,.68)*exp(-.7*rear)*smoothstep(8.,19.,y);
        if(abs(x)<11.6 && y<15.)glow+=festival(vec2(x,y-8.261),0.)*smoothstep(.9,3.,y);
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
  markWater(river);
  return river;
}

export function advancePower(clock: PowerClock, t: number) {
  clock.beat.value = (t % POWER_LOOP) / POWER_BEAT;
  clock.time.value = t;
}

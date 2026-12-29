import * as THREE from 'three';
import { markWater } from './mesh-flags';
import { noise } from './night-shaders';
import type { QualityTier } from './post-processing';
import { ringedWaves } from './ringed-waves';
import { tideMark } from './tide-mark';
import { BRIDGE_DEPTH, DECK, HALF_GAP, RIVER_LEVEL } from './tower-bridge-ships';
import { TOWER_CENTER } from './tower-bridge-structure';
import { NIGHT_TIDE, openWater } from './water-surface';

const [WIDTH, NEAR, FAR] = [200, 14, 100];
const PIER = { half: 3.16, nose: 3.54, round: 2.37 };

const LEAVES = `
  uniform float angle;
  vec3 waterLights(vec2 at, float ray, float rise, vec2 tilt) {
    float range = ${BRIDGE_DEPTH.toFixed(1)} - at.y;
    if (range < 0.) return vec3(0.);
    vec2 d = vec2(${HALF_GAP.toFixed(2)} - abs(at.x + ray * range + tilt.x * 5.), rise * range - ${DECK.toFixed(1)});
    vec2 leaf = vec2(cos(angle), sin(angle));
    float away = length(d - leaf * clamp(dot(d, leaf), 0., ${HALF_GAP.toFixed(2)}));
    return vec3(.16, .2, .24) * exp(-away * 1.3);
  }`;

// Project the reflected sightline onto the bridge elevation. Both lifting leaves
// and the navigation lights follow their actual transforms, even in the film camera.
function paintedRiver(surface: THREE.BufferGeometry, steamer: THREE.Vector4, launch: THREE.Vector4) {
  const water = new THREE.Mesh(
    surface,
    new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        angle: { value: 0 },
        bridge: { value: new THREE.Vector4(BRIDGE_DEPTH, DECK, HALF_GAP, TOWER_CENTER) },
        steamer: { value: steamer },
        launch: { value: launch },
      },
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
      uniform float time,angle;
      uniform vec4 bridge,steamer,launch;
      ${noise}
      ${ringedWaves}
      vec3 wake(vec4 boat,float ray,float ahead,float wave,float sparkle){
        vec2 delta=p-boat.xy;
        vec2 heading=vec2(sin(boat.z),-cos(boat.z));
        float stern=-dot(delta,heading);
        float side=abs(dot(delta,vec2(-heading.y,heading.x)));
        float stripe=abs(side-(1.89+.29*stern)+.49*wave);
        float trail=smoothstep(-3.,5.,stern)*(1.-smoothstep(6.,24.,stern));
        float foam=trail*(1.-smoothstep(.08,1.6,stripe));
        float shadow=exp(-side*.92)*smoothstep(0.,3.,stern)*(1.-smoothstep(6.,15.,stern));
        float dx=delta.x-ray*delta.y+wave;
        float beam=exp(-abs(dx)*.58-abs(delta.y)*.19)*(1.-smoothstep(0.,2.,delta.y));
        return (vec3(.24,.59,1.)*(foam+.26*shadow)+vec3(2.1,.78,.17)*beam*ahead)*(.22+sparkle);
      }
      void main(){
        vec3 waves=ringedWaves(p,time);
        float swell=waves.x,chop=waves.y,grain=waves.z;
        float wave=(chop-.5)*1.63+(swell-.5)*1.4+(grain-.5)*.52;
        float shimmer=smoothstep(.46,.85,.67*chop+.33*grain);
        float ray=(p.x-eye.x)/max(.1,p.y-eye.y);
        // From the ferry the near water lies behind the eye, where no light of the bridge can reach it.
        float ahead=smoothstep(0.,4.,p.y-eye.y);
        float range=bridge.x-p.y;
        float x=abs(eye.x+ray*(bridge.x-eye.y)+wave*(.53+.082*abs(range)));
        float y=eye.z*range/max(.1,p.y-eye.y)+wave*1.72;
        vec3 c=vec3(.001,.009,.043)+vec3(.014,.052,.146)*(.25*chop+.45*swell+.41*wave);
        float tower=exp(-.47*abs(x-bridge.w));
        float pillar=exp(-1.1*abs(abs(x-bridge.w)-2.39));
        vec2 d=vec2(bridge.z-x,y-bridge.y);
        vec2 dir=vec2(cos(angle),sin(angle));
        float deck=length(d-dir*clamp(dot(d,dir),0.,bridge.z));
        float chains=exp(-abs(y-8.3-12.7*pow(max(0.,1.-(x-14.24)/38.),2.))*.79)*step(14.,x);
        float glow=exp(-deck*.68)+chains+exp(-abs(y-5.6)*.82)*step(12.,x);
        float amber=exp(-abs(mod(x+2.3,4.6)-2.3)*2.8);
        vec3 light=vec3(.1,.24,.52)*(.084+glow+pillar*.49);
        light+=vec3(.5,.74,.98)*(pillar*.3+.46*glow);
        light+=vec3(1.96,1.44,.95)*(tower+.42*amber);
        light+=vec3(1.9,.03,.07)*exp(-abs(x-bridge.z+bridge.z*dir.x)*2.)*sin(angle);
        c+=ahead*light*(.022+shimmer*.83)*(1.-smoothstep(39.,54.,p.y))*(.41+.59*swell);
        c+=vec3(.44,.61,.92)*mix(.06,exp(-abs(ray+.037+wave*.063)*23.),ahead)*shimmer;
        c+=wake(steamer,ray,ahead,wave,shimmer)+wake(launch,ray,ahead,wave,shimmer);
        c=mix(c,vec3(.016,.037,.11),smoothstep(62.,95.,p.y));
        gl_FragColor=vec4(max(c,vec3(0.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  water.name = 'bridge-river';
  markWater(water);
  return water;
}

function pierFoot(x: number): [number, number][] {
  const nose = Array.from({ length: 13 }, (_, i): [number, number] => {
    const angle = (i / 12 - 0.5) * Math.PI;
    return [x + PIER.half * Math.sin(angle), PIER.nose - BRIDGE_DEPTH + PIER.round * Math.cos(angle)];
  });
  const tail = -PIER.nose - BRIDGE_DEPTH;
  return [[x - PIER.half, tail], ...nose, [x + PIER.half, tail]];
}

export function bridgeRiver(steamer: THREE.Vector4, launch: THREE.Vector4, quality: QualityTier) {
  const surface = new THREE.PlaneGeometry(WIDTH, FAR - NEAR)
    .rotateX(-Math.PI / 2)
    .translate(0, RIVER_LEVEL, -(FAR + NEAR) / 2);
  if (quality === 'low') return paintedRiver(surface, steamer, launch);
  const turn = -Math.PI / 2;
  const cabin = new THREE.Color(1.5, 0.62, 0.16);
  const water = openWater('bridge-river', surface, {
    body: NIGHT_TIDE,
    bank: BRIDGE_DEPTH,
    chop: 0.12,
    flow: [0, -0.5],
    piers: [-1, 1].map((side) => [side * TOWER_CENTER, BRIDGE_DEPTH, PIER.half, PIER.nose + PIER.round] as const),
    vessels: {
      steamer: { track: steamer, hull: [6.4, 1.8, 4.6], turn, paint: 0x0a1b35, cabin },
      launch: { track: launch, hull: [6.4, 1.8, 3], turn, paint: 0xe0ebff, cabin },
    },
    lights: { glsl: LEAVES, uniforms: { angle: { value: 0 } } },
    disc: { at: [-0.037, 0.46], glow: new THREE.Color(1.3, 1.8, 2.5) },
  });
  water.add(tideMark([-TOWER_CENTER, TOWER_CENTER].map(pierFoot), RIVER_LEVEL, 1.5));
  return water;
}

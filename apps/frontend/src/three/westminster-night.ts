import * as THREE from 'three';
import { markWater } from './mesh-flags';
import { mistThinning, mistVertex } from './mist-cards';
import { noise, vertexShader } from './night-shaders';
import type { QualityTier } from './post-processing';
import { ringedWaves } from './ringed-waves';
import { tideMark } from './tide-mark';
import { NIGHT_TIDE, openWater } from './water-surface';
import { CLOCK_DEPTH, CLOCK_X } from './westminster-clock';

const BRIDGE_PIERS = [15.2, 26.4].map((x) => [x, 34.9, 0.8, 2.86] as const);
const WATER_LEVEL = 0.048;

type Foot = readonly [x: number, z: number];

/** Just outside the walls of westminster-palace and westminster-bridge. */
const RIVER_WALLS: readonly (readonly Foot[])[] = [
  [
    [-75, -40.68],
    [9.6, -40.68],
  ],
  [
    [9.57, -40.7],
    [9.57, -32.27],
    [14.63, -32.27],
  ],
  ...BRIDGE_PIERS.map(([middle]) =>
    Array.from({ length: 6 }, (_, i): Foot => {
      const angle = ((i - 2.5) * Math.PI) / 4;
      return [middle + 0.97 * Math.sin(angle), -32.48 + 0.97 * Math.cos(angle)];
    })
  ),
];

function paintedThames(surface: THREE.BufferGeometry, time: THREE.IUniform<number>) {
  const water = new THREE.Mesh(
    surface,
    new THREE.ShaderMaterial({
      uniforms: { time, tower: { value: new THREE.Vector2(CLOCK_X, CLOCK_DEPTH) } },
      vertexShader: `
      varying vec2 point;
      varying vec3 eye;
      void main(){
        point=vec2(position.x,-position.z);
        eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        eye=vec3(eye.x,-eye.z,eye.y-position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 point;
      varying vec3 eye;
      uniform vec2 tower;
      uniform float time;
      ${noise}
      ${ringedWaves}
      void main(){
        vec2 p=point;
        vec3 waves=ringedWaves(p,time);
        float swell=waves.x,chop=waves.y,grain=waves.z;
        float distortion=(swell-.5)*1.22+(chop-.5)*1.42+(grain-.5)*.78;
        float glint=smoothstep(.43,.86,.61*chop+.39*grain);
        float ray=(p.x-eye.x)/max(.1,p.y-eye.y);
        // From the ferry the near water lies behind the eye, where no light of the palace can reach it.
        float ahead=smoothstep(0.,4.,p.y-eye.y);
        float x=eye.x+ray*(tower.y-eye.y)+distortion*(.71+(tower.y-p.y)*.16);
        float h=eye.z*(tower.y-p.y)/max(.1,p.y-eye.y)+distortion*2.;
        float building=smoothstep(-47.,-42.,x)*(1.-smoothstep(12.,17.,x));
        float gold=building*smoothstep(.04,.86,noiseAt(vec2(x*.57,h*.37)));
        float lights=exp(-abs(mod(x+1.4,2.8)-1.4)*1.6);
        float shaft=exp(-abs(x-tower.x)*.33);
        float moon=exp(-abs(ray+.153+distortion*.073)*15.);
        vec3 c=vec3(.002,.011,.036)+vec3(.009,.038,.075)*(.25+swell*.43+glint);
        c+=ahead*vec3(1.1,.46,.12)*(.044+glint)*(.63*gold+shaft+.24*lights);
        c+=vec3(.36,.66,.94)*mix(.06,moon,ahead)*(.05+1.21*glint);
        c+=vec3(.012,.034,.03)*smoothstep(12.,17.,x)*chop;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  water.name = 'westminster-thames';
  markWater(water);
  return water;
}

export function westminsterNight(group: THREE.Group, quality: QualityTier) {
  const time = { value: 0 };
  function layer(name: string, width: number, height: number, y: number, z: number, fragment: string, phase = 0) {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader,
      uniforms: { time, phase: { value: phase } },
      fragmentShader: `
        varying vec2 vUv;
        uniform float time, phase;
        ${noise}
        ${fragment}
      `,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    plane.name = name;
    plane.position.set(0, y, z);
    group.add(plane);
    return plane;
  }

  layer(
    'midnight-moon',
    214,
    94,
    47,
    -72,
    `
    void main(){
      vec2 p=vUv*vec2(214.,94.);
      vec2 delta=p-vec2(96.,36.);
      float d=length(delta*vec2(1.,.93));
      float moon=1.-smoothstep(2.62,2.74,d);
      float halo=exp(-.14*d);
      vec2 q=p*vec2(.061,.198)+vec2(.045*time,0.);
      q.y+=noiseAt(q*.37)*.83;
      float cloud=.58*noiseAt(q)+.29*noiseAt(q*2.14)+.16*noiseAt(q*4.7)+.083*noiseAt(q*9.);
      float veil=smoothstep(.34,.74,cloud);
      float terrain=.32*noiseAt(p*1.27)+.14*noiseAt(p*3.4);
      vec3 light=vec3(.54,.8,1.)*(moon*(1.4-terrain)+halo*halo*.42);
      vec3 cloudColor=mix(vec3(.006,.013,.034),vec3(.12,.2,.28),halo)*(.36+cloud);
      float edge=smoothstep(0.,.16,min(vUv.x,1.-vUv.x))*smoothstep(0.,.21,vUv.y)*(1.-smoothstep(.78,1.,vUv.y));
      gl_FragColor=vec4(mix(light,cloudColor,veil*.79),edge*max(veil*.87,min(1.,moon+halo*3.)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  );

  const surface = new THREE.PlaneGeometry(158, 27).rotateX(-Math.PI / 2).translate(0, WATER_LEVEL, -27.6);
  group.add(
    quality === 'low'
      ? paintedThames(surface, time)
      : openWater('westminster-thames', surface, {
          body: NIGHT_TIDE,
          bank: CLOCK_DEPTH,
          chop: 0.09,
          flow: [0.4, 0],
          time,
          piers: BRIDGE_PIERS,
          disc: { at: [-0.153, 0.476], glow: new THREE.Color(1.5, 2.1, 2.7) },
        })
  );
  if (quality === 'high') group.add(tideMark(RIVER_WALLS, WATER_LEVEL, 0.75));
  // Independent wisps at three depths reveal and obscure the opposite shore.
  for (const [i, d] of [38, 29, 19].entries()) {
    const height = 9.7 - i * 2.11;
    const { material } = layer(
      'thames-fog',
      d * 3,
      height,
      height * 0.5,
      -d,
      `
      ${mistThinning}
      void main(){
        vec2 p=vUv*vec2(9.,2.)+vec2(phase*17.-time*(.063+.025*phase),0.);
        p.y+=.49*noiseAt(p*1.64+time*.065);
        float n=noiseAt(p)+.5*noiseAt(p*2.24-time*.081)+.24*noiseAt(p*5.61);
        float density=smoothstep(.46,1.23,n-.16*vUv.y)*(1.-smoothstep(.12,.97,vUv.y));
        float edge=smoothstep(0.,.17,min(vUv.x,1.-vUv.x))*smoothstep(0.,.24,vUv.y)*thinned();
        vec3 tone=mix(vec3(.4,.31,.22),vec3(.13,.18,.27),min(1.,phase+smoothstep(.06,.5,vUv.y)));
        gl_FragColor=vec4(tone,density*edge*(.5-.06*phase));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      i
    );
    material.vertexShader = mistVertex;
  }
  return time;
}

import * as THREE from 'three';
import { EYE } from './london-eye';
import { markRestless } from './mesh-flags';
import { noise } from './night-shaders';
import type { QualityTier } from './post-processing';
import { riverBoat } from './river-boat';
import { tideMark } from './tide-mark';
import { NIGHT_TIDE, openWater } from './water-surface';

export const BANK_DEPTH = 42;
export const QUAY = 7.5 * Math.SQRT2;
const WATER_LEVEL = 0.055;
const LAMP_HEIGHT = 3.28;

function vessel(ferry: boolean, quality: QualityTier) {
  const boat = riverBoat(ferry ? 'ferry' : 'launch', quality);
  boat.name = ferry ? 'river-clipper' : 'evening-launch';
  const size = ferry ? 1 : 0.65;
  boat.scale.setScalar(size);
  const track = new THREE.Vector4();
  function tick(t: number) {
    const a = ferry ? t * 0.103 - 0.61 : t * 0.076 + 3.05;
    const span = ferry ? 7.8 : 19.5;
    const x = span * Math.sin(a);
    const depth = (ferry ? 25 : 36) + 3.15 * Math.cos(a);
    const yaw = Math.atan2(-3.15 * Math.sin(a), span * Math.cos(a));
    boat.position.set(x, WATER_LEVEL + 0.035 * Math.sin(t * 2.35 + a), -depth);
    boat.rotation.set(0.023 * Math.sin(t * 1.64), yaw, 0.011 * Math.sin(t * 1.75), 'YXZ');
    track.set(x, depth, yaw, size);
  }
  tick(0);
  markRestless(boat);
  return { boat, tick, track };
}

function paintedThames(water: THREE.BufferGeometry, ferry: THREE.Vector4, launch: THREE.Vector4) {
  const surface = new THREE.Mesh(
    water,
    new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        bank: { value: BANK_DEPTH },
        eye: { value: new THREE.Vector4(EYE.x, EYE.y - WATER_LEVEL, EYE.depth, EYE.radius) },
        tilt: { value: new THREE.Vector2(Math.cos(EYE.yaw), Math.sin(EYE.yaw)) },
        ferry: { value: ferry },
        launch: { value: launch },
      },
      vertexShader: `
        varying vec2 point;
        varying vec3 viewer;
        void main(){
          point=vec2(position.x,-position.z);
          viewer=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz*vec3(1.,1.,-1.);
          viewer=vec3(viewer.x,viewer.z,viewer.y-position.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
      varying vec2 point;
      varying vec3 viewer;
      uniform float bank,time;
      uniform vec4 eye,ferry,launch;
      uniform vec2 tilt;
      ${noise}

      // Rotate the wake into the vessel’s heading. Reflect its cabin towards the viewer.
      vec3 boatLight(vec4 boat,vec2 ray,float ripple,float glint){
        vec2 d=point-boat.xy;
        vec2 dir=vec2(cos(boat.z),sin(boat.z));
        vec2 p=vec2(dot(d,dir),dot(d,vec2(-dir.y,dir.x)))/boat.w;
        float stern=-p.x-3.2;
        float wash=abs(p.y)-.64-stern*.21+ripple*.38;
        float wake=(1.-smoothstep(.02,.39,abs(wash)))*smoothstep(-.9,.8,stern)*(1.-smoothstep(1.,6.,stern));
        float dx=point.x-ray.x*d.y-boat.x+ripple*.48;
        float trail=(1.-smoothstep(.5,3.4,abs(dx)/boat.w))*exp(-abs(d.y)*.45/boat.w)*step(d.y,0.);
        return vec3(.61,.81,1.)*wake*(.24+glint)+vec3(.86,.48,.2)*trail*(.22+glint);
      }
      void main(){
        vec2 p=point;
        vec2 ray=(point-viewer.xy)/max(.15,point.y-viewer.y);
        float chop=noiseAt(p*vec2(1.2,9.)+vec2(-time*.51,time*.72));
        float swell=noiseAt(p*vec2(.59,3.)+vec2(time*.34,-time*.54));
        float grain=noiseAt(p*vec2(4.5,22.)+time*.84);
        float ripple=(chop-.5)*1.35+(swell-.5)*.94+(grain-.5)*.65;
        float glint=smoothstep(.46,.86,.61*chop+.39*grain);
        float distanceToBank=bank-point.y;
        float far=1.-smoothstep(1.,31.,distanceToBank);
        vec3 water=mix(vec3(.008,.013,.036),vec3(.08,.04,.1),far);
        water*=1.+.5*swell+ripple*.9;
        float blur=.33+(1.-far)*1.15;
        float x=point.x+ray.x*distanceToBank+ripple*blur*1.28;
        float lamp=floor(x/3.+.5);
        float stripe=abs(x-3.*lamp);
        vec3 light=mix(vec3(2.7,1.15,.25),vec3(.12,.9,2.7),step(.5,cos(lamp*2.0944)));
        float broken=.045+glint*2.2;
        water+=light*broken*exp(-stripe*4.7)*(.17+far*.76);
        water+=vec3(1.5,.68,.28)*exp(-abs(x+17.6)*.68)*broken;
        // Project the tilted rim into the waves without a second render of the scene.
        float ex=(point.x-eye.x+ray.x*(eye.z-point.y))/(tilt.x-ray.x*tilt.y);
        float ey=viewer.z*(eye.z+ex*tilt.y-point.y)/max(.15,point.y-viewer.y);
        vec2 reflected=vec2(ex,ey-eye.y)+blur*vec2(ripple*2.3,(grain-.5)*4.);
        float rim=abs(length(reflected)-eye.w);
        water+=vec3(2.3,.05,.68)*exp(-rim*1.35)*(.09+glint);
        water+=vec3(.11,.008,.06)*exp(-rim*.51);
        water+=boatLight(ferry,ray,ripple,glint)+boatLight(launch,ray,ripple,glint);
        gl_FragColor=vec4(max(vec3(.001),water),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  surface.name = 'thames';
  return surface;
}

/** Too fine for the mirror, so the water draws them itself: the lamps must match far-bank.ts. */
const SHORE_LIGHTS = `
  vec3 waterLights(vec2 at, float ray, float rise, vec2 tilt) {
    float range = ${EYE.depth.toFixed(1)} - at.y;
    vec2 rim = vec2(at.x + ray * range + tilt.x * 5. + ${(-EYE.x).toFixed(1)}, rise * range - ${EYE.y.toFixed(1)});
    vec3 glow = vec3(1.35, .2, .8) * exp(-abs(length(rim) - ${EYE.radius.toFixed(2)}) * .8);
    range = ${BANK_DEPTH.toFixed(1)} - at.y;
    vec2 on = vec2(at.x + ray * range + tilt.x * 4., rise * range - ${LAMP_HEIGHT.toFixed(2)});
    float lamp = floor(on.x / 3. + .5);
    vec3 globe = mix(vec3(1., .56, .2), vec3(.5, .74, 1.), step(abs(mod(lamp, 3.)), .5));
    return glow + globe * 4.2 * exp(-abs(on.x - lamp * 3.) * 3.2 - abs(on.y) * .55) * step(abs(lamp), 10.5);
  }`;

export function thames(quality: QualityTier) {
  const group = new THREE.Group();
  const clipper = vessel(true, quality);
  const launch = vessel(false, quality);
  const length = BANK_DEPTH - QUAY;
  const water = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-length, WATER_LEVEL, -BANK_DEPTH),
    new THREE.Vector3(0, WATER_LEVEL, -QUAY),
    new THREE.Vector3(length, WATER_LEVEL, -BANK_DEPTH),
  ]);
  if (quality === 'high') water.computeVertexNormals();
  const boat = { hull: [3.9, 0.75, 1.9], cabin: new THREE.Color(1.5, 0.62, 0.17) } as const;
  const surface =
    quality === 'low'
      ? paintedThames(water, clipper.track, launch.track)
      : openWater('thames', water, {
          body: NIGHT_TIDE,
          bank: BANK_DEPTH + 4,
          chop: 0.075,
          flow: [0.35, 0],
          vessels: {
            ferry: { track: clipper.track, paint: 0x153868, ...boat },
            launch: { track: launch.track, paint: 0xb12038, ...boat },
          },
          lights: { glsl: SHORE_LIGHTS, uniforms: {} },
          disc: { at: [-0.31, 0.13], glow: new THREE.Color(2.6, 1.05, 0.4) },
        });
  group.add(surface, clipper.boat, launch.boat);
  if (quality === 'high') {
    const farWall = [-length, length].map((x) => [x, 0.04 - BANK_DEPTH] as const);
    group.add(tideMark([farWall], WATER_LEVEL, 0.8));
  }
  function tick(t: number) {
    clipper.tick(t);
    launch.tick(t);
    surface.material.uniforms.time.value = t;
  }
  return { group, tick };
}

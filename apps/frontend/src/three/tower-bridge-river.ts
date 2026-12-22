import * as THREE from 'three';
import { noise } from './night-shaders';
import { BRIDGE_DEPTH, DECK, HALF_GAP, RIVER_LEVEL } from './tower-bridge-ships';
import { TOWER_CENTER } from './tower-bridge-structure';

// Project the reflected sightline onto the bridge elevation. Both lifting leaves
// and the navigation lights follow their actual transforms, even in the film camera.
export function bridgeRiver(steamer: THREE.Vector4, launch: THREE.Vector4) {
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 86),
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
        p=position.xy+vec2(0.,57.);
        eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        eye.y+=57.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      varying vec3 eye;
      uniform float time,angle;
      uniform vec4 bridge,steamer,launch;
      ${noise}
      vec3 wake(vec4 boat,float ray,float wave,float sparkle){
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
        return (vec3(.24,.59,1.)*(foam+.26*shadow)+vec3(2.1,.78,.17)*beam)*(.22+sparkle);
      }
      void main(){
        float chop=noiseAt(p*vec2(1.21,10.3)+vec2(.42*time,-.82*time));
        float swell=noiseAt(p*vec2(.46,3.87)+vec2(-.41*time,.54*time));
        float grain=noiseAt(p*vec2(3.7,27.)+time*.64);
        float wave=(chop-.5)*1.63+(swell-.5)*1.4+(grain-.5)*.52;
        float shimmer=smoothstep(.46,.85,.67*chop+.33*grain);
        float ray=(p.x-eye.x)/max(.1,p.y-eye.y);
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
        vec3 light=vec3(.015,.24,2.4)*(.084+glow+pillar*.49);
        light+=vec3(.36,1.47,2.96)*(pillar*.64+.46*glow);
        light+=vec3(1.96,1.14,.51)*(tower+.42*amber);
        light+=vec3(1.9,.03,.07)*exp(-abs(x-bridge.z+bridge.z*dir.x)*2.)*sin(angle);
        c+=light*(.022+shimmer*.83)*(1.-smoothstep(39.,54.,p.y))*(.41+.59*swell);
        c+=vec3(.44,.61,.92)*exp(-abs(ray+.037+wave*.063)*23.)*shimmer;
        c+=wake(steamer,ray,wave,shimmer)+wake(launch,ray,wave,shimmer);
        c=mix(c,vec3(.016,.037,.11),smoothstep(62.,95.,p.y));
        gl_FragColor=vec4(max(c,vec3(0.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  water.name = 'bridge-river';
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, RIVER_LEVEL, -57);
  return water;
}

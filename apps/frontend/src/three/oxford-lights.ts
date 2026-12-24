import * as THREE from 'three';
import { LED_PANEL } from './led-panel';

export const RADIUS = 15;
export const CENTRE = 32.3;
const height = 12;

// Share the animated light pattern between the LED ribbon and its reflection.
const neon = `
  uniform sampler2D front;
  uniform float time;
  vec3 illumination(vec2 p) {
    vec3 ink=texture2D(front,p).rgb;
    float band=1.-smoothstep(.132,.145,abs(p.y-.54));
    float wave=cos(26.*abs(p.x-.5)+time*2.6+p.y*3.);
    float sweep=pow(max(wave,0.),6.)*band;
    vec3 tint=mix(vec3(1.,.008,.16),vec3(.006,.46,1.),smoothstep(.38,.62,p.x));
    float sides=smoothstep(.19,.29,abs(p.x-.5));
    return ink*(1.16+band*.74+sweep*1.72*sides)+tint*band*sides*(.05+sweep*.23);
  }`;

const vertexShader = `
  varying vec2 vUv;
  void main(){
    vUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;

type Uniforms = Record<'time' | 'front', THREE.IUniform>;

function paintedFront(uniforms: Uniforms) {
  const facade = new THREE.Mesh(
    new THREE.CylinderGeometry(RADIUS, RADIUS, height, 80, 1, true, -Math.PI / 4, Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      ${neon}
      void main(){
        gl_FragColor=vec4(illumination(vUv),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  facade.name = 'oxford-painted-front';
  facade.position.set(0, height / 2, -CENTRE);
  return facade;
}

const SCREEN = { foot: 4.98, height: 2.98, out: 0.27, span: 1.5 } as const;

function lampScreen(uniforms: Uniforms) {
  const width = SCREEN.span * (RADIUS + SCREEN.out);
  const screen = new THREE.Mesh(
    new THREE.CylinderGeometry(
      RADIUS + SCREEN.out,
      RADIUS + SCREEN.out,
      SCREEN.height,
      80,
      1,
      true,
      -SCREEN.span / 2,
      SCREEN.span
    ),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D front;
      uniform float time;
      ${LED_PANEL}
      void main(){
        vec2 lamps=vec2(${Math.round(width / 0.055)}.,${Math.round(SCREEN.height / 0.055)}.);
        vec2 p=ledCell(vUv,lamps);
        vec3 ink=texture2D(front,p).rgb;
        float wave=cos(26.*abs(p.x-.5)+time*2.6+p.y*1.1);
        float sweep=pow(max(wave,0.),6.)*smoothstep(.19,.29,abs(p.x-.5));
        vec3 tint=mix(vec3(1.,.008,.16),vec3(.006,.46,1.),smoothstep(.38,.62,p.x));
        vec3 light=ink*(1.75+sweep*1.5)+tint*sweep*.2;
        gl_FragColor=vec4(light*ledGlow(vUv,lamps,vec2(18.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  screen.name = 'oxford-ribbon';
  screen.position.set(0, SCREEN.foot + SCREEN.height / 2, -CENTRE);
  return screen;
}

export function addOxfordLights(group: THREE.Group, front: THREE.Texture, fine: boolean) {
  const time = { value: 0 };
  const uniforms = { time, front: { value: front } };
  group.add(fine ? lampScreen(uniforms) : paintedFront(uniforms));

  // Intersect each reflected view ray with the actual curved frontage. Positive
  // depth runs from the camera towards the shops in this local coordinate frame.
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(31, CENTRE),
    new THREE.ShaderMaterial({
      uniforms: {
        ...uniforms,
        centre: { value: CENTRE },
        radius: { value: RADIUS },
        height: { value: height },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 ground;
        varying vec3 ray;
        void main(){
          vec4 world=modelMatrix*vec4(position,1.);
          vec3 sight=world.xyz-cameraPosition;
          ray=vec3(dot(sight,modelMatrix[0].xyz),-sight.y,dot(sight,modelMatrix[1].xyz));
          ground=position.xy;
          gl_Position=projectionMatrix*viewMatrix*world;
        }`,
      fragmentShader: `
        varying vec2 ground;
        varying vec3 ray;
        uniform float centre,radius,height;
        ${neon}
        float hash(vec2 p){
          vec3 q=fract(p.xyx*.1031);
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float grain(vec2 p){
          vec2 i=floor(p),f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                     mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
        }
        void main(){
          vec2 p=ground-vec2(0.,centre*.5);
          vec3 r=ray/max(length(ray),.001);
          float b=dot(p,r.xz),a=dot(r.xz,r.xz);
          float h=b*b-a*(dot(p,p)-radius*radius);
          float t=(-b-sqrt(max(h,0.)))/max(a,.001);
          vec2 hit=p+r.xz*t;
          float g=grain(p*vec2(9.,91.));
          float wet=smoothstep(.14,.8,.6*grain(p*1.8)+.4*g);
          float ripple=grain(p*vec2(4.,29.)+time*.17);
          vec2 uv=vec2(.5+atan(hit.x,-hit.y)/1.570796,t*r.y/height);
          uv+=(vec2(g,ripple)-.5)*vec2(.082,.42)*(1.4-.75*wet);
          float mask=smoothstep(0.,36.,h)*smoothstep(0.,2.,t)*smoothstep(.1,1.,r.z);
          mask*=1.-smoothstep(.43,.5,abs(uv.x-.5));
          mask*=1.-smoothstep(.85,1.,uv.y);
          vec3 light=illumination(clamp(uv,0.,1.));
          vec3 spill=mix(vec3(.53,.003,.11),vec3(.002,.25,.56),smoothstep(-1.,1.,p.x));
          gl_FragColor=vec4(light*.66+spill*.25,mask*(.075+.68*wet));
        }`,
    })
  );
  road.name = 'neon-reflection';
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.076, -CENTRE / 2);
  group.add(road);

  // Rooftop searchlights fade out into the haze, behind the cornice.
  const shafts = new THREE.PlaneGeometry(6, 28);
  shafts.translate(0, 14, 0);
  const beams = [-1, 1].map((side) => {
    const beam = new THREE.Mesh(
      shafts,
      new THREE.ShaderMaterial({
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexShader,
        uniforms: { colour: { value: new THREE.Color(side < 0 ? 0xff62cc : 0x49dbff) } },
        fragmentShader: `
        varying vec2 vUv;
        uniform vec3 colour;
        void main(){
          float d=abs(vUv.x-.5)/(.04+.46*vUv.y);
          float alpha=(1.-smoothstep(.03,1.,d))*(1.-smoothstep(.05,1.,vUv.y));
          gl_FragColor=vec4(colour,alpha*.26);
        }`,
      })
    );
    beam.name = 'oxford-searchlight';
    beam.position.set(side * 5, 11.6, -22);
    group.add(beam);
    return beam;
  });
  function update(t: number) {
    time.value = t;
    beams[0].rotation.z = 0.46 + 0.39 * Math.sin(t * 0.51);
    beams[1].rotation.z = -0.42 + 0.38 * Math.cos(t * 0.45);
  }
  update(0);
  return update;
}

import * as THREE from 'three';
import { type LampMark, markLamp } from './lamp-light';
import { mistThinning, mistVertex } from './mist-cards';
import { noise, vertexShader } from './night-shaders';
import { lampHalo } from './station-textures';

export const LAMPS = { x: 5.83, z: -13.65, height: 4 };

function paintedGlints(front: number) {
  const glints = new THREE.Mesh(
    new THREE.PlaneGeometry(20, front),
    new THREE.ShaderMaterial({
      uniforms: { lamp: { value: new THREE.Vector2(LAMPS.x, -LAMPS.z) }, front: { value: front } },
      depthWrite: false,
      transparent: true,
      blending: THREE.AdditiveBlending,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform vec2 lamp;
      uniform float front;
      ${noise}
      void main(){
        vec2 p=vec2((vUv.x-.5)*20.,vUv.y*front);
        float grain=noiseAt(p*vec2(9.,90.));
        float wet=noiseAt(p*vec2(2.,5.))*.58+grain*.42;
        float taper=p.y/lamp.y;
        float x=abs(p.x)+(grain-.5)*.68;
        float d=(x-lamp.x*taper)/(taper+.22);
        float streak=exp(-d*d*2.7)*smoothstep(.06,.26,taper)*(1.-smoothstep(.69,1.,taper));
        float door=exp(-x*x*.92)*smoothstep(.2,.6,vUv.y)*(1.-smoothstep(.74,.91,vUv.y));
        gl_FragColor=vec4(vec3(1.,.44,.1)*(streak+door*.34),smoothstep(.32,.9,wet)*.73);
      }`,
    })
  );
  glints.rotation.x = -Math.PI / 2;
  glints.position.set(0, 0.075, -front / 2);
  glints.name = 'painted-glow';
  return glints;
}

function paleMoon(time: THREE.IUniform<number>) {
  const moon = new THREE.Mesh(
    new THREE.PlaneGeometry(17.5, 17.5),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { time },
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      void main(){
        vec2 p=vUv-.5;
        float d=length(p);
        vec2 q=p*vec2(4.,15.)+vec2(time*.034,0.);
        float haze=noiseAt(q)+.45*noiseAt(q*2.4);
        float disk=1.-smoothstep(.084,.09,d);
        float light=disk*1.55+exp(-d*10.)*.68;
        gl_FragColor=vec4(.63,.88,1.,1.-smoothstep(.34,.5,d));
        gl_FragColor.rgb*=light*(1.-.61*haze);
      }`,
    })
  );
  moon.name = 'set-sky';
  moon.position.set(-27, 27.5, -35);
  moon.lookAt(0, 1.7, 0);
  return moon;
}

function chimneySmoke(time: THREE.IUniform<number>, front: number) {
  const smoke = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 6),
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
        float h=vUv.y;
        vec2 p=vec2(vUv.x-.32-h*.44,h-time*.093);
        float cloud=noiseAt(p*5.)+.46*noiseAt(p*12.);
        float drift=p.x+.06*h*sin(time*.74-h*9.);
        float plume=1.-smoothstep(.01,.067+h*.28,abs(drift));
        gl_FragColor=vec4(.26,.36,.43,.32*cloud*plume*(1.-h)*smoothstep(0.,.09,h));
      }`,
    })
  );
  smoke.position.set(-3.66, 16.2, -front - 1.4);
  return smoke;
}

function mist(time: THREE.IUniform<number>, depths: readonly number[]) {
  const card = new THREE.PlaneGeometry(26, 3.4);
  return depths.map((depth, layer) => {
    const bank = new THREE.Mesh(
      card,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time, layer: { value: layer } },
        vertexShader: mistVertex,
        fragmentShader: `
        varying vec2 vUv;
        uniform float time,layer;
        ${noise}
        ${mistThinning}
        void main(){
          vec2 p=vUv*vec2(6.,2.8)+vec2(layer*9.-time*(.06+layer*.048),0.);
          float w=noiseAt(p)+.5*noiseAt(p*2.7+time*.044)+.21*noiseAt(p*6.);
          float x=abs(vUv.x-.5);
          float mask=(1.-smoothstep(.3,.5,x))*(.39+smoothstep(.02,.21,x)*.61);
          float density=smoothstep(.08,1.32,w-vUv.y*1.41);
          float foot=smoothstep(.0,.42,vUv.y+(w-.85)*.16)*smoothstep(0.,.14,vUv.y)*(1.-smoothstep(.8,1.,vUv.y));
          gl_FragColor=vec4(.27,.44,.5,density*mask*foot*thinned()*.46);
        }`,
      })
    );
    bank.name = 'street-mist';
    bank.position.set(0, 1.7, depth);
    return bank;
  });
}

export function nightAir(group: THREE.Group, front: number, painted: boolean) {
  const time = { value: 0 };
  const halo = lampHalo();
  const dots = new THREE.BufferGeometry();
  const lights: LampMark[] = [];
  const at: number[] = [];
  for (const side of [-1, 1]) {
    const lamp = { x: side * LAMPS.x, y: LAMPS.height + 0.28, z: LAMPS.z };
    at.push(lamp.x, lamp.y, lamp.z + 0.3);
    lights.push(markLamp(group, { colour: 0xffb05a, intensity: 0.75, reach: 11, size: 0.4, key: true }, lamp));
  }
  dots.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  const bloom = new THREE.Points(
    dots,
    new THREE.PointsMaterial({
      size: 4.7,
      map: halo,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: painted ? 0.77 : 0.4,
    })
  );
  group.add(
    bloom,
    paleMoon(time),
    chimneySmoke(time, front),
    ...mist(time, painted ? [-15.7, -8.9] : [-20.6, -15.7, -10.4])
  );
  if (painted) group.add(paintedGlints(front));
  return {
    halo,
    tick(t: number) {
      time.value = t;
      lights.forEach((light, i) => {
        light.intensity = 0.75 + 0.035 * Math.sin(t * 3.1 + i) + 0.02 * Math.sin(t * 8.7 + i);
      });
    },
  };
}

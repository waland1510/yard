import * as THREE from 'three';
import { lampHalo } from './station-textures';

const noise = `
  float hash(vec2 p) {
    vec3 q = fract(p.xyx * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noiseAt(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }`;
const vertexShader = `
  varying vec2 vUv;
  void main(){
    vUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;

export function addNightAir(group: THREE.Group, front: number, iron: THREE.Material, glow: THREE.Material) {
  const time = { value: 0 };
  const halo = lampHalo();
  const lamps: number[] = [];
  const lights: THREE.PointLight[] = [];
  const lampX = 5.83;
  const lampDepth = 13.65;
  for (const side of [-1, 1]) {
    const x = side * lampX;
    function turn(y: number, top: number, base: number, height: number, mat: THREE.Material, sides = 10) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, base, height, sides), mat);
      mesh.position.set(x, y, -lampDepth);
      group.add(mesh);
    }
    turn(0.43, 0.13, 0.23, 0.81, iron);
    turn(1.99, 0.049, 0.091, 2.62, iron);
    turn(0.86, 0.18, 0.17, 0.14, iron);
    turn(3.23, 0.26, 0.068, 0.23, iron);
    turn(3.69, 0.32, 0.21, 0.72, glow, 4);
    for (const dx of [-1, 1]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.74, 0.046), iron);
      bar.position.set(x + dx * 0.252, 3.7, -lampDepth);
      bar.rotation.z = -dx * 0.14;
      group.add(bar);
    }
    turn(4.16, 0.056, 0.46, 0.28, iron, 4);
    turn(4.4, 0.01, 0.073, 0.25, iron);
    lamps.push(x, 3.71, -lampDepth + 0.38);
    const light = new THREE.PointLight(0xffab50, 24, 8);
    light.position.set(x, 3.58, -lampDepth);
    group.add(light);
    lights.push(light);
  }
  const doorway = new THREE.PointLight(0xffb761, 15, 5.8);
  doorway.position.set(0, 2.85, -front + 2.05);
  group.add(doorway);
  const dots = new THREE.BufferGeometry();
  dots.setAttribute('position', new THREE.Float32BufferAttribute(lamps, 3));
  const bloom = new THREE.Points(
    dots,
    new THREE.PointsMaterial({
      size: 4.7,
      map: halo,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.77,
    })
  );
  group.add(bloom);

  // Break up the reflected lamp columns with fine crosswise ripples.
  const glints = new THREE.Mesh(
    new THREE.PlaneGeometry(20, front),
    new THREE.ShaderMaterial({
      uniforms: { lamp: { value: new THREE.Vector2(lampX, lampDepth) }, front: { value: front } },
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
  group.add(glints);

  // A pale moon seen through ragged cloud above the western chimney.
  const moon = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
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
  moon.position.set(-15.7, 23, -35);
  moon.lookAt(0, 1.7, 0);
  group.add(moon);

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
  smoke.position.set(-3.66, 15.66, -front - 0.92);
  group.add(smoke);

  // Low layers move at different speeds, with a clear pocket at the steps.
  const fog = new THREE.PlaneGeometry(26, 3.4);
  for (const layer of [0, 1]) {
    const mist = new THREE.Mesh(
      fog,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time, layer: { value: layer } },
        vertexShader,
        fragmentShader: `
        varying vec2 vUv;
        uniform float time,layer;
        ${noise}
        void main(){
          vec2 p=vUv*vec2(6.,2.8)+vec2(layer*9.-time*(.06+layer*.048),0.);
          float w=noiseAt(p)+.5*noiseAt(p*2.7+time*.044)+.21*noiseAt(p*6.);
          float x=abs(vUv.x-.5);
          float mask=(1.-smoothstep(.33,.5,x))*(.39+smoothstep(.02,.21,x)*.61);
          float density=smoothstep(.08,1.32,w-vUv.y*1.41);
          gl_FragColor=vec4(.29,.49,.54,density*mask*.42);
        }`,
      })
    );
    mist.name = 'street-mist';
    mist.position.set(0, 1.7, -15.7 + layer * 6.8);
    group.add(mist);
  }
  return {
    halo,
    tick(t: number) {
      time.value = t;
      lights.forEach((light, i) => {
        light.intensity = 24 + 1.2 * Math.sin(t * 3.1 + i) + 0.64 * Math.sin(t * 8.7 + i);
      });
    },
  };
}

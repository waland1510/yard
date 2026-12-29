import * as THREE from 'three';
import { seasonNow } from './foliage-season';
import { type LampMark, markLamp } from './lamp-light';
import { markWater } from './mesh-flags';
import { mistThinning, mistVertex } from './mist-cards';
import { noise, vertexShader } from './night-shaders';
import { openWater } from './water-surface';

const MOAT = { across: 74, deep: 14.2, middle: -14.9, level: 0.026 };

const clearMoat = (time: THREE.IUniform<number>) =>
  openWater(
    'moat',
    new THREE.PlaneGeometry(MOAT.across, MOAT.deep).rotateX(-Math.PI / 2).translate(0, MOAT.level, MOAT.middle),
    { body: 0x1d2a24, bank: 15, chop: 0.05, flow: [0.06, 0.02], time }
  );

export function towerNight(group: THREE.Group, paintFirelight: boolean) {
  const time = { value: 0 };
  const fly = circlingRavens(group);
  const fires: LampMark[] = [];
  function veil(name: string, w: number, h: number, x: number, y: number, z: number, fragment: string, phase = 0) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { time, phase: { value: phase } },
      transparent: true,
      depthWrite: false,
      vertexShader,
      fragmentShader: `
        varying vec2 vUv;
        uniform float time,phase;
        ${noise}
        ${fragment}`,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    plane.name = name;
    plane.position.set(x, y, z);
    group.add(plane);
    return plane;
  }

  // The moon and the cloud bank share the same moving density field.
  veil(
    'winter-moon',
    144,
    60,
    0,
    30,
    -62,
    `
    void main(){
      vec2 p=vUv*vec2(144.,60.);
      vec2 lunar=p-vec2(39.,38.);
      float d=length(vec2(lunar.x*.93,lunar.y*.87+lunar.x*.11));
      vec2 q=p*vec2(.06,.19)+vec2(time*.045,0.);
      float n=noiseAt(q)+.56*noiseAt(q*2.2)+.28*noiseAt(q*4.9)+.13*noiseAt(q*10.);
      float cover=smoothstep(.6,1.42,n);
      float moon=1.-smoothstep(4.05,4.21,d);
      float halo=exp(-.115*d);
      vec3 cloud=mix(vec3(.008,.017,.042),vec3(.13,.23,.32),halo)*n;
      float fade=smoothstep(0.,.1,min(vUv.x,1.-vUv.x))*(1.-smoothstep(.75,1.,vUv.y));
      vec3 light=vec3(.56,.8,1.)*(moon*(2.4-.58*noiseAt(p*1.3))+halo*.72);
      gl_FragColor=vec4(mix(light,cloud,cover*.78),fade*max(cover*.86,min(1.,moon+halo*3.)));
    }`
  );

  // Different speeds and heights keep the low banks from reading as one flat sheet.
  for (const [i, depth] of [28, 16, 10, 5].entries()) {
    const height = [8, 4.6, 2.7, 1.35][i];
    const { material } = veil(
      'rolling-fog',
      depth * 3,
      height,
      0,
      height * 0.5,
      -depth,
      `
      ${mistThinning}
      void main(){
        vec2 p=vec2(vUv.x*10.+phase*29.-time*(.07+phase*.023),vUv.y*2.);
        p.y+=.29*sin(p.x*2.+time*.5);
        float n=noiseAt(p)+.55*noiseAt(p*2.32+time*.071)+.22*noiseAt(p*5.8);
        float edge=(1.-smoothstep(.04,.96,vUv.y))*smoothstep(0.,.2,vUv.y);
        float vapor=smoothstep(.24,1.28,n-.24*vUv.y)*edge;
        float w=smoothstep(0.,.15,min(vUv.x,1.-vUv.x))*thinned();
        gl_FragColor=vec4(.24,.41,.59,w*vapor*(.53-phase*.08));
      }`,
      i
    );
    material.vertexShader = mistVertex;
  }

  const wet = seasonNow()?.season !== 'winter';
  if (paintFirelight) {
    const water = veil(
      'moat',
      MOAT.across,
      MOAT.deep,
      0,
      MOAT.level,
      MOAT.middle,
      `
    void main(){
      vec2 p=(vUv-.5)*vec2(74.,14.2);
      float rip=noiseAt(p*vec2(1.,10.)+time*.39)+.5*noiseAt(p*vec2(5.,39.)-time*.51);
      float beam=exp(-pow(abs(p.x+7.+rip*2.),2.)*.23);
      vec3 c=vec3(.012,.03,.052)+vec3(.12,.23,.34)*beam*smoothstep(.53,1.4,rip);
      c+=vec3(.022,.044,.071)*rip;
      c+=vec3(.92,.27,.027)*exp(-abs(abs(p.x)-3.-rip))*smoothstep(.69,1.38,rip);
      gl_FragColor=vec4(c,1.);
    }`
    );
    water.rotation.x = -Math.PI / 2;
    water.material.transparent = false;
    water.material.depthWrite = true;
    markWater(water);
  } else group.add(clearMoat(time));
  if (paintFirelight && wet) {
    const reflection = veil(
      'firelight',
      12,
      19,
      0,
      0.195,
      -10,
      `
      void main(){
        vec2 p=vec2(abs(vUv.x-.5)*12.,.5+vUv.y*19.);
        float wet=noiseAt(p*vec2(5.,86.))*.65+noiseAt(p*vec2(12.,47.)+time*.74)*.35;
        float dx=p.x+.75*(wet-.5);
        float stripe=exp(-5.*pow(abs(dx-.2475*p.y),2.))*(1.-smoothstep(6.,9.,p.y));
        stripe+=exp(-3.*pow(abs(dx-.175*p.y),2.))*smoothstep(5.,14.,p.y);
        gl_FragColor=vec4(1.,.34,.047,stripe*smoothstep(.33,.96,wet)*.73*smoothstep(1.,4.,p.y));
      }`
    );
    reflection.rotation.x = -Math.PI / 2;
    reflection.material.blending = THREE.AdditiveBlending;
  }

  function torch(x: number, y: number, z: number) {
    const index = fires.length;
    fires.push(markLamp(group, { colour: 0xff9a48, intensity: 0.6, reach: 10, size: 0.35 }, { x, y: y + 0.31, z }));
    const flame = veil(
      'torch-flame',
      3.7,
      4,
      x,
      y + 0.48,
      z + 0.12,
      `
      void main(){
        vec2 p=(vUv-.5)*vec2(3.7,4.)+vec2(0.,.48);
        float t=time+phase;
        float h=max(0.,p.y);
        vec2 q=vec2(p.x*5.,h*3.-t*4.6);
        float curl=noiseAt(q)+.49*noiseAt(q*2.1);
        float x=p.x-.09*h+.17*h*sin(9.*h-t*6.)+.087*(curl-.72);
        float field=1.-length(vec2(x*4.45,(h-.16)*1.12))+(.36+h*.61)*(curl-.76);
        float fire=smoothstep(-.1,.15,field)*smoothstep(-.15,.03,p.y);
        vec3 color=mix(vec3(3.4,.33,.015),vec3(5.,2.45,.26),smoothstep(.04,.67,field));
        float glow=exp(-length(p-vec2(0.,.37))*3.4)*(.58+.22*curl);
        float sparks=0.;
        for(int i=0;i<8;i++){
          float id=float(i);
          float a=fract(t*(.59+.031*id)+id*.618);
          vec2 pos=vec2(.19*sin(t*3.+id*23.)+a*(.24+.29*sin(id*7.)),.2+a*1.84);
          sparks+=(1.-smoothstep(.002,.026,length((p-pos)*vec2(1.,.48))))*(1.-a);
        }
        gl_FragColor=vec4(color*fire+vec3(1.,.21,.014)*(glow+sparks*4.),1.);
      }`,
      index * 3.17
    );
    flame.material.blending = THREE.AdditiveBlending;
    flame.renderOrder = 2;
  }

  function tick(t: number) {
    time.value = t;
    fly(t);
    fires.forEach((light, i) => {
      const phase = t + i * 3.17;
      light.intensity =
        0.6 + 0.11 * Math.sin(13 * phase) + 0.075 * Math.sin(23.7 * phase) + 0.055 * Math.cos(5.1 * phase);
    });
  }
  return { torch, tick };
}

// A small flock wheels around the keep, alternating short wing beats with long glides.
function circlingRavens(group: THREE.Group) {
  const feather = new THREE.MeshBasicMaterial({ color: 0x080e17, side: THREE.DoubleSide, fog: false });
  const wing = new THREE.BufferGeometry();
  wing.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [0, 0, -0.24, 0.52, 0.12, -0.35, 1.17, 0.07, 0.17, 0.58, 0.08, 0.16, 0, 0, 0.15],
      3
    )
  );
  wing.setIndex([0, 1, 3, 1, 2, 3, 0, 3, 4]);
  const body = new THREE.SphereGeometry(1, 7, 5);
  const flock = [0, 0.17, 0.36, 0.47, 0.72].map((offset, i) => {
    const bird = new THREE.Group();
    bird.name = 'raven';
    bird.scale.setScalar(0.76);
    const torso = new THREE.Mesh(body, feather);
    torso.scale.set(0.15, 0.14, 0.55);
    const left = new THREE.Mesh(wing, feather);
    const right = new THREE.Mesh(wing, feather);
    left.scale.x = -1;
    bird.add(torso, left, right);
    group.add(bird);
    return (t: number) => {
      const a = t * 0.183 + offset - 2.26;
      const beat = t * 11 + i * 4;
      const radius = 17.6 + i * 0.64;
      bird.position.set(radius * Math.sin(a), 17.6 + i * 0.69 + 1.65 * Math.sin(a * 3 + i), -39 + radius * Math.cos(a));
      bird.rotation.set(0.09 * Math.sin(2 * a), -a - Math.PI / 2, 0.29 + 0.2 * Math.sin(3 * a));
      const flap = 0.17 + Math.sin(beat) * 0.77 * Math.max(0, Math.cos(2 * t + i));
      left.rotation.z = -flap;
      right.rotation.z = flap;
    };
  });
  function fly(t: number) {
    for (const move of flock) move(t);
  }
  fly(0);
  return fly;
}

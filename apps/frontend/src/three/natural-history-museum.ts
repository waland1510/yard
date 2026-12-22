import * as THREE from 'three';
import { SCORE_LENGTH } from '../core/museum-score';
import { blueWhale } from './blue-whale';
import { paintTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { hintzeHall } from './hintze-hall';
import { landmarkDetails } from './landmark-details';
import { oceanProjection } from './museum-projection';
import { noise, vertexShader } from './night-shaders';
import { makeRng } from './rng';
import { streetCrowd } from './street-crowd';

function exhibit(group: THREE.Group, textures: THREE.Texture[]) {
  const { block, round, addTo } = landmarkDetails();
  const label = paintTexture(1024, 320, (ctx) => {
    ctx.fillStyle = '#081f33';
    ctx.fillRect(0, 0, 1024, 320);
    ctx.strokeStyle = ctx.fillStyle = '#f9d99b';
    ctx.strokeRect(12, 12, 1000, 296);
    ctx.textAlign = 'center';
    ctx.font = 'bold 133px Georgia, serif';
    ctx.fillText('H O P E', 512, 158);
    ctx.font = '56px Georgia,serif';
    ctx.fillText('T H E   B L U E   W H A L E', 512, 258);
  });
  textures.push(label);
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc862, emissive: 0x744015, metalness: 0.43 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b262e, emissive: 0x071122 });
  const velvet = new THREE.MeshStandardMaterial({ color: 0x98142a, emissive: 0x430a1b });
  block(dark, 0, 0.572, -9.74, 2.299, 1.02, 0.528);
  block(gold, 0, 0.792, -9.441, 2.419, 0.816, 0.11);
  block(
    new THREE.MeshBasicMaterial({ map: label, color: new THREE.Color(1.37, 1.22, 1.1) }),
    0,
    0.792,
    -9.373,
    2.35,
    0.746,
    0.06
  );
  block(dark, 0, 0.171, -9.762, 2.663, 0.21, 0.868);
  const knob = new THREE.SphereGeometry(1, 12, 9);
  const rope = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.425, 0, 0),
      new THREE.Vector3(0, -0.353, 0),
      new THREE.Vector3(1.425, 0, 0),
    ]),
    18,
    0.038,
    6,
    false
  );
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (1.889 + i * 2.85);
      block(gold, x, 0.606, -10, 0.054, 1.062, 0.054, 0, round);
      block(gold, x, 1.166, -10, 0.114, 0.114, 0.114, 0, knob);
      block(dark, x, 0.149, -10, 0.271, 0.127, 0.271, 0, round);
      if (i < 3) block(velvet, x + s * 1.425, 1.033, -10, 1, 1, 1, 0, rope);
    }
  }
  addTo(group);
}

function galleryLight(group: THREE.Group) {
  const time = { value: 0 };
  const sea = { value: 0 };
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.ShaderMaterial({
      uniforms: { time, sea },
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time,sea;
      ${noise}
      void main(){
        vec2 p=vec2((vUv.x-.5)*40.,vUv.y*40.+5.33);
        vec2 q=mat2(.707,.707,-.707,.707)*p;
        vec2 tile=floor(q);
        vec2 joint=abs(fract(q)-.5);
        float grain=noiseAt(p*vec2(9.,41.));
        float marble=noiseAt(q*1.73+grain*.4);
        vec3 base=mix(vec3(.071,.074,.119),vec3(.256,.176,.143),mod(tile.x+tile.y,2.));
        base*=.84+.26*hash(tile)+.18*marble;
        base*=1.-.48*smoothstep(.465,.5,max(joint.x,joint.y));
        float border=abs(abs(p.x)-5.72);
        if(border<.51)base=border>.411?vec3(.73,.456,.19):vec3(.101,.147,.186);
        float phase=p.y+.49*p.x+.16*sin(time*.37);
        float beam=1.-smoothstep(.84,2.04,abs(mod(phase,6.28)-3.14));
        float glass=smoothstep(.041,.133,abs(fract(phase*.63694)-.5));
        float gleam=abs(p.x+.49*(grain-.5))/p.y;
        vec3 light=vec3(1.,.594,.211)*(beam*glass*.43+exp(-gleam*10.)*.22);
        light+=vec3(.16,.48,.551)*exp(-abs(gleam-.597)*7.3)*grain;
        vec2 swell=p*.85+vec2(.44*time,.28*time);
        float ripple=noiseAt(swell+noiseAt(swell*.74-time*.42))*.74+noiseAt(swell*1.7+time*.11)*.26;
        float caustic=exp(-abs(ripple-.56)*26.);
        float tide=sea*(1.-smoothstep(5.,12.,abs(p.x)))*smoothstep(6.,11.,p.y);
        light=mix(light,vec3(.026,.308,.539)*(.64+caustic*.92),tide*.82);
        float shadow=1.-smoothstep(.2,1.,length((p-vec2(.32,9.8))*vec2(.459,1.12)));
        gl_FragColor=vec4((base+light*(.51+.57*grain))*(1.-shadow*.72),1.);
      }`,
    })
  );
  floor.position.set(0, 0.072, -25.33);
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  const rays = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 20),
    new THREE.ShaderMaterial({
      uniforms: { time },
      vertexShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      void main(){
        vec2 p=vUv*vec2(30.,20.);
        float x=p.x+.892*p.y+.205*sin(time*.37);
        float beam=1.-smoothstep(.63,2.32,abs(mod(x,6.28)-3.14));
        float haze=noiseAt(vec2(x*3.44,time*.11));
        float fall=smoothstep(0.,4.,p.y)*(1.-smoothstep(16.,20.,p.y));
        float edge=smoothstep(0.,4.,min(p.x,30.-p.x));
        gl_FragColor=vec4(1.,.674,.335,beam*edge*fall*(.018+.122*haze));
      }`,
    })
  );
  rays.position.set(0, 10, -13.1);
  group.add(rays);
  const rng = makeRng(93);
  const geometry = new THREE.BufferGeometry();
  const coords = Array.from({ length: 470 }, () => [(rng() - 0.5) * 24, rng() * 12, -6.81 - rng() * 17]).flat();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
  const dust = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
      uniform float time;
      varying float brightness;
      void main(){
        vec3 p=position;
        p.xy+=vec2(.28*sin(time*.32+p.y),.19*cos(time*.44+p.z));
        brightness=.42+.39*cos(time*.83+position.x*3.+position.z);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(26./-eye.z,1.,3.6);
        gl_Position=projectionMatrix*eye;
      }`,
      fragmentShader: `
      varying float brightness;
      void main(){
        gl_FragColor=vec4(1.,.763,.347,brightness*(1.-smoothstep(.13,.51,length(gl_PointCoord-.5))));
      }`,
    })
  );
  dust.name = 'sunlit-dust';
  group.add(dust);
  return { time, sea };
}

export function buildNaturalHistoryMuseum() {
  const group = new THREE.Group();
  group.name = 'natural-history-museum';
  const textures: THREE.Texture[] = [];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  hintzeHall(group, textures);
  const frame = blueWhale(group);
  exhibit(group, textures);
  const clock = galleryLight(group);
  const project = oceanProjection(group);
  const visiting = new THREE.Group();
  visiting.scale.setScalar(0.815);
  visiting.position.y = 0.014;
  group.add(visiting);
  const walk = streetCrowd(visiting, {
    seed: 93,
    count: 19,
    path: (x, lane) => ({ depth: 17.7 + lane * 1.12 + 0.42 * Math.cos(x * 0.42), slope: -0.1764 * Math.sin(x * 0.42) }),
  });
  const amber = new THREE.PointLight(0xffbd64, 27, 15);
  amber.position.set(-5.49, 7.848, -8.31);
  const blue = new THREE.PointLight(0x56d9ff, 19, 13);
  blue.name = 'whale-light';
  group.add(amber, blue);
  function aim(t: number) {
    const whale = frame();
    const angle = (t * Math.PI * 2) / SCORE_LENGTH;
    blue.position
      .set(-7.63 * Math.cos(angle), -1.63, 2.82)
      .multiplyScalar(whale.scale.x)
      .applyQuaternion(whale.quaternion)
      .add(whale.position);
  }
  function pose(t: number) {
    aim(t);
    clock.time.value = t;
    clock.sea.value = project(t);
    walk(t * 0.557);
  }
  pose(0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (reduced) {
        aim(0);
        return;
      }
      pose(visitSeconds);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}

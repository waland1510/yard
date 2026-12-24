import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { noise, vertexShader } from './night-shaders';
import { makeRng, pickFrom } from './rng';

export function patisserie() {
  const random = makeRng(301);
  return paintTexture(768, 640, (ctx) => {
    const glow = ctx.createLinearGradient(0, 0, 0, 640);
    glow.addColorStop(0, '#a24b27');
    glow.addColorStop(0.32, '#ffdf8a');
    glow.addColorStop(1, '#b54e25');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 768, 640);
    // Rows of jars on the back wall and pastries on white china stands.
    for (const y of [241, 354]) {
      for (let x = 0; x < 768; x += 52) {
        const h = random() * 32 + 52;
        ctx.fillStyle = pickFrom(random, ['#9d4830', '#412819', '#8b5024', '#e6b474']);
        ctx.fillRect(x + 7, y - h, 38, h);
        ctx.fillStyle = '#ffdda4';
        ctx.fillRect(x + 10, y - h * 0.67, 32, h * 0.36);
        ctx.fillRect(x + 6, y - h - 4, 40, 6);
      }
      ctx.fillStyle = '#55271a';
      ctx.fillRect(0, y, 768, 16);
    }
    for (const y of [483, 618]) {
      for (let x = 70; x < 768; x += 151) {
        ctx.fillStyle = '#ffebc6';
        ctx.fillRect(x - 60, y - 8, 120, 8);
        ctx.fillRect(x - 6, y - 1, 12, 18);
        ctx.fillStyle = '#9a4616';
        ctx.fillRect(x - 49, y - 68, 98, 60);
        for (const top of [61, 36]) {
          ctx.fillStyle = pickFrom(random, ['#f1b457', '#fff1c6', '#652324']);
          ctx.fillRect(x - 50, y - top, 100, 15);
        }
        for (let i = -2; i <= 2; i++) {
          ctx.fillStyle = '#ab1727';
          ctx.beginPath();
          ctx.arc(x + i * 17, y - 71, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#4b261b';
      ctx.fillRect(0, y + 16, 768, 16);
    }
    for (const x of [174, 592]) {
      const warm = ctx.createRadialGradient(x, 128, 0, x, 128, 221);
      warm.addColorStop(0, '#fff9ca');
      warm.addColorStop(1, 'rgba(255,154,47,0)');
      ctx.fillStyle = warm;
      ctx.fillRect(x - 220, 0, 440, 350);
      ctx.fillStyle = '#40241d';
      ctx.fillRect(x - 4, 0, 8, 99);
      ctx.beginPath();
      ctx.arc(x, 103, 51, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    const gleam = ctx.createLinearGradient(0, 0, 690, 291);
    for (const [offset, a] of [
      [0, 0.18],
      [0.24, 0],
      [0.25, 0.25],
      [0.37, 0.02],
      [0.68, 0.0],
      [0.7, 0.12],
      [1, 0.0],
    ])
      gleam.addColorStop(offset, `rgba(255,236,190,${a})`);
    ctx.fillStyle = gleam;
    ctx.fillRect(0, 0, 768, 640);
  });
}

export function chalkboard() {
  return paintTexture(384, 512, (ctx) => {
    ctx.fillStyle = '#102925';
    ctx.fillRect(0, 0, 384, 512);
    ctx.strokeStyle = '#decfa2';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 364, 492);
    ctx.textAlign = 'center';
    ctx.font = 'italic bold 74px Georgia, serif';
    ctx.fillStyle = '#fff7d7';
    ctx.fillText('Coffee', 192, 102);
    ctx.font = '41px Georgia, serif';
    ctx.fillText('✦  &  ✦', 192, 158);
    ctx.fillText('PASTRIES', 192, 223);
    ctx.beginPath();
    ctx.moveTo(108, 305);
    ctx.quadraticCurveTo(114, 426, 192, 426);
    ctx.quadraticCurveTo(270, 426, 276, 305);
    ctx.closePath();
    ctx.arc(281, 345, 30, -Math.PI / 2, Math.PI / 2);
    ctx.moveTo(86, 442);
    ctx.lineTo(298, 442);
    for (const x of [153, 192, 231]) {
      ctx.moveTo(x, 287);
      ctx.bezierCurveTo(x + 32, 270, x - 23, 268, x, 244);
    }
    ctx.stroke();
  });
}

export function steamPlumes(group: THREE.Group) {
  const time = { value: 0 };
  const vapour = new THREE.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      varying float phase;
      void main(){
        vUv=uv;
        phase=modelMatrix[3].z*1.73;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
    varying vec2 vUv;
    varying float phase;
    uniform float time;
    ${noise}
    void main(){
      float h=vUv.y;
      float curl=noiseAt(vec2(vUv.x*2.4+phase,h*4.-time*.93));
      float x=vUv.x-.5+h*(.14*sin(8.*h-time*1.3+phase)+.38*(curl-.5)-.21*h);
      float w=1.-smoothstep(.01,.066+h*.27,abs(x));
      gl_FragColor=vec4(.92,.81,.66,w*(1.-h)*smoothstep(0.,.13,h)*(.115+.34*curl));
    }`,
  });
  const wisp = new THREE.PlaneGeometry();
  function steam(x: number, y: number, z: number, w: number, h: number) {
    const plume = new THREE.Mesh(wisp, vapour);
    plume.name = 'cafe-steam';
    plume.position.set(x, y + h / 2, z);
    plume.scale.set(w, h, 1);
    group.add(plume);
  }
  return { steam, time };
}

export function cafeAir(group: THREE.Group) {
  const { steam, time } = steamPlumes(group);
  const wet = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 18),
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader,
      fragmentShader: `
    varying vec2 vUv;
    uniform float time;
    ${noise}
    void main(){
      vec2 p=vec2((vUv.x-.5)*42.,vUv.y*18.);
      float speck=noiseAt(p*vec2(10.,86.));
      float sheen=smoothstep(.2,.83,.59*noiseAt(p*1.65)+.41*speck);
      float drift=(speck-.5)*.83;
      float dx=abs(abs(p.x)+drift-.653*p.y);
      float lamp=exp(-3.6*dx)*(1.-smoothstep(7.,9.,p.y));
      float x=(p.x+drift)*15.4/max(1.,p.y);
      float window=exp(-abs(abs(x+.65)-2.21)*.73)+exp(-abs(abs(x-11.35)-2.21)*.73);
      vec3 col=vec3(1.,.47,.14)*(lamp+window*.54)+vec3(.24,.084,.17)*exp(-abs(x-5.3)*.53);
      gl_FragColor=vec4(col,smoothstep(1.,4.,p.y)*(1.-smoothstep(14.,17.,p.y))*(.05+sheen*.56));
    }`,
    })
  );
  wet.rotation.x = -Math.PI / 2;
  wet.name = 'wet-pavement';
  wet.position.set(0, 0.077, -9);
  group.add(wet);
  return { steam, time };
}

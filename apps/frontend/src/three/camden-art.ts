import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { noise, vertexShader } from './night-shaders';
import { makeRng } from './rng';

function tube(ctx: CanvasRenderingContext2D, text: string, y: number, size: number, color: string, width: number) {
  ctx.font = `900 ${size}px Impact, "Arial Black", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = size * 0.17;
  ctx.lineWidth = size * 0.069;
  ctx.strokeStyle = color;
  ctx.strokeText(text, 512, y, width);
  ctx.shadowBlur = size * 0.052;
  ctx.fillStyle = '#fff2d5';
  ctx.fillText(text, 512, y, width);
  ctx.shadowBlur = 0;
}

export function marketSign() {
  return paintTexture(1024, 384, (ctx) => {
    ctx.fillStyle = '#150c23';
    ctx.fillRect(0, 0, 1024, 384);
    for (let i = 0; i < 94; i++) {
      ctx.fillStyle = '#27142d';
      ctx.fillRect(i * 11, 0, 4, 384);
    }
    ctx.strokeStyle = '#f52f72';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 1000, 360);
    ctx.fillStyle = '#fff1af';
    ctx.shadowColor = '#ffa02c';
    ctx.shadowBlur = 13;
    for (let i = 0; i < 34; i++) {
      for (const y of [29, 355]) {
        ctx.beginPath();
        ctx.arc(34 + i * 29, y, 5, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    tube(ctx, 'CAMDEN', 151, 213, '#ff275c', 901);
    tube(ctx, 'M A R K E T', 293, 91, '#00ede8', 655);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#0ee0d3';
      ctx.fillRect(46 + i * 15, 273 + i * 16, 113 - i * 15, 6);
      ctx.fillRect(865, 273 + i * 16, 113 - i * 15, 6);
    }
  });
}

export function stallSign(word: string, color: string) {
  return paintTexture(1024, 224, (ctx) => {
    ctx.fillStyle = '#120b20';
    ctx.fillRect(0, 0, 1024, 224);
    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 1004, 204);
    tube(ctx, word, 119, 156, color, 932);
  });
}

export function gigPosters() {
  const rng = makeRng(14);
  return paintTexture(512, 640, (ctx) => {
    ctx.fillStyle = '#1a102b';
    ctx.fillRect(0, 0, 512, 640);
    for (let i = 0; i < 15; i++) {
      ctx.save();
      ctx.translate(81 + (i % 3) * 171, 98 + Math.floor(i / 3) * 126);
      ctx.rotate(0.37 * (rng() - 0.5));
      ctx.fillStyle = ['#ff5092', '#ffa131', '#60fee1', '#edd673', '#9e8aff'][i % 5];
      ctx.fillRect(-80, -92, 159, 185);
      ctx.fillStyle = '#180e26';
      ctx.font = '1000 39px Impact,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(['NOISE', 'LOUD', 'LIVE', 'NW1', 'PUNK'][i % 5], 0, -53, 151);
      ctx.beginPath();
      ctx.arc(0, 0, 43, 0, Math.PI * 2);
      ctx.fill();
      ctx.clearRect(-20, -5, 40, 10);
      for (let j = 0; j < 4; j++) ctx.fillRect(-64, 49 + 7 * j, 129, 4);
      ctx.restore();
    }
  });
}

export function neonPaving(group: THREE.Group) {
  const sheen = new THREE.Mesh(
    new THREE.PlaneGeometry(45, 16),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      ${noise}
      void main(){
        vec2 p=vUv*vec2(45.,16.)-vec2(22.5,0.);
        float grain=noiseAt(p*vec2(11.,61.));
        float puddle=smoothstep(.27,.88,noiseAt(p*vec2(1.5,3.2))*.63+grain*.37);
        float x=(p.x+.65*(grain-.5))*10./max(1.,p.y);
        float pink=exp(-abs(x+4.7)*.98)+.54*exp(-abs(x-10.)*.63);
        float cyan=exp(-abs(x-4.7)*.98)+.6*exp(-abs(x+11.)*.69);
        vec3 c=vec3(1.,.022,.216)*pink+vec3(.012,.75,1.)*cyan;
        c+=vec3(.95,.25,.051)*exp(-abs(x)*.87);
        gl_FragColor=vec4(c,(.09+.59*puddle)*smoothstep(1.,3.,p.y)*(1.-smoothstep(8.,12.,p.y)));
      }`,
    })
  );
  sheen.rotation.x = -Math.PI / 2;
  sheen.position.set(0, 0.076, -8);
  group.add(sheen);
}

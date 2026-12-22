import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { noise, vertexShader } from './night-shaders';
import { makeRng } from './rng';

export function gildedSign(word: string) {
  return paintTexture(1536, 192, (ctx) => {
    ctx.fillStyle = '#073936';
    ctx.fillRect(0, 0, 1536, 192);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#d49a48';
    ctx.strokeRect(9, 9, 1518, 174);
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 1500, 156);
    ctx.font = 'bold 143px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffdd89';
    ctx.shadowColor = '#ffa337';
    ctx.shadowBlur = 16;
    ctx.fillText(word, 768, 105, 1284);
    for (const x of [75, 1461]) {
      ctx.save();
      ctx.translate(x, 96);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-18, -18, 36, 36);
      ctx.restore();
    }
  });
}

// Individual panes catch the last violet light and the amber glow inside.
export function fanlight() {
  const rng = makeRng(88);
  return paintTexture(1024, 512, (ctx) => {
    ctx.translate(512, 512);
    const glass = ctx.createLinearGradient(0, -512, 0, 0);
    glass.addColorStop(0, '#634579');
    glass.addColorStop(0.42, '#e59079');
    glass.addColorStop(1, '#ffd795');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(0, 0, 512, Math.PI, 2 * Math.PI);
    ctx.fill();
    for (let i = 0; i < 36; i++) {
      const start = Math.PI + (i * Math.PI) / 36;
      for (let r = 100; r < 512; r += 69) {
        ctx.beginPath();
        ctx.arc(0, 0, r, start, start + Math.PI / 36);
        ctx.arc(0, 0, Math.min(512, r + 69), start + Math.PI / 36, start, true);
        ctx.closePath();
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,241,202,.22)' : 'rgba(61,31,79,.15)';
        ctx.fill();
        ctx.strokeStyle = '#29514a';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  });
}

export function lanternReflections(group: THREE.Group) {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 24),
    new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      ${noise}
      void main(){
        vec2 p=vec2((vUv.x-.5)*40.,vUv.y*24.);
        float grain=noiseAt(p*vec2(10.,80.));
        float rain=noiseAt(p*vec2(1.8,5.));
        float x=abs(p.x+.49*(grain-.5)+.39*(rain-.5))*10./max(p.y,1.);
        float streak=exp(-abs(x-4.32)*1.86)+.7*exp(-abs(x-7.6)*1.7)+.69*exp(-abs(x-2.35)*2.6);
        float wet=smoothstep(.19,.93,.61*grain+.39*rain);
        vec3 light=vec3(1.65,.64,.18)*streak+vec3(.53,.12,.22)*exp(-x*.55);
        gl_FragColor=vec4(light,(.04+.68*wet)*smoothstep(1.,4.,p.y)*(1.-smoothstep(9.,17.,p.y)));
      }`,
    })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(0, 0.079, -12);
  group.add(plane);
}

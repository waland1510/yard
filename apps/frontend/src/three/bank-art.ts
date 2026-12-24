import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { LED_PANEL } from './led-panel';
import { patchMaterial } from './material-patch';
import { noise, vertexShader } from './night-shaders';

export function bankInscription(raised: boolean) {
  return paintTexture(1536, 128, (ctx) => {
    ctx.textAlign = 'center';
    ctx.font = 'bold 100px Georgia, serif';
    if (raised) {
      for (const [offset, tone] of [
        [5, 'rgba(24,20,18,.45)'],
        [1.5, '#e8c98c'],
        [0, '#33220f'],
      ] as const) {
        ctx.fillStyle = tone;
        ctx.fillText('B A N K   O F   E N G L A N D', 768 + offset * 0.6, 97 + offset, 1480);
      }
      return;
    }
    ctx.fillStyle = '#16292f';
    ctx.fillRect(0, 0, 1536, 128);
    ctx.fillStyle = '#ffdf8e';
    ctx.fillText('B A N K   O F   E N G L A N D', 768, 99, 1480);
  });
}

export function lampRibbon(tape: THREE.Texture) {
  const ribbon = new THREE.MeshBasicMaterial({ map: tape, color: new THREE.Color(1.7, 1.7, 1.7) });
  return patchMaterial(ribbon, 'bank:ribbon', (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${LED_PANEL}`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        diffuseColor.rgb *= ledGlow(vMapUv, vec2(320., 20.), vec2(20.));`
      );
  });
}

export function bankDial() {
  return paintTexture(512, 512, (ctx) => {
    ctx.translate(256, 256);
    ctx.fillStyle = '#ffdf9d';
    ctx.fillRect(-256, -256, 512, 512);
    ctx.fillStyle = '#101924';
    for (let i = 0; i < 60; i++) {
      if (i % 5 === 0) ctx.fillRect(-8, -236, 16, 48);
      else ctx.fillRect(-3, -236, 6, 18);
      ctx.rotate(Math.PI / 30);
    }
    ctx.strokeStyle = '#101924';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(-119, -75);
    ctx.lineTo(0, 0);
    ctx.lineTo(138, -115);
    ctx.stroke();
    ctx.fillRect(-17, -17, 34, 34);
  });
}

// Fictional market symbols, scrolling continuously without repainting the canvas.
export function marketTape() {
  const map = paintTexture(2048, 128, (ctx) => {
    ctx.fillStyle = '#061a22';
    ctx.fillRect(0, 0, 2048, 128);
    ctx.font = 'bold 66px monospace';
    ['YRD', 'CAB', 'MTR', 'ALB', 'THM'].forEach((symbol, i) => {
      const x = i * 410;
      ctx.fillStyle = '#f4db98';
      ctx.fillText(symbol, x + 12, 88);
      ctx.fillStyle = i % 2 ? '#ff6453' : '#4bffcf';
      ctx.fillText(['▲1.82', '▼0.42', '▲3.07', '▼1.61', '▲0.29'][i], x + 157, 88);
    });
  });
  map.wrapS = THREE.RepeatWrapping;
  return map;
}

export function bankReflections() {
  const time = { value: 0 };
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 24),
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
        vec2 p=vec2((vUv.x-.5)*26.,vUv.y*24.);
        float grain=noiseAt(p*vec2(4.,79.)+time*.38);
        float puddle=noiseAt(p*vec2(2.,5.))*.43+grain*.57;
        float x=abs(p.x+.8*(grain-.5));
        float gold=exp(-abs(x-.31*p.y)*2.)+.5*exp(-x*.95);
        float green=exp(-abs(x-.44*p.y)*1.31);
        vec3 col=vec3(1.52,.64,.17)*gold+vec3(.07,.79,.87)*green;
        float fade=smoothstep(.6,3.8,p.y)*(1.-smoothstep(16.,23.,p.y));
        gl_FragColor=vec4(col,fade*smoothstep(.29,.9,puddle)*.92);
      }`,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.076, -12);
  mesh.name = 'bank-reflections';
  return mesh;
}

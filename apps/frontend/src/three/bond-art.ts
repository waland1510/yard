import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { noise } from './night-shaders';

// Gilded fascias, with individually spaced type so the names read from across the road.
export function fascia(name: string, background: string) {
  return paintTexture(1024, 128, (ctx) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1024, 128);
    ctx.font = '82px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const gap = Math.min(97, 870 / name.length);
    ctx.fillStyle = '#ffe4a3';
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#fd9c35';
    [...name].forEach((letter, i) => ctx.fillText(letter, 512 + (i - (name.length - 1) / 2) * gap, 69));
    for (const y of [6, 121]) ctx.fillRect(0, y, 1024, 2);
  });
}

export function silk(sash: boolean) {
  return paintTexture(512, 512, (ctx) => {
    const wall = ctx.createRadialGradient(256, 180, 13, 256, 240, 348);
    wall.addColorStop(0, '#fff6cd');
    wall.addColorStop(0.6, sash ? '#ffab55' : '#ffca86');
    wall.addColorStop(1, sash ? '#6d2924' : '#923828');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x++) {
      const fold = 0.5 + 0.5 * Math.cos(x * 0.169 + Math.sin(x * 0.057));
      const edge = Math.abs(x - 256) / 256;
      ctx.fillStyle = `rgba(81,19,21,${(0.04 + edge ** 3 * 0.59) * fold})`;
      ctx.fillRect(x, 0, 1, 512);
    }
    if (sash) {
      ctx.fillStyle = '#35182298';
      for (const x of [0, 512]) {
        const dir = x === 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + dir * 194, 0);
        ctx.bezierCurveTo(x + dir * 184, 220, x + dir * 29, 294, x + dir * 105, 512);
        ctx.lineTo(x, 512);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = '#fff5ce';
      ctx.shadowColor = '#fffbe6';
      ctx.shadowBlur = 13;
      ctx.lineWidth = 4;
      for (const r of [182, 194]) {
        ctx.beginPath();
        ctx.moveTo(256 - r, 512);
        ctx.arc(256, 236, r, Math.PI, 2 * Math.PI);
        ctx.lineTo(256 + r, 512);
        ctx.stroke();
      }
    }
  });
}

// Project the three rows of shop lights onto the wet flagstones. The mirrored
// ray meets either the central facade or one of its 45 degree return wings.
export function bondPavement(front: number, corner: number) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 36),
    new THREE.ShaderMaterial({
      uniforms: { front: { value: front }, corner: { value: corner } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
      varying vec2 ground;
      varying vec3 viewRay;
      void main(){
        ground=position.xy+vec2(0.,18.);
        viewRay=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 ground;
      varying vec3 viewRay;
      uniform float front,corner;
      ${noise}
      void main(){
        vec2 p=ground;
        float edge=front+max(abs(p.x)-corner,0.)-p.y;
        if(edge<0.||viewRay.y<.05) discard;
        float walk=noiseAt(p*vec2(1.3,2.));
        float speck=noiseAt(p*vec2(13.,80.));
        float depth=max((front-p.y)/viewRay.y,0.);
        float x=p.x+viewRay.x*depth;
        float side=sign(x);
        float wing=max(0.,abs(x)-corner);
        depth+=wing/max(.01,viewRay.y-side*viewRay.x);
        float height=-viewRay.z*depth;
        x=abs(p.x+viewRay.x*depth);
        float s=min(x,corner)+max(0.,x-corner)*1.414+(speck-.5)*.58+(walk-.5)*.48;
        float beams=smoothstep(.18,.76,abs(sin(s*.97)));
        float wet=smoothstep(.25,.87,walk*.6+speck*.4);
        vec3 hue=mix(vec3(1.,.41,.105),vec3(1.,.72,.34),speck);
        if(side>0.&&s>corner)hue=mix(hue,vec3(.74,.096,.105),.45);
        float trim=exp(-abs(height-4.36+(speck-.5)*1.13)*2.);
        float fade=(1.-smoothstep(19.,29.,s))*(1.-smoothstep(5.,12.,height))*smoothstep(0.,2.,p.y);
        vec3 light=hue*(beams*.37+trim*.48+.05);
        gl_FragColor=vec4(light,fade*(.08+wet*.71));
      }`,
    })
  );
  mesh.name = 'boutique-reflections';
  mesh.position.set(0, 0.076, -18);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

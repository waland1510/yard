import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { noise, vertexShader } from '../night-shaders';

type Ctx = CanvasRenderingContext2D;

export const [WIDE, TALL] = [1024, 640];

/** What stirs in a painting. Places are in the painter's own pixels. */
export interface Living {
  paint: (ctx: Ctx) => void;
  /** Shades of red sway from side to side, green breathes, blue nods. */
  stir: (ctx: Ctx) => void;
  eyes: readonly { x: number; y: number; w: number; h: number }[];
  iris: readonly [light: number, dark: number];
  lid: number;
  /** Sleeps with one eye open now and then, or watches the moth in its picture. */
  mood: 'dozing' | 'hunting';
  /** Where it breathes out. */
  nostril?: readonly [x: number, y: number];
}

const place = (x: number, y: number) => new THREE.Vector2(x / WIDE, 1 - y / TALL);

/** Oil paint that moves: the picture is bent a little here and there, and the eyes are drawn afresh. */
export function livingPainting(
  { paint, stir, eyes, iris, lid, mood, nostril }: Living,
  keep: <T extends THREE.Texture>(texture: T) => T
) {
  const picture = keep(paintTexture(WIDE, TALL, paint));
  const moves = keep(
    paintTexture(WIDE / 8, TALL / 8, (ctx) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, WIDE / 8, TALL / 8);
      ctx.scale(1 / 8, 1 / 8);
      ctx.globalCompositeOperation = 'lighter';
      stir(ctx);
    })
  );
  moves.colorSpace = THREE.NoColorSpace;
  const time = { value: 0 };
  const colour = (hex: number) => ({ value: new THREE.Color(hex) });
  const material = new THREE.ShaderMaterial({
    fog: false,
    uniforms: {
      time,
      picture: { value: picture },
      moves: { value: moves },
      eyes: { value: eyes.map(({ x, y, w, h }) => new THREE.Vector4(...place(x, y).toArray(), w / WIDE, h / TALL)) },
      bright: colour(iris[0]),
      deep: colour(iris[1]),
      lid: colour(lid),
      nostril: { value: nostril ? place(...nostril) : new THREE.Vector2(-9, -9) },
    },
    defines: { EYES: eyes.length, ...(mood === 'hunting' ? { HUNTING: 1 } : {}) },
    vertexShader,
    fragmentShader: `
    varying vec2 vUv;
    uniform float time;
    uniform sampler2D picture, moves;
    uniform vec4 eyes[EYES];
    uniform vec3 bright, deep, lid;
    uniform vec2 nostril;
    const vec2 SHAPE = vec2(${(WIDE / TALL).toFixed(3)}, 1.);
    ${noise}
    void main(){
      vec3 stir=texture2D(moves,vUv).rgb;
      vec2 nod=vec2(.010*sin(time*.55),.012*sin(time*.8+.6));
      vec2 at=vUv;
      at.x+=stir.r*.034*sin(time*1.25-vUv.y*7.5);
      at.y+=stir.r*.022*sin(time*1.25-vUv.x*9.+1.3);
      at.y+=stir.g*.013*sin(time*.95);
      at+=stir.b*nod;
      vec3 paint=texture2D(picture,at).rgb;
      #ifdef HUNTING
      vec2 moth=vec2(.52+.36*sin(time*.42+.4),.79+.1*sin(time*.97));
      float open=1.-smoothstep(.965,.99,sin(time*.83+.4));
      #else
      vec2 moth=vec2(.5+.5*sin(time*.5+.7),.35);
      float open=.1+.9*smoothstep(-.35,.1,sin(time*.42+.6))*(1.-smoothstep(.97,.995,sin(time*1.7)));
      #endif
      for(int i=0;i<EYES;i++){
        vec2 d=(vUv+nod-eyes[i].xy)/eyes[i].zw;
        float socket=1.-smoothstep(.9,1.04,length(d));
        float slit=open*(1.-d.x*d.x)-abs(d.y);
        vec3 ball=mix(bright,deep,smoothstep(.25,1.,length(d)));
        vec2 look=clamp((moth-eyes[i].xy)*SHAPE*1.6,vec2(-.42),vec2(.42));
        vec2 p=(d-look)*vec2(1.,.62);
        #ifdef HUNTING
        ball*=smoothstep(.36,.46,length(p*vec2(1.25,.9)));
        #else
        ball*=smoothstep(.1,.2,length(p*vec2(.8,.24)));
        #endif
        ball+=vec3(1.)*(1.-smoothstep(.08,.17,length(d-look*.6-vec2(-.2,.3))));
        vec3 eye=mix(lid*(.7+.4*d.y),ball,smoothstep(-.03,.05,slit));
        eye*=mix(1.,.12,(1.-smoothstep(.02,.12,abs(slit)))*.9);
        paint=mix(paint,eye,socket);
      }
      #ifdef HUNTING
      vec2 m=(vUv-moth)*SHAPE;
      float wings=.55+.45*abs(sin(time*9.));
      float body=1.-smoothstep(.0,.006,abs(m.x)-.002+max(0.,abs(m.y)-.014));
      float wing=1.-smoothstep(.9,1.05,length((vec2(abs(m.x),m.y-.004)-vec2(.017*wings,0.))/vec2(.017*wings,.019)));
      paint=mix(paint,vec3(1.,.83,.36),max(wing,body));
      paint+=vec3(.9,.55,.14)*exp(-dot(m,m)*900.)*.5;
      #else
      vec2 s=(vUv-nostril)*SHAPE;
      float up=clamp(s.y/.42,0.,1.);
      float drift=s.x+.05*sin(s.y*16.-time*1.1)*up+.13*up;
      float puff=noiseAt(vec2(drift*17.,s.y*13.-time*1.5))*.65+noiseAt(vec2(drift*37.,s.y*29.-time*2.4))*.35;
      float smoke=smoothstep(.34,.7,puff)*exp(-drift*drift/(.0006+.014*up))*smoothstep(0.,.03,s.y)*(1.-up);
      paint=mix(paint,vec3(.78,.74,.86),clamp(smoke*1.15,0.,.8));
      #endif
      float weave=noiseAt(vUv*vec2(420.,260.));
      paint*=.94+.12*weave;
      paint*=.78+.44*smoothstep(0.,1.,vUv.y)*exp(-pow((abs(vUv.x-.5)-.27)*3.2,2.));
      gl_FragColor=vec4(paint,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  return {
    material,
    move(t: number) {
      time.value = t;
    },
  };
}

type Spot = readonly [x: number, y: number, r: number];

/** A long body, painted as a row of overlapping discs that catch light from above. */
export function limb(ctx: Ctx, spots: readonly Spot[], tones: readonly [dark: string, mid: string, light: string]) {
  const line: Spot[] = [];
  for (let i = 1; i < spots.length; i++) {
    const four = [spots[Math.max(0, i - 2)], spots[i - 1], spots[i], spots[Math.min(spots.length - 1, i + 1)]];
    const steps = Math.ceil(Math.hypot(four[2][0] - four[1][0], four[2][1] - four[1][1]) / 5);
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const [x, y, r] = [0, 1, 2].map((n) => {
        const [a, b, c, d] = four.map((spot) => spot[n]);
        return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
      });
      line.push([x, y, Math.max(1, r)]);
    }
  }
  const [dark, mid, light] = tones;
  for (const [share, up, tone] of [
    [1.07, 0, '#1a0a12'],
    [1, 0, dark],
    [0.86, 0.1, mid],
    [0.42, 0.42, light],
  ] as const) {
    ctx.fillStyle = tone;
    ctx.beginPath();
    for (const [x, y, r] of line) {
      ctx.moveTo(x + r * share, y - r * up);
      ctx.arc(x, y - r * up, r * share, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  return line;
}

/** Understands M, L, C and Z of an SVG path. jsdom has no Path2D. */
export function path(ctx: Ctx, d: string, fill: string, stroke?: string, width = 5) {
  ctx.beginPath();
  for (const [, step, list] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const [x = 0, y = 0, x1 = 0, y1 = 0, x2 = 0, y2 = 0] = list.trim().split(/\s+/).map(Number);
    if (step === 'M') ctx.moveTo(x, y);
    else if (step === 'L') ctx.lineTo(x, y);
    else if (step === 'C') ctx.bezierCurveTo(x, y, x1, y1, x2, y2);
    else ctx.closePath();
  }
  ctx.fillStyle = fill;
  ctx.fill();
  if (!stroke) return;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function blot(ctx: Ctx, x: number, y: number, w: number, h: number, colour: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const soft = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  soft.addColorStop(0, colour);
  soft.addColorStop(0.45, colour);
  soft.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = soft;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { vertexShader } from '../night-shaders';
import { limb, path, TALL, WIDE } from '../stagecraft/mile-end-paint';

type Ctx = CanvasRenderingContext2D;
const INK = '#8a0f4d';

export interface PopArt {
  /** Everything but the sunburst, on clear canvas. */
  paint: (ctx: Ctx) => void;
  rays: readonly [number, number];
  dots: number;
  sun: readonly [x: number, y: number];
}

export function popArt({ paint, rays, dots, sun }: PopArt, keep: <T extends THREE.Texture>(texture: T) => T) {
  const time = { value: 0 };
  const colour = (hex: number) => ({ value: new THREE.Color(hex) });
  const material = new THREE.ShaderMaterial({
    fog: false,
    uniforms: {
      time,
      picture: { value: keep(paintTexture(WIDE, TALL, paint)) },
      one: colour(rays[0]),
      other: colour(rays[1]),
      dots: colour(dots),
      sun: { value: new THREE.Vector2(sun[0] / WIDE, 1 - sun[1] / TALL) },
    },
    vertexShader,
    fragmentShader: `
    varying vec2 vUv;
    uniform float time;
    uniform sampler2D picture;
    uniform vec3 one, other, dots;
    uniform vec2 sun;
    const vec2 SHAPE=vec2(${(WIDE / TALL).toFixed(3)},1.);
    float star(vec2 at, float phase){
      vec2 d=(vUv-at)*SHAPE;
      float size=max(0.,sin(time*1.6+phase));
      float cross=min(abs(d.x),abs(d.y))*7.+max(abs(d.x),abs(d.y));
      return (1.-smoothstep(.6,1.,cross/(.085*size+.0001)))*step(.01,size);
    }
    void main(){
      vec2 d=(vUv-sun)*SHAPE;
      float turn=atan(d.y,d.x)/6.28318*11.+time*.09;
      float wedge=abs(fract(turn)-.5);
      float edge=.012/max(.05,length(d));
      vec3 paint=mix(one,other,smoothstep(.25-edge,.25+edge,wedge));
      vec2 cell=fract(vUv*SHAPE*26.)-.5;
      float grow=.46*smoothstep(.2,1.05,length(d));
      paint=mix(paint,dots,(1.-smoothstep(grow-.05,grow+.05,length(cell)))*.85*step(.02,grow));
      vec4 ink=texture2D(picture,vUv);
      paint=mix(paint,ink.rgb,ink.a);
      paint=mix(paint,vec3(1.),clamp(star(vec2(.09,.86),0.)+star(vec2(.93,.2),2.1)+star(vec2(.9,.88),4.)+star(vec2(.06,.16),5.2),0.,1.));
      paint*=.9+.08*vUv.y;
      gl_FragColor=vec4(paint,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  return {
    material,
    turn(t: number) {
      time.value = t;
    },
  };
}

const heartPath = (x: number, y: number, s: number) =>
  `M${x} ${y + s * 0.9} C${x - s * 0.5} ${y + s * 0.45} ${x - s} ${y + s * 0.1} ${x - s} ${y - s * 0.32} C${x - s} ${y - s * 0.9} ${x - s * 0.22} ${y - s * 0.95} ${x} ${y - s * 0.42} C${x + s * 0.22} ${y - s * 0.95} ${x + s} ${y - s * 0.9} ${x + s} ${y - s * 0.32} C${x + s} ${y + s * 0.1} ${x + s * 0.5} ${y + s * 0.45} ${x} ${y + s * 0.9} Z`;

function daisy(ctx: Ctx, x: number, y: number, r: number, petal: string) {
  for (const [grow, tone] of [
    [1.2, INK],
    [1, petal],
  ] as const) {
    ctx.fillStyle = tone;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(
        x + Math.cos(a) * r * 0.62,
        y + Math.sin(a) * r * 0.62,
        r * 0.42 * grow,
        r * 0.27 * grow,
        a,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }
  ctx.fillStyle = '#ffc02e';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.33, 0, Math.PI * 2);
  ctx.fill();
}

const PINKS = ['#d81f78', '#ff5fa8', '#ffb3d4'] as const;

/** A flamingo in heart-shaped glasses who has eyes only for the ice cream. */
export const FLAMINGO: PopArt = {
  rays: [0xffd84d, 0xfff2b0],
  dots: 0xffa53a,
  sun: [560, 330],
  paint: (ctx) => {
    limb(
      ctx,
      [
        [1040, 610, 130],
        [900, 590, 150],
        [760, 600, 120],
      ],
      PINKS
    );
    for (const [x, y, a] of [
      [930, 520, -0.5],
      [880, 560, -0.35],
      [850, 610, -0.2],
    ]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      path(ctx, 'M-150 0 C-90 -60 60 -60 150 0 C60 50 -90 50 -150 0 Z', '#ff8fc4', INK, 8);
      ctx.restore();
    }
    limb(
      ctx,
      [
        [800, 600, 78],
        [720, 520, 60],
        [716, 410, 50],
        [790, 310, 46],
        [786, 200, 46],
        [700, 138, 52],
        [610, 156, 66],
      ],
      PINKS
    );
    path(
      ctx,
      'M604 98 C520 110 444 160 410 236 C396 280 402 330 424 366 C452 330 470 290 520 258 C570 232 620 224 640 190 Z',
      '#ffe3ee',
      INK,
      9
    );
    path(
      ctx,
      'M420 218 C396 274 400 330 424 368 C452 330 466 296 494 274 C466 262 440 244 420 218 Z',
      '#2c1424',
      INK,
      7
    );
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(612, 200);
    ctx.quadraticCurveTo(520, 206, 474, 268);
    ctx.stroke();
    for (const [x, y, s] of [
      [672, 150, 58],
      [560, 146, 66],
    ]) {
      path(ctx, heartPath(x, y, s), '#36c9bd', '#ffffff', 26);
      path(ctx, heartPath(x, y, s), '#36c9bd', INK, 9);
      path(
        ctx,
        `M${x - s * 0.62} ${y - s * 0.2} L${x - s * 0.3} ${y - s * 0.52} L${x - s * 0.12} ${y - s * 0.4} L${x - s * 0.5} ${y + s * 0.04} Z`,
        '#e6fffb'
      );
    }
    path(ctx, 'M728 134 L800 150 L800 164 L728 156 Z', '#ffffff', INK, 6);

    path(ctx, 'M150 400 L330 400 L240 640 Z', '#e8a452', INK, 9);
    ctx.strokeStyle = '#a8621f';
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++)
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(240 + side * (84 - i * 40), 404);
        ctx.lineTo(240 + side * (-14 - i * 14) + side * 26, 560 - i * 34);
        ctx.stroke();
      }
    for (const [x, y, r, tone, light] of [
      [182, 366, 76, '#8fe3d4', '#d6fff6'],
      [298, 366, 76, '#ffc9de', '#fff2f7'],
      [240, 268, 82, '#ff6fb0', '#ffc2dc'],
    ] as const) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(x, y, r + 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.32, r * 0.2, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(246, 172);
    ctx.quadraticCurveTo(262, 120, 310, 100);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(244, 180, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0243c';
    ctx.beginPath();
    ctx.arc(244, 180, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd0d6';
    ctx.beginPath();
    ctx.arc(234, 170, 8, 0, Math.PI * 2);
    ctx.fill();
  },
};

export const LETTERS: PopArt = {
  rays: [0xff8fc4, 0xffd0e4],
  dots: 0xfff6fa,
  sun: [512, 330],
  paint: (ctx) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    for (const [text, x, y, tones] of [
      ['MILE', 512, 300, ['#ffe14f', '#ff9a2e']],
      ['END', 512, 556, ['#7df0dc', '#27b9c4']],
    ] as const) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.045);
      ctx.font = '900 270px "Arial Rounded MT Bold", "Arial Black", sans-serif';
      for (const [dx, dy, wide, tone] of [
        [16, 18, 62, INK],
        [0, 0, 62, INK],
        [0, 0, 38, '#ffffff'],
        [0, 0, 14, INK],
      ] as const) {
        ctx.strokeStyle = tone;
        ctx.lineWidth = wide;
        ctx.strokeText(text, dx, dy, 860);
      }
      const fill = ctx.createLinearGradient(0, -200, 0, 0);
      fill.addColorStop(0, tones[0]);
      fill.addColorStop(1, tones[1]);
      ctx.fillStyle = fill;
      ctx.fillText(text, 0, 0, 860);
      ctx.restore();
    }
    daisy(ctx, 116, 470, 92, '#ffffff');
    daisy(ctx, 920, 440, 80, '#ffffff');
    daisy(ctx, 214, 578, 54, '#ffe14f');
    path(ctx, heartPath(872, 578, 48), '#ff2f86', INK, 9);
    path(ctx, heartPath(108, 330, 38), '#ff2f86', INK, 8);
    path(ctx, heartPath(950, 116, 44), '#ff2f86', INK, 9);
  },
};

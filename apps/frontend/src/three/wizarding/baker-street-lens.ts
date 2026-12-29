import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { CONE, DRUM, FINE_RING } from '../front-shapes';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import type { Ctx } from '../street-atlas';
import type { Stage } from '../world-set';

const WALL = -18.55;
const REACH = 1.8;
const AWAY = 2.7;
/** What only the lens can see is painted over this much of the house front. */
const SHEET = { left: -7.5, foot: 4, wide: 15, tall: 7.5 };
const [WIDE, TALL] = [1024, 512];
const SCALE = WIDE / SHEET.wide;

const HANDLE = lathed(
  [
    [0.13, 0],
    [0.17, 0.12],
    [0.15, 0.5],
    [0.21, 1.2],
    [0.24, 1.75],
    [0.17, 2.05],
    [0, 2.12],
  ],
  12
);

function boot(ctx: Ctx, x: number, y: number, turn: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.ellipse(0, -7, 6.2, 11, 0, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 11, 5, 5.5, 0, 0, 7);
  ctx.fill();
  ctx.restore();
}

function paw(ctx: Ctx, x: number, y: number, turn: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.ellipse(0, 3, 6, 5, 0, 0, 7);
  for (const [dx, dy] of [
    [-7, -4],
    [-2.6, -8],
    [2.6, -8],
    [7, -4],
  ]) {
    ctx.moveTo(dx, dy);
    ctx.ellipse(dx, dy, 2.4, 3.2, 0, 0, 7);
  }
  ctx.fill();
  ctx.restore();
}

/** The height at which the middle of the lens passes, whatever `x` it is over. */
const course = (x: number) => 9 - 2.6 * (1 - Math.sqrt(Math.max(0, 1 - (x / 5) ** 2)));

function paintClues(ctx: Ctx) {
  const at = (x: number, y: number) => [(x - SHEET.left) * SCALE, TALL - (y - SHEET.foot) * SCALE] as const;
  const trail = (from: number, to: number, height: (x: number) => number, step: number, print: typeof boot) => {
    let side = 1;
    for (let x = from; x < to; x += step) {
      const slope = (height(x + 0.05) - height(x - 0.05)) / 0.1;
      const long = Math.hypot(1, slope);
      const [px, py] = at(x - (slope / long) * 0.14 * side, height(x) + (1 / long) * 0.14 * side);
      print(ctx, px, py, Math.atan2(1, slope) + 0.12 * side);
      side = -side;
    }
  };
  ctx.fillStyle = '#ffc861';
  trail(-4.9, 4.9, (x) => course(x * 0.97) - 0.62 + 0.16 * Math.sin(x * 2.2), 0.36, boot);
  ctx.fillStyle = '#7fe6ff';
  trail(-4.8, 4.8, (x) => course(x) + 0.92 - 0.2 * Math.sin(x * 1.7), 0.27, paw);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [text, x, up, size, colour] of [
    ['NOT A CLUE', -4.6, 0.2, 0.34, '#ffb27a'],
    ['MUD (YOURS)', -2.2, 0.24, 0.31, '#ffe9b0'],
    ['LOOK BEHIND', 0.2, 0.34, 0.3, '#ffe9b0'],
    ['YOU', 0.2, -0.04, 0.38, '#ffe9b0'],
    ['THE CAT', 2.55, 0.45, 0.42, '#7fe6ff'],
    ['KNOWS', 2.55, 0.02, 0.42, '#7fe6ff'],
    ['?', 4.6, 0.2, 1, '#d8a6ff'],
  ] as const) {
    ctx.fillStyle = colour;
    ctx.font = `italic 700 ${size * SCALE}px Georgia, serif`;
    ctx.fillText(text, ...at(x, course(x) + up));
  }
  ctx.strokeStyle = '#ffe9b0';
  ctx.lineWidth = 3;
  for (const [x, y] of [
    [-1.05, 8.45],
    [1.45, 8.3],
    [3.75, 7.4],
  ])
    for (let ring = 0; ring < 5; ring++) {
      const [px, py] = at(x, y);
      ctx.beginPath();
      ctx.ellipse(px, py + ring, 3 + ring * 4, 4 + ring * 5.4, 0.3, ring * 0.7, ring * 0.7 + 5.2);
      ctx.stroke();
    }
}

/** A magnifying glass as wide as a carriage, that shows what the wall is hiding. */
export function huntingLens({ group, fine, keep, onTick }: Stage) {
  const clues = keep(paintTexture(WIDE, TALL, paintClues));
  const at = { value: new THREE.Vector3() };
  const time = { value: 0 };
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(REACH, fine ? 48 : 28),
    new THREE.ShaderMaterial({
      uniforms: {
        clues: { value: clues },
        at,
        time,
        corner: { value: new THREE.Vector2(SHEET.left, SHEET.foot) },
        size: { value: new THREE.Vector2(SHEET.wide, SHEET.tall) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
      varying vec2 p;
      varying vec3 eye;
      void main(){
        p=position.xy;
        eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      varying vec3 eye;
      uniform sampler2D clues;
      uniform vec3 at;
      uniform vec2 corner,size;
      uniform float time;
      void main(){
        float r=length(p)/${REACH.toFixed(2)};
        float reach=(eye.z+${AWAY.toFixed(2)})/max(.1,eye.z);
        vec2 middle=eye.xy*(1.-reach);
        vec2 hit=eye.xy+(p-eye.xy)*reach;
        vec2 wall=at.xy+middle+(hit-middle)/mix(1.6,1.2,r*r);
        vec2 uv=(wall-corner)/size;
        vec4 ink=texture2D(clues,uv);
        ink.a*=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.)*step(0.,eye.z);
        float glare=(1.-smoothstep(0.,.1,abs(length(p-vec2(-.25,-.3))-1.42)))*smoothstep(.2,.9,dot(normalize(p),normalize(vec2(-.7,.72))));
        float rim=smoothstep(.72,1.,r);
        vec3 sheen=vec3(.13,.17,.34)+vec3(.5,.62,.9)*(rim*.35+glare*.9);
        float shimmer=.86+.14*sin(time*2.3+wall.x*3.+wall.y*2.);
        vec3 shown=ink.rgb/max(ink.a,.02)*1.75*shimmer;
        gl_FragColor=vec4(mix(sheen,shown,ink.a),mix(.2+.5*rim+.4*glare,1.,ink.a));
      }`,
    })
  );
  glass.name = 'hunting-lens';
  const brass = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.45,
    emissive: 0x6a3c10,
    emissiveIntensity: 0.35,
  });
  brass.userData.surface = 'none';
  const frame = new THREE.Mesh(
    modelled((kit) => {
      const [gold, wood] = [0xe0a84c, 0x5a2a18];
      kit.shape(FINE_RING, 'solid', gold, [0, 0, 0], [REACH + 0.1, REACH + 0.1, 2.6]);
      for (const z of [-0.14, 0.14])
        kit.shape(FINE_RING, 'solid', 0xf2c97a, [0, 0, z], [REACH + 0.02, REACH + 0.02, 0.6]);
      const start = REACH + 0.18;
      kit.shape(DRUM, 'solid', gold, [0, start, 0], [0.12, 0.42, 0.12]);
      kit.shape(CONE, 'solid', gold, [0, start - 0.06, 0], [0.42, 0.36, 0.2]);
      for (const y of [0.3, 0.46]) kit.shape(DRUM, 'solid', 0xf2c97a, [0, start + y, 0], [0.2, 0.08, 0.2]);
      kit.shape(HANDLE, 'solid', wood, [0, start + 0.5, 0], [1.05, 1.05, 1.05]);
      kit.shape(DRUM, 'solid', gold, [0, start + 2.42, 0], [0.24, 0.12, 0.24]);
      kit.ball('solid', gold, [0, start + 2.72, 0], [0.17, 0.17, 0.17]);
    }),
    brass
  );
  frame.name = 'hunting-lens-frame';
  frame.castShadow = fine;
  group.add(glass, frame);
  onTick((t) => {
    time.value = t;
    const swing = 1.24 * Math.sin(t * 0.19 - 0.62);
    const pause = 0.16 * Math.sin(t * 0.95);
    at.value.set(
      5 * Math.sin(swing + pause),
      course(5 * Math.sin(swing + pause)) + 0.12 * Math.sin(t * 1.3),
      WALL + AWAY
    );
    glass.position.copy(at.value);
    frame.position.copy(at.value);
    frame.rotation.set(0, 0, -0.72 + 0.1 * Math.sin(t * 0.7) - swing * 0.12);
  });
}

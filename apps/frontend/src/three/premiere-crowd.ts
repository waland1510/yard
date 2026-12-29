import * as THREE from 'three';
import { premiereTiming } from '../core/premiere-timing';
import { bearing, type Vec } from './figure-maths';
import { mix, smooth } from './figure-sculpt';
import { markLamp } from './lamp-light';
import type { QualityTier } from './post-processing';
import { BOW_TIE, CAMERA, EARRINGS, FLASH, LADDER, LADDER_FRAME, TRIPOD } from './premiere-gear';
import { makeRng, pickFrom } from './rng';
import { createDresser, WARDROBES } from './street-cast';
import { Mannequin } from './street-mannequin';
import { Onlookers, type Place } from './street-onlookers';
import { type Piece, Puppets } from './street-puppets';
import { castAs, type Stance, strike } from './street-stance';

const TAU = Math.PI * 2;
const PAVING = 0.082;
const CARPET = 0.223;
const PRESS = 12;
const CLIMBERS: ReadonlySet<number> = new Set([3, 8]);
const COUPLE = { x: 0.02, z: -13.25 } as const;
const HER = castAs('woman', {
  cut: 'gown',
  scale: 1.0,
  coat: 0x0b6e61,
  trim: 0xc9973f,
  skin: 0xdca583,
  hair: 0x2a1519,
  hairstyle: 'bun',
  shoes: 0xb98a3a,
});

const HIM = castAs('man', {
  cut: 'jacket',
  scale: 1.04,
  coat: 0xd9cda9,
  shirt: 0xf1eee6,
  trim: 0xf1eee6,
  legs: 0x111115,
  shoes: 0x0b0b0d,
  skin: 0x8d5139,
  hair: 0x120e0d,
});

interface Reporter {
  figure: Mannequin;
  camera: Piece;
  x: number;
  z: number;
  yaw: number;
  step: number;
  quirk: number;
}

type Shot = 'aim' | 'reach' | 'check';

function shotOf(t: number, quirk: number): { shot: Shot; into: number } {
  const time = (t + quirk * 7) / 9;
  const share = time - Math.floor(time);
  const kind = (Math.floor(time) * 5 + Math.floor(quirk * 9)) % 3;
  if (share < 0.72 || kind === 2) return { shot: 'aim', into: 0 };
  return { shot: kind ? 'reach' : 'check', into: smooth(0.72, 0.77, share) * smooth(1, 0.95, share) };
}

const towards = (a: Vec, b: Vec, k: number): Vec => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

interface PressLamp {
  side: number;
  stand: Piece;
  frame: Piece;
  panel: Piece;
}

export function* premiereCrowd(group: THREE.Group, reduced: boolean, quality: QualityTier = 'high') {
  const fine = quality === 'high';
  const rng = makeRng(897);
  const front = new Puppets();
  const behind = fine ? new Puppets() : front;

  const dresser = createDresser(rng, WARDROBES.city);
  const press: Reporter[] = [];
  const fans: Place[] = [];
  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < PRESS; i++) {
        const z = -(11.43 + row * 0.91 + i * (0.846 - row * 0.077) + rng() * 0.13);
        const x = side * (2.77 + row * 0.83 + i * (0.047 + row * 0.078) + rng() * 0.16);
        const quirk = rng() * TAU;
        if (row > 0) {
          const manner = (['film', 'wave', 'film', 'clap', 'rest', 'film', 'wave', 'fold'] as const)[(i * 3 + row) % 8];
          fans.push({ x, z, manner, facing: { x: COUPLE.x, z: mix(COUPLE.z, z, 0.35) } });
          continue;
        }
        const cut = pickFrom(rng, ['jacket', 'parka', 'jacket'] as const);
        const outfit = dresser.dress(
          {
            cut: fine ? cut : 'jacket',
            weave: 'plain',
            coat: pickFrom(rng, [0x17181d, 0x232a35, 0x2e2a2c, 0x33362f, 0x1d2430]),
            legs: pickFrom(rng, [0x16171b, 0x232a3a, 0x2a2622]),
            cowl: undefined,
            umbrella: undefined,
            phone: false,
            balloon: undefined,
            bag: undefined,
            gloves: undefined,
          },
          i % 3 === 1
        );
        press.push({
          figure: new Mannequin(front, outfit),
          camera: front.piece(CAMERA, 0xffffff, 'gloss'),
          x,
          z,
          yaw: Math.atan2(COUPLE.x - x, COUPLE.z - z),
          step: CLIMBERS.has(i) ? LADDER : 0,
          quirk,
        });
      }
    }
  }
  const cuts = fine ? undefined : (['coat', 'jacket'] as const);
  const audience = new Onlookers(behind, fans, { seed: 898, wardrobe: WARDROBES.soho, cuts });
  const ladders = press
    .filter(({ step }) => step > 0)
    .map((reporter) => ({ reporter, frame: front.piece(LADDER_FRAME, 0xffffff, 'metal') }));
  const her = new Mannequin(front, HER);
  const him = new Mannequin(front, HIM);
  const tie = front.piece(BOW_TIE, 0xffffff);
  const earrings = front.piece(EARRINGS, 0xffffff, 'metal');
  const lamps = [-1, 1].map((side) => ({
    side,
    stand: front.piece(TRIPOD, 0xffffff, 'metal'),
    frame: front.piece('box', 0x0b0b0c),
    panel: front.piece('box', 0xfff6e8, 'glow'),
  }));

  yield* front.raiseInTurns(group, fine ? 'near' : 'far', {
    mixed: true,
    shadowless: true,
    names: { head: 'premiere-crowd', [CAMERA.name]: 'press-cameras' },
  });
  if (behind !== front) yield* behind.raiseInTurns(group, 'near', { mixed: true, distant: true, shadowless: true });
  for (const lamp of lamps) pressLamp(front, group, lamp);

  const flash = reduced ? null : cameraFlash(group);

  function shoot({ figure, camera, x, z, yaw, step, quirk }: Reporter, t: number) {
    const { shot, into } = shotOf(t, quirk);
    const sway = Math.sin(t * 0.7 + quirk);
    const breath = 0.005 * Math.sin(t * 1.5 + quirk * 2);
    const [reach, check] = [shot === 'reach' ? into : 0, shot === 'check' ? into : 0];
    figure.stand(x, PAVING + step, z, yaw + 0.05 * sway);
    const { rig } = figure;
    const lean = 0.12 - 0.13 * reach + breath;
    const tilt = 0.02 + 0.42 * reach + 0.5 * check;
    const spot = () =>
      towards(towards(rig.onChest(0.012, 1.632, 0.125), [0, 2.02, 0.24], reach), [0.01, 1.32, 0.36], check);
    const grip = (side: number) => {
      const [x, y, z] = spot();
      return {
        at: [x + side * 0.085, y - 0.09, z - 0.01] as const,
        still: true,
        curl: 1.1,
        pole: [side * 0.35, -1, 0] as const,
      };
    };
    strike(figure, {
      hips: [0.02 * sway, -0.05 * (1 - reach) + breath, -0.02],
      pelvis: [lean * 0.4, 0, -0.03 * sway],
      chest: [lean, 0.03 * sway, 0.02 * sway],
      head: [mix(0.02, -0.3, reach) + 0.5 * check, 0, 0.03 * sway],
      feet: [
        { at: [step ? 0.1 : 0.14, 0.08, step ? 0.03 : 0.14], out: 0.18 },
        { at: [step ? -0.1 : -0.13, 0.08, step ? 0 : -0.12], out: 0.35 },
      ],
      hands: () => [grip(1), grip(-1)],
    });
    front.put(camera, ...spot(), 1, tilt);
    figure.darken(0, 0.01, 0.38, 0.42, step);
  }

  function pose(t: number) {
    const look = Math.sin(t * 0.81);
    const turn = smooth(-0.75, 0.75, look) * 2 - 1;
    const later = smooth(-0.75, 0.75, Math.sin(t * 0.81 - 0.45)) * 2 - 1;
    const breath = 0.004 * Math.sin(t * 1.4);
    const wave = Math.sin(t * 4.31) * smooth(-0.5, -0.1, Math.sin(t * 0.52));

    him.stand(0.36, CARPET, -13.3, -0.1);
    const his: Stance = {
      hips: [0.03 * turn, breath - 0.008, 0],
      pelvis: [0, 0.12 * turn, -0.03 * turn],
      chest: [-0.02, 0.26 * turn, 0.02 * turn],
      head: [0.02, 0.72 * turn, 0.03 * turn],
      feet: [
        { at: [0.13, 0.08, 0.05], out: 0.32 },
        { at: [-0.1, 0.08, -0.02], out: 0.12 },
      ],
      hands: [
        { at: [0.25, 0.9, 0.05], curl: 0.5 },
        { at: [-0.5, 1.09, -0.1], still: true, curl: 0.35, pole: [-0.3, -1, -0.7] },
      ],
    };
    strike(him, his);
    front.fix(tie, him.rig.back.at, him.rig.back.way);
    him.darken(0, 0, 0.36, 0.38);

    her.stand(-0.24, CARPET, -13.2, 0.06);
    const palm: Vec = [-0.36 - 0.07 * wave, 1.6, 0.16];
    strike(her, {
      hips: [-0.025 * later, breath, 0],
      pelvis: [0, 0.14 * later, 0.05],
      chest: [-0.03, 0.3 * later, -0.03],
      head: [-0.02, 0.62 * later, -0.06 + 0.03 * wave],
      feet: [
        { at: [0.08, 0.08, 0.05], out: 0.1 },
        { at: [-0.08, 0.08, -0.03], out: 0.2 },
      ],
      hands: [
        { at: [0.215, 1.0, 0.1], curl: 0.5, pole: [0.9, -0.4, -0.6] },
        { at: palm, curl: 0.05, pole: [-0.45, -1, -0.35] },
      ],
    });
    front.fix(earrings, her.rig.neck, bearing(-0.02, 0.62 * later, -0.06 + 0.03 * wave), HER.physique.head);
    her.darken(0, 0, 0.5, 0.52);
  }

  const lamp = new THREE.Vector3();
  function animate(t: number) {
    for (const reporter of press) shoot(reporter, t);
    for (const { reporter, frame } of ladders) {
      front.frame(reporter.x, PAVING, reporter.z, reporter.yaw);
      front.put(frame, 0, 0, 0);
    }
    pose(t);
    audience.pose(t, PAVING);
    front.commit();
    if (behind !== front) behind.commit();
    if (flash) {
      const { shot, age } = premiereTiming(performance.now());
      const { pool, index } = press[(shot % 2) * PRESS + ((shot * 5 + 2) % PRESS)].camera;
      const m = pool.matrices.subarray(index * 16, index * 16 + 16);
      lamp.set(...FLASH);
      flash.position.set(
        m[0] * lamp.x + m[4] * lamp.y + m[8] * lamp.z + m[12],
        m[1] * lamp.x + m[5] * lamp.y + m[9] * lamp.z + m[13],
        m[2] * lamp.x + m[6] * lamp.y + m[10] * lamp.z + m[14]
      );
      flash.material.uniforms.strength.value = Math.exp(-Math.max(0, age - 62) / 97);
    }
  }
  animate(0);
  return animate;
}

function pressLamp(front: Puppets, group: THREE.Group, { side, stand, frame, panel }: PressLamp) {
  const [x, z] = [side * 2.62, -11.05];
  const yaw = Math.atan2(COUPLE.x - x, COUPLE.z - z);
  const [tilt, tall] = [0.32, 2.3];
  front.frame(x, PAVING, z, yaw);
  front.put(stand, 0, 0, 0);
  front.put(frame, 0, tall, 0, [0.42, 0.3, 0.05], tilt);
  front.put(panel, 0, tall - 0.026 * Math.sin(tilt), 0.026 * Math.cos(tilt), [0.38, 0.26, 0.02], tilt);
  markLamp(
    group,
    { colour: 0xfff0dc, intensity: 0.42, reach: 5.6, size: 0.45 },
    { x: x + 0.2 * Math.sin(yaw), y: PAVING + tall, z: z + 0.2 * Math.cos(yaw) }
  );
}

/** One small flare at a time may flash, never the whole screen. */
function cameraFlash(group: THREE.Group) {
  const flare = new THREE.Mesh(
    new THREE.PlaneGeometry(2.66, 2.66),
    new THREE.ShaderMaterial({
      uniforms: { strength: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 p;
    void main(){
      p=uv*2.-1.;
      vec4 centre=modelViewMatrix*vec4(0.,0.,0.,1.);
      centre.xy+=position.xy;
      gl_Position=projectionMatrix*centre;
    }`,
      fragmentShader: `varying vec2 p;
    uniform float strength;
    void main(){
      float d=length(p);
      float spike=exp(-abs(p.x)*61.)+exp(-abs(p.y)*61.);
      float rays=exp(-abs(abs(p.x)-abs(p.y))*58.);
      float glow=3.*exp(-6.*d)+(2.1*spike+rays)*(1.-smoothstep(.02,.87,d));
      gl_FragColor=vec4(1.21,1.68,2.17,strength*glow);
    }`,
    })
  );
  flare.name = 'camera-flash';
  group.add(flare);
  return flare;
}

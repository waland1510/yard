import * as THREE from 'three';
import { heart, SWEETS } from '../confections';
import { bushInStreet } from '../foliage';
import { modelled } from '../modelled';
import { vertexShader } from '../night-shaders';
import { makeRng, pickFloat } from '../rng';
import { limb } from '../stagecraft/bank-limb';
import { gateArch, gateName } from '../stagecraft/regents-park-gate';
import type { Painter } from '../street-atlas';
import type { Point } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { rose } from './blooms';
import { gingham, picnic, ponyAhead } from './regents-park-picnic';
import { plinth, ROSES, topiaryAhead, unicornTopiary } from './regents-park-topiary';

const hsl = { h: 0, s: 0, l: 0 };
const LEAVES = [0x7fb05e, 0x9ac470, 0x6a9c56];

const name: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#e0287f';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ffe3ef';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  glow.globalAlpha = 0.5;
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#ffffff';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `italic 700 ${h * 0.82}px "Snell Roundhand", "Brush Script MT", cursive`;
    layer.fillText('Regent’s Park', w / 2, h * 0.53, w * 0.7);
    layer.font = `${h * 0.46}px Georgia, serif`;
    layer.fillText('♥', w * 0.07, h * 0.54);
    layer.fillText('♥', w * 0.93, h * 0.54);
  }
};

const menu: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#fff5f8';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ff5fa8';
  ctx.lineWidth = 9;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#d81b78';
  for (const [text, y, size] of [
    ['Please feed', 0.22, 0.2],
    ['the ponies', 0.44, 0.2],
    ['CAKE ONLY', 0.74, 0.17],
  ] as const) {
    ctx.font = y > 0.6 ? `700 ${h * size}px "Trebuchet MS", sans-serif` : `italic 700 ${h * size}px Georgia, serif`;
    ctx.fillText(text, w / 2, h * y, w * 0.86);
  }
};

function roseArch({ kit }: Stage) {
  const rng = makeRng(410);
  const [green, bloom] = kit.fine ? [34, 26] : [9, 7];
  const spots: Point[] = [];
  for (let i = 0; i <= 14; i++) {
    const x = (i / 14 - 0.5) * 7.1;
    spots.push([x, gateArch(x) + 0.86, -10]);
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) spots.push([side * (4.58 + 0.09 * Math.sin(i * 2)), 0.5 + i * 0.7, -9.55]);
  for (const [i, [x, y, z]] of spots.entries()) {
    const size: Point = [0.42, 0.3, 0.3];
    bushInStreet(kit, rng, { size, colours: LEAVES, spray: 'broad', cards: green, leaf: 0.3 }, [x, y, z]);
    const petals = { size: [0.4, 0.28, 0.3], colours: [ROSES[i % 5], ROSES[(i + 2) % 5]] } as const;
    bushInStreet(kit, rng, { ...petals, spray: 'blossom', cards: bloom, leaf: 0.26 }, [x, y + 0.06, z + 0.16]);
    if (kit.fine)
      for (let k = 0; k < 3; k++) {
        const at: Point = [x + (kit.extra() - 0.5) * 0.6, y + (kit.extra() - 0.4) * 0.4, z + 0.36];
        const way: Point = [kit.extra() - 0.5, kit.extra() - 0.3, 1];
        rose(kit, ROSES[(i + k) % 5], at, way, 0.1 + kit.extra() * 0.05, { spin: k, light: true });
      }
  }
}

function rainbow({ group }: Stage) {
  const bow = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 15),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      vec3 band(float k){
        vec3 a=vec3(1.,.42,.66),b=vec3(1.,.72,.5),c=vec3(1.,.92,.55),d=vec3(.6,.93,.76),e=vec3(.55,.8,1.),f=vec3(.78,.66,1.);
        float s=k*5.;
        vec3 m=mix(a,b,smoothstep(.35,.65,s));
        m=mix(m,c,smoothstep(1.35,1.65,s));
        m=mix(m,d,smoothstep(2.35,2.65,s));
        m=mix(m,e,smoothstep(3.35,3.65,s));
        return mix(m,f,smoothstep(4.35,4.65,s));
      }
      void main(){
        vec2 p=(vUv-vec2(.5,0.))*vec2(26.,15.);
        float k=(8.6-length(p))/3.1;
        float edge=smoothstep(0.,.07,k)*(1.-smoothstep(.93,1.,k));
        gl_FragColor=vec4(band(clamp(k,0.,1.)),edge*.9*smoothstep(0.,2.4,p.y));
      }`,
    })
  );
  bow.name = 'park-rainbow';
  bow.position.set(0, 7.3, -25);
  group.add(bow);
}

function wings(size: number, reach: number, curves: number) {
  const outline = new THREE.Shape();
  outline.moveTo(0.008, 0.03);
  outline.bezierCurveTo(0.06, 0.17, 0.2, 0.21, 0.235, 0.15);
  outline.bezierCurveTo(0.26, 0.08, 0.17, 0.02, 0.11, 0);
  outline.bezierCurveTo(0.19, -0.02, 0.2, -0.1, 0.15, -0.15);
  outline.bezierCurveTo(0.09, -0.19, 0.03, -0.1, 0.008, -0.03);
  return new THREE.ShapeGeometry(outline, curves)
    .translate(-reach, 0, 0)
    .scale(size, size, 1)
    .translate(reach, 0, 0)
    .rotateX(-Math.PI / 2);
}

const butterfly = (fine: boolean) =>
  modelled((kit) => {
    const curves = fine ? 4 : 2;
    kit.shape(wings(1, 0, curves), 'solid', 0xb0447e, [0, 0, 0], [1, 1, 1]);
    kit.shape(wings(0.82, 0.1, curves), 'solid', 0xffffff, [0, 0.002, 0], [1, 1, 1]);
    if (!fine) return;
    kit.shape(wings(0.4, 0.12, curves), 'solid', 0xffe3a6, [0, 0.004, 0], [1, 1, 1]);
    const body = limb(
      [
        [0, 0, -0.1, 0.003],
        [0, 0, -0.06, 0.012],
        [0, 0, 0.02, 0.01],
        [0, 0, 0.11, 0.003],
      ],
      { sides: 4, steps: 5 }
    );
    kit.shape(body, 'solid', 0x7a3a5c, [0, 0, 0], [1, 1, 1]);
  });

function butterflies({ group, rng, fine, onTick }: Stage) {
  const count = 9;
  const wing = butterfly(fine);
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
  const wings = new THREE.InstancedMesh(wing, paint, count * 2);
  wings.name = 'butterflies';
  wings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  wings.frustumCulled = false;
  const homes = Array.from({ length: count }, (_, i) => ({
    x: pickFloat(rng, -7, 7),
    y: pickFloat(rng, 1.4, 3.6),
    z: pickFloat(rng, -10.6, -8.6),
    beat: pickFloat(rng, 11, 16),
    phase: i * 1.9,
  }));
  homes.forEach((_, i) => {
    for (const side of [0, 1]) wings.setColorAt(i * 2 + side, new THREE.Color(SWEETS[i % SWEETS.length]));
  });
  group.add(wings);
  const [fly, flap] = [new THREE.Object3D(), new THREE.Object3D()];
  fly.add(flap);
  onTick((t) => {
    homes.forEach(({ x, y, z, beat, phase }, i) => {
      fly.position.set(
        x + Math.sin(t * 0.5 + phase) * 0.9,
        y + Math.sin(t * 1.1 + phase * 2) * 0.35,
        z + Math.cos(t * 0.42 + phase) * 0.5
      );
      fly.rotation.set(0.5, Math.sin(t * 0.4 + phase) * 2, 0);
      for (const side of [0, 1]) {
        flap.scale.x = side ? -1 : 1;
        flap.rotation.z = (side ? -1 : 1) * (0.35 + Math.sin(t * beat + phase) * 0.8);
        fly.updateMatrixWorld(true);
        wings.setMatrixAt(i * 2 + side, flap.matrixWorld);
      }
    });
    wings.instanceMatrix.needsUpdate = true;
  });
}

export const regentsPark: Restyle = {
  without: ['park-name', 'park-sunrise', 'park-dapples'],
  atlas: [1024, 512],
  paint: (colour, { name: part, ground }) => {
    if (part !== 'grove-leaves' || ground) return;
    colour.getHSL(hsl, THREE.SRGBColorSpace);
    if (hsl.h > 0.16 && hsl.h < 0.8) return;
    colour.setHSL(0.94, 0.78, 0.66 + hsl.l * 0.24, THREE.SRGBColorSpace).multiplyScalar(1.5);
  },
  *add(stage) {
    yield* topiaryAhead(stage.fine);
    yield* ponyAhead(stage.fine);
    const { kit, atlas, breeze, onTick } = stage;
    gateName(kit, atlas.cell('name', 1010, 124, name));
    roseArch(stage);
    yield;
    for (const side of [-1, 1]) {
      kit.at(side * 6.3, 0.06, -9.15, 0, () => plinth(kit, 0.95));
      kit.at(side * 6.3, 1.06, -9.15, 0, () =>
        kit.within(new THREE.Matrix4().makeScale(-side, 1, 1), () =>
          kit.at(-0.3, 0, 0, Math.PI / 2 - 0.22, () =>
            kit.within(new THREE.Matrix4().makeScale(1.12, 1.12, 1.12), () => unicornTopiary(kit))
          )
        )
      );
      yield;
    }
    const board = atlas.cell('menu', 380, 250, menu);
    kit.at(-2.75, 0.07, -10.2, 0.32, () => {
      for (const dx of [-0.5, 0.5]) kit.rod('trim', 0xff8fc0, [dx, 0, -0.04], [dx, 1.5, -0.04], 0.035);
      kit.slab('solid', 0xff8fc0, [0, 1.12, -0.03], [1.26, 0.86, 0.04]);
      kit.pane(board, 0, 0.74, 0, 1.16, 0.77);
      heart(kit, [0, 1.52, -0.02], 0.34, 0xff3f94);
    });
    yield;
    picnic(kit, atlas.cell('gingham', 256, 256, gingham), [0.1, 0.09, -12.9]);
    rainbow(stage);
    butterflies(stage);
    onTick((t) => {
      breeze.value = t;
    });
  },
};

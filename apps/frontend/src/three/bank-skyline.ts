import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { cityTowers, type Tower, towerOffices } from './city-towers';
import { noise, vertexShader } from './night-shaders';
import { makeRng, pickFrom } from './rng';

// Lit offices, divided by dark mullions and occasional unoccupied floors.
function officeLights() {
  const rng = makeRng(153);
  return paintTexture(512, 1024, (ctx) => {
    ctx.fillStyle = '#0b2035';
    ctx.fillRect(0, 0, 512, 1024);
    for (let y = 0; y < 64; y++) {
      const on = rng() > 0.31;
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle =
          on && rng() > 0.44
            ? pickFrom(rng, ['#efbc78', '#fff2bf', '#9ce2ed', '#4f90b6'])
            : pickFrom(rng, ['#163551', '#275270', '#122139']);
        ctx.fillRect(x * 32 + 2, y * 16 + 1, 28, 12);
        ctx.fillStyle = '#152b41';
        ctx.fillRect(x * 32 + 15, y * 16 + 1, 2, 12);
      }
    }
  });
}

// Wrap the spiral bands and diagonal steel lattice around the tapering glass shell.
function diamondGlass(fine: boolean) {
  const rng = makeRng(30);
  if (fine) return slenderGlass(rng);
  return paintTexture(1024, 1024, (ctx) => {
    ctx.fillStyle = '#061829';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 64; x++) {
        const stripe = (x + Math.floor(y / 2)) % 8;
        ctx.fillStyle =
          stripe < 3 ? '#0d2b49' : pickFrom(rng, ['#1f6789', '#357494', '#50b1c6', '#163654', '#195675', '#314768']);
        ctx.fillRect(x * 16, (y * 1024) / 48, 15, 19);
        if (rng() > 0.72) {
          ctx.fillStyle = rng() > 0.65 ? '#ffd991' : '#b1faff';
          ctx.fillRect(x * 16, (y * 1024) / 48 + 2, 14, 6);
        }
      }
    }
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#8ccee8';
    for (let x = -512; x <= 1536; x += 64) {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + side * 512, 1024);
        ctx.stroke();
      }
    }
  });
}

function slenderGlass(rng: () => number) {
  return paintTexture(1024, 1024, (ctx) => {
    ctx.fillStyle = '#07182a';
    ctx.fillRect(0, 0, 1024, 1024);
    const [columns, rows] = [72, 64];
    const [w, h] = [1024 / columns, 1024 / rows];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const dark = (x + y * 0.75) % 12 < 4.4;
        ctx.fillStyle = dark
          ? pickFrom(rng, ['#0c2439', '#0e2a44', '#0a2034'])
          : pickFrom(rng, ['#1d5674', '#2a6d88', '#1a4c69', '#357f97', '#22607d']);
        ctx.fillRect(x * w, y * h, w - 1.2, h - 1.6);
        if (rng() < (dark ? 0.1 : 0.3)) {
          ctx.fillStyle = pickFrom(rng, ['#ffd695', '#fbe9c4', '#c8ecf0']);
          ctx.fillRect(x * w, y * h + h * 0.3, w - 1.2, h * 0.42);
        }
      }
    }
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = 'rgba(158,205,224,.75)';
    for (let x = -1024; x <= 2048; x += 1024 / 18) {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + side * 768, 1024);
        ctx.stroke();
      }
    }
  });
}

const NEAR_TOWERS: readonly Tower[] = [
  { x: -33.5, z: -60, size: [7, 23, 7], yaw: 0.3, tint: 0xb9c6d2 },
  { x: -26.6, z: -56, size: [5, 29.5, 6], yaw: 0.2, tint: 0xd9d4c8 },
  { x: -10, z: -63, size: [6.4, 24.5, 6], yaw: 0.12, tint: 0xc2ccd6 },
  { x: 11.4, z: -58, size: [5.2, 31, 5.4], yaw: -0.2, tint: 0xd5d6d0, slant: 3.4 },
  { x: 19.4, z: -56, size: [7.4, 33, 7], yaw: -0.32, tint: 0xc6d4de },
  { x: 27.6, z: -64, size: [6, 38, 6], yaw: -0.28, tint: 0xb4c6d6, slant: -9 },
  { x: 34.5, z: -61, size: [5, 21, 6], yaw: -0.4, tint: 0xd8cfc0 },
];
const FAR_TOWERS: readonly Tower[] = Array.from({ length: 17 }, (_, i) => {
  const [near, rng] = [i % 2 === 0, makeRng(700 + i)];
  return {
    x: (i - 8) * 6.6 + rng() * 3,
    z: near ? -76 - rng() * 5 : -90 - rng() * 5,
    size: [4.4 + rng() * 4, (near ? 27 : 33) + rng() * 17, 5],
    yaw: (rng() - 0.5) * 0.7,
    tint: pickFrom(rng, [0xaebccb, 0xc8c8c2, 0x9fb4c4]),
    slant: rng() > 0.7 ? 2.4 : 0,
  };
});

function mirrorSky(shell: THREE.BufferGeometry, [x, z]: readonly [number, number]) {
  const { position, normal } = shell.attributes;
  const colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [ex, ey, ez] = [-x - position.getX(i), 2 - position.getY(i), -z - position.getZ(i)];
    const facing = (ex * normal.getX(i) + ey * normal.getY(i) + ez * normal.getZ(i)) / Math.hypot(ex, ey, ez);
    colours.fill(0.62 + 0.75 * (1 - Math.max(0, facing)) ** 2, i * 3, i * 3 + 3);
  }
  shell.setAttribute('color', new THREE.BufferAttribute(colours, 3));
}

export function bankSkyline(group: THREE.Group, fine: boolean) {
  const time = { value: 0 };
  const cloudBank = new THREE.Mesh(
    new THREE.PlaneGeometry(236, 96),
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader,
      fragmentShader: `
    varying vec2 vUv;
    uniform float time;
    ${noise}
    void main(){
      vec2 q=vUv*vec2(7.,10.)+vec2(time*.031,0.);
      q.y+=.63*noiseAt(q*.72);
      float band=noiseAt(q)*.57+noiseAt(q*2.16)*.25+noiseAt(q*4.9)*.13+noiseAt(q*9.6)*.05;
      float fog=smoothstep(.23,.81,band);
      float edge=smoothstep(0.,.17,min(vUv.x,1.-vUv.x))*smoothstep(.15,.41,vUv.y)*(1.-smoothstep(.74,1.,vUv.y));
      vec3 shade=mix(vec3(.091,.23,.31),vec3(.003,.009,.041),smoothstep(.19,.74,vUv.y));
      gl_FragColor=vec4(shade,edge*fog*.87);
    }`,
    })
  );
  cloudBank.name = 'set-sky';
  cloudBank.position.set(0, 48, -82);
  group.add(cloudBank);
  const offices = fine ? towerOffices() : officeLights();
  const diamonds = diamondGlass(fine);
  const windows = new THREE.MeshBasicMaterial({ map: offices });
  const glass = new THREE.MeshBasicMaterial({ map: diamonds, vertexColors: fine });
  const red = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.018, 0.01) });
  const steel = new THREE.MeshBasicMaterial({ color: 0x112036 });
  const beacon = new THREE.SphereGeometry(0.138, 8, 6);
  const box = new THREE.BoxGeometry();
  function slab(mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new THREE.Mesh(box, mat);
    mesh.name = 'city-tower';
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    group.add(mesh);
    return mesh;
  }

  const profile = [
    [4.1, 0],
    [5, 5],
    [5.82, 13],
    [5.87, 17],
    [5.66, 22],
    [5.23, 26],
    [4.53, 30],
    [3.58, 33],
    [2.14, 35.7],
    [1.21, 36.65],
    [0.52, 37],
    [0, 37.1],
  ];
  const outline = profile.map(([r, h]) => new THREE.Vector2(r, h));
  const shell = new THREE.LatheGeometry(fine ? new THREE.SplineCurve(outline).getPoints(40) : outline, 64);
  const uv = shell.getAttribute('uv');
  const pos = shell.getAttribute('position');
  for (let i = 0; i < uv.count; i++) uv.setY(i, pos.getY(i) / 37.1);
  const gherkin = new THREE.Mesh(shell, glass);
  gherkin.name = 'gherkin';
  gherkin.position.set(-19.6, 0, -51);
  group.add(gherkin);
  const tick = (t: number) => {
    time.value = t;
    red.color.r = 1.8 + 1.45 * Math.sin(t * 3.5);
  };
  if (fine) {
    mirrorSky(shell, [-19.6, -51]);
    group.add(cityTowers([...NEAR_TOWERS, ...FAR_TOWERS], offices));
    for (const { x, z, size } of NEAR_TOWERS.filter(({ size: [, h] }) => h > 25)) {
      slab(steel, x, size[1] + 1.4, z, size[0] * 0.5, 2.8, 2.4);
      const lamp = new THREE.Mesh(beacon, red);
      lamp.name = 'city-beacon';
      lamp.position.set(x, size[1] + 3.1, z);
      group.add(lamp);
    }
    return { textures: [offices, diamonds], tick };
  }
  for (const [x, z, w, h] of [
    [-33, -59, 9, 24],
    [-26, -55, 6, 29],
    [-8, -62, 8, 24],
    [1, -69, 9, 29],
    [10, -58, 6, 32],
    [18, -54, 10, 33],
    [26, -64, 7, 38],
    [33, -61, 5, 21],
  ]) {
    const tower = slab(windows, x, h / 2, z, w, h, 7);
    tower.rotation.y = x > 0 ? -0.3 : 0.23;
    slab(steel, x, h + 0.29, z, w * 0.79, 0.58, 5);
    if (h >= 29) {
      slab(steel, x, h + 1.63, z, 0.12, 2.8, 0.12);
      const light = new THREE.Mesh(beacon, red);
      light.name = 'city-beacon';
      light.position.set(x, h + 3.11, z);
      group.add(light);
    }
  }
  return { textures: [offices, diamonds], tick };
}

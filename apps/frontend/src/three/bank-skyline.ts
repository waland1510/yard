import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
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
function diamondGlass() {
  const rng = makeRng(30);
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

export function bankSkyline(group: THREE.Group) {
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
  cloudBank.position.set(0, 48, -82);
  group.add(cloudBank);
  const offices = officeLights();
  const diamonds = diamondGlass();
  const windows = new THREE.MeshBasicMaterial({ map: offices });
  const glass = new THREE.MeshBasicMaterial({ map: diamonds });
  const red = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.018, 0.01) });
  const steel = new THREE.MeshBasicMaterial({ color: 0x112036 });
  const beacon = new THREE.SphereGeometry(0.138, 8, 6);
  const box = new THREE.BoxGeometry();
  function slab(mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new THREE.Mesh(box, mat);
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
  const shell = new THREE.LatheGeometry(
    profile.map(([r, h]) => new THREE.Vector2(r, h)),
    64
  );
  const uv = shell.getAttribute('uv');
  const pos = shell.getAttribute('position');
  for (let i = 0; i < uv.count; i++) uv.setY(i, pos.getY(i) / 37.1);
  const gherkin = new THREE.Mesh(shell, glass);
  gherkin.name = 'gherkin';
  gherkin.position.set(-19.6, 0, -51);
  group.add(gherkin);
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
      light.position.set(x, h + 3.11, z);
      group.add(light);
    }
  }
  return {
    textures: [offices, diamonds],
    tick(t: number) {
      time.value = t;
      red.color.r = 1.8 + 1.45 * Math.sin(t * 3.5);
    },
  };
}

import * as THREE from 'three';
import { brickwork } from './baker-textures';
import { makePavingTexture, paintTexture } from './canvas-textures';
import { chinatownGate } from './chinatown-gate';
import { disposeLandmark } from './dispose-landmark';
import { landmarkDetails } from './landmark-details';
import { lionDance } from './lion-dance';
import { noise, vertexShader } from './night-shaders';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';
import { streetCrowd } from './street-crowd';

function wetStreet(group: THREE.Group) {
  const paving = new THREE.PlaneGeometry(108, 47);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 23, uv.getY(i) * 10);
  const street = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({ color: 0x735572, map: makePavingTexture(), roughness: 0.412 })
  );
  street.rotation.x = -Math.PI / 2;
  street.receiveShadow = true;
  street.position.set(0, 0.072, -28.86);
  group.add(street);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 29),
    new THREE.ShaderMaterial({
      vertexShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fragmentShader: `
      varying vec2 vUv;
      ${noise}
      void main(){
        vec2 p=vec2((vUv.x-.5)*50.,vUv.y*29.);
        float n=noiseAt(p*vec2(11.,69.));
        float pool=noiseAt(p*vec2(1.7,4.6));
        float x=abs(p.x+.41*(n-.5)+.38*(pool-.5))/max(1.,p.y);
        float red=exp(-abs(x-.203)*22.)+exp(-abs(x-.43)*18.)+.56*exp(-abs(x-.99)*9.);
        float sign=exp(-x*8.)+.72*exp(-abs(x-.72)*17.);
        vec3 light=vec3(1.73,.038,.074)*red+vec3(1.73,.62,.117)*sign;
        light+=vec3(.08,1.03,1.47)*exp(-abs(x-.86)*19.);
        float wet=smoothstep(.24,.862,n*.598+pool*.402);
        gl_FragColor=vec4(light,(.076+.694*wet)*smoothstep(1.2,3.7,p.y)*(1.-smoothstep(12.,21.,p.y)));
      }`,
    })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, 0.081, -14.5);
  group.add(glow);
}

function shopSign(label: string, ink: string, background: string) {
  return paintTexture(1024, 160, (ctx) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1024, 160);
    ctx.lineWidth = 4;
    ctx.strokeStyle = ctx.fillStyle = ctx.shadowColor = ink;
    ctx.shadowBlur = 13;
    ctx.strokeRect(8, 8, 1008, 144);
    ctx.font = 'bold 91px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 512, 86, 906);
  });
}

function gerrardStreet(group: THREE.Group, textures: THREE.Texture[]) {
  const { block, addTo, cube, round } = landmarkDetails();
  const rng = makeRng(70);
  const paint = (color: number, emissive: number) => new THREE.MeshStandardMaterial({ color, emissive });
  const gold = paint(0xffb539, 0x944d05);
  const dark = paint(0x19172c, 0x0e0615);
  const lacquer = paint(0x99081b, 0x440413);
  const stone = paint(0xdfaa83, 0x56282c);
  const jade = paint(0x12615f, 0x032c37);
  const wallMap = brickwork();
  wallMap.wrapS = wallMap.wrapT = THREE.RepeatWrapping;
  wallMap.repeat.set(2, 3);
  textures.push(wallMap);
  const wall = new THREE.MeshStandardMaterial({
    map: wallMap,
    emissiveMap: wallMap,
    emissive: 0x52183c,
    color: 0xbe8473,
  });
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 0.71, 0.162) });
  const silk = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.22, 0.012, 0.008) });
  const halo = lampHalo();
  textures.push(halo);
  function sign(label: string, ink: string, bg: string) {
    const map = shopSign(label, ink, bg);
    textures.push(map);
    return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.76, 1.56, 1.27) });
  }
  const signs = [
    sign('點心   DIM SUM', '#ffdb71', '#a20724'),
    sign('茶樓   TEA HOUSE', '#adfff3', '#034049'),
    sign('NOODLES   麵', '#fff09a', '#790f37'),
  ];
  const street = sign('GERRARD STREET   W1', '#201a27', '#ffeae2');
  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const rib = new THREE.TorusGeometry(1, 0.021, 5, 16).rotateX(Math.PI / 2);
  const glows: number[] = [];
  function lantern(x: number, y: number, z: number, r: number) {
    block(silk, x, y, z, r, r * 1.01, r, 0, sphere);
    for (let j = -2; j <= 2; j++) {
      const w = r * Math.sqrt(1 - (j * 0.331) ** 2);
      block(lacquer, x, y + r * j * 0.329, z, w, w, w, 0, rib);
    }
    for (const side of [-1, 1]) block(gold, x, y + side * 0.947 * r, z, 0.476 * r, 0.174 * r, 0.476 * r, 0, round);
    block(gold, x, y - 1.375 * r, z, 0.094 * r, 0.783 * r, 0.094 * r, 0, round);
    block(warm, x, y - 1.119 * r, z, 0.186 * r, 0.184 * r, 0.186 * r, 0, sphere);
    glows.push(x, y, z + r);
  }

  for (const side of [-1, 1]) {
    for (let index = 0; index < 5; index++) {
      const x = (12.22 + 8.18 * index) * side;
      const h = 12.34 + rng() * 4;
      const z = -13.98;
      block(wall, x, h * 0.5, z - 2.91, 8.18, h, 5.8);
      block(stone, x, h, z - 2.8, 8.45, 0.26, 6.41);
      block(dark, x, h + 0.211, z - 2.81, 8.61, 0.245, 6.53);
      block(wall, x + 2.63, h + 0.74, z - 2.11, 1.46, 1.48, 1.29);
      for (let floor = 0; floor < 3; floor++) {
        for (let j = -1; j <= 1; j++) {
          const u = x + j * 2.53;
          const y = 5.67 + floor * 2.998;
          block(stone, u, y, z, 1.624, 2.21, 0.227);
          block(rng() > 0.51 ? warm : dark, u, y, z + 0.137, 1.44, 2.038, 0.095);
          block(dark, u, y, z + 0.196, 0.087, 2.098, 0.085);
          block(dark, u, y + 0.197, z + 0.195, 1.48, 0.079, 0.088);
          block(stone, u, y - 1.105, z + 0.156, 1.833, 0.162, 0.417);
        }
      }
      block(side < 0 ? lacquer : jade, x, 2, z + 0.313, 8.14, 4.03, 0.58);
      block(signs[(index + (side > 0 ? 1 : 0)) % 3], x, 3.582, z + 0.68, 7.79, 1.034, 0.202);
      block(gold, x, 2.996, z + 0.661, 8.06, 0.107, 0.305);
      for (let j = -3; j <= 3; j++) {
        const u = x + j * 1.029;
        block(j === 0 ? dark : warm, u, 1.591, z + 0.647, 0.926, 2.418, 0.071);
        block(dark, u, 2.218, z + 0.704, 0.976, 0.104, 0.073);
        block(dark, u, 1.691, z + 0.704, 0.068, 2.563, 0.083);
      }
      for (const s of [-1, 1]) lantern(x + s * 3.51, 2.589, z + 1.19, 0.372);
    }
    block(street, side * 9.762, 4.558, -13.56, 2.918, 0.482, 0.158);
    for (let i = 0; i < 6; i++) {
      const z = -20.03 - i * 4.85;
      block(wall, side * 9.48, 5.58, z, 4, 11.2, 4.84);
      block(i % 2 ? jade : lacquer, side * 7.441, 2, z, 0.364, 4, 4.794);
      block(signs[i % 3], side * 7.211, 3.46, z, 4.413, 0.791, 0.111, (-side * Math.PI) / 2);
      for (let j = -1; j <= 1; j++) {
        for (const y of [1.71, 5.85, 8.74])
          block(rng() < 0.75 ? warm : dark, side * 7.211, y, z + j * 1.387, 0.084, 1.841, 1.059);
      }
      lantern(side * 6.82, 2.899, z, 0.287);
    }
    for (const x of [2.611, 4.31, 6.507]) lantern(side * x, 3.079, -16.063, 0.341);
  }
  block(wall, 0, 5, -48, 31, 10, 3);
  for (let j = -6; j <= 6; j++)
    for (const y of [1.7, 5, 8]) block(rng() > 0.56 ? warm : dark, j * 1.861, y, -46.32, 1.13, 1.86, 0.179);
  function strand(depth: number, height: number, spacing: number, r: number, count: number, sag: number) {
    for (let j = -count; j <= count; j++) {
      const x = j * spacing;
      const y = height + sag * (j / count) ** 2;
      const rise = (sag * (2 * j + 1)) / (count * count);
      if (j < count)
        block(
          dark,
          x + spacing * 0.5,
          y + rise * 0.5,
          -depth,
          Math.hypot(spacing, rise) + 0.015,
          0.034,
          0.038,
          0,
          cube,
          Math.atan2(rise, spacing)
        );
      block(gold, x, y - 0.111, -depth, 0.022, 0.241, 0.022, 0, round);
      lantern(x, y - 0.218 - r, -depth, r);
    }
  }
  strand(9.26, 7.81, 1.302, 0.359, 10, 1.41);
  for (let i = 0; i < 6; i++) strand(19.31 + i * 4.391, 4.36 + i * 0.137, 1.128, 0.269, 6, 1.34);
  const points = new THREE.BufferGeometry();
  points.setAttribute('position', new THREE.Float32BufferAttribute(glows, 3));
  const light = new THREE.PointsMaterial({
    map: halo,
    size: 3.68,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    color: 0xff1a08,
  });
  group.add(new THREE.Points(points, light));
  addTo(group);
  return light;
}

// Two fans of paper burst on the gong, slowing into a flutter on the way down.
function festivalPaper(group: THREE.Group) {
  const rng = makeRng(710);
  const count = 168;
  const paper = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    count
  );
  paper.name = 'festival-paper';
  paper.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  paper.frustumCulled = false;
  group.add(paper);
  const palette = [
    new THREE.Color(1.86, 0.63, 0.046),
    new THREE.Color(1.79, 0.017, 0.041),
    new THREE.Color(2.24, 1.47, 0.34),
  ];
  const arcs = Array.from({ length: count }, (_, i) => {
    paper.setColorAt(i, palette[i % 3]);
    return {
      side: i % 2 ? 1 : -1,
      x: 2.14 + rng() * 1.75,
      z: -9.3 + 3.25 * rng(),
      drift: 5.7 * rng() - 2.03,
      height: 2.54 + 3.61 * rng(),
      spin: 5 + rng() * 7,
      duration: 2.32 + rng() * 1.51,
    };
  });
  const part = new THREE.Object3D();
  return (time: number) => {
    const t = time % 4;
    arcs.forEach(({ side, x, z, drift, height, spin, duration }, i) => {
      const u = Math.min(1, t / duration);
      const angle = spin * t + i;
      const arc = (1 - Math.exp(-13 * u)) * (1 - u);
      part.position.set(
        side * (x - drift * u) + 0.21 * Math.cos(angle),
        0.096 + height * arc,
        z + u * 0.51 * Math.sin(angle * 0.5)
      );
      part.rotation.set(angle * 0.46, angle, angle * 0.73);
      const size = Math.min(1, u * 28, (1 - u) * 12);
      part.scale.set(0.061 * size, 0.123 * size, 1);
      part.updateMatrix();
      paper.setMatrixAt(i, part.matrix);
    });
    paper.instanceMatrix.needsUpdate = true;
  };
}

export function buildChinatown() {
  const group = new THREE.Group();
  group.name = 'chinatown';
  group.rotation.y = Math.PI / 2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const textures: THREE.Texture[] = [];
  wetStreet(group);
  const gate = new THREE.Group();
  gate.scale.y = 1.166;
  group.add(gate);
  chinatownGate(gate, textures);
  const light = gerrardStreet(group, textures);
  const dance = lionDance(group);
  const confetti = festivalPaper(group);
  const crowd = streetCrowd(group, {
    seed: 70,
    count: 57,
    path: (x, lane) => ({
      depth: 10.12 + lane * 1.008 + 0.519 * Math.cos(x * 0.34),
      slope: -0.17646 * Math.sin(x * 0.34),
    }),
  });
  const spot = new THREE.PointLight(0xffcb81, 12, 6);
  spot.position.set(-1.42, 3.48, -5.366);
  group.add(spot);
  function pose(t: number) {
    dance(t);
    confetti(t);
    crowd(t);
    light.opacity = 0.78 + 0.077 * Math.sin(t * 4 * Math.PI);
  }
  pose(0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (!reduced) pose(visitSeconds);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}

import * as THREE from 'three';
import { brickwork, sashGlass } from './baker-textures';
import { makeTextTexture, paintTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { holbornNight, LAMPS } from './holborn-night';
import { courtTrees } from './holborn-trees';
import { landmarkDetails } from './landmark-details';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';
import { limestone } from './tower-art';

function courtClock() {
  return paintTexture(512, 512, (ctx) => {
    ctx.translate(256, 256);
    ctx.fillStyle = '#ffdc8a';
    ctx.fillRect(-256, -256, 512, 512);
    ctx.fillStyle = ctx.strokeStyle = '#120f1d';
    ctx.textAlign = 'center';
    ctx.font = 'bold 61px Georgia, serif';
    ctx.lineWidth = 8;
    for (const r of [243, 158]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const n of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
      ctx.fillText(n, 0, -175);
      ctx.rotate(Math.PI / 6);
    }
    ctx.beginPath();
    ctx.moveTo(-86, 87);
    ctx.lineTo(0, 0);
    ctx.lineTo(132, -119);
    ctx.lineWidth = 17;
    ctx.stroke();
    ctx.fillRect(-15, -15, 30, 30);
  });
}

export function buildHolborn() {
  const group = new THREE.Group();
  group.name = 'holborn';
  group.rotation.y = Math.PI;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const random = makeRng(199);
  const details = landmarkDetails();
  const { block, cube, round, addTo } = details;
  courtTrees(details);
  const brick = brickwork(),
    stone = limestone(),
    glass = sashGlass(),
    face = courtClock(),
    halo = lampHalo();
  const plate = makeTextTexture('H O L B O R N    C O U R T', {
    width: 1536,
    height: 160,
    fontFamily: 'Georgia, serif',
    bg: '#09252b',
    fg: '#ffde94',
    border: '#c99851',
    fontPx: 104,
  });
  const textures = [brick, stone, glass, face, halo, plate];
  brick.wrapS = brick.wrapT = stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
  brick.repeat.set(3.4, 3.9);
  const red = new THREE.MeshStandardMaterial({
    map: brick,
    bumpMap: brick,
    bumpScale: 0.089,
    emissiveMap: brick,
    emissive: 0x592323,
  });
  const ashlar = new THREE.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: 0.14, color: 0xcac6ac });
  const iron = new THREE.MeshStandardMaterial({ color: 0x101821, roughness: 0.36, metalness: 0.49 });
  const slate = new THREE.MeshStandardMaterial({ color: 0x16283a, roughness: 0.37 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xd1c7ac });
  const copper = new THREE.MeshStandardMaterial({ color: 0x346360, roughness: 0.42, metalness: 0.29 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xe19c44, emissive: 0x532004, metalness: 0.44 });
  const oak = new THREE.MeshStandardMaterial({ color: 0x412322 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x08121c });
  const amber = new THREE.MeshBasicMaterial({ map: glass, color: new THREE.Color(1.59, 1.04, 0.6) });
  const shaded = new THREE.MeshBasicMaterial({ map: glass, color: new THREE.Color(0.39, 0.18, 0.14) });
  const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.06, 0.19) });
  const flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 2.25, 0.71) });
  const glow = new THREE.MeshBasicMaterial({
    map: halo,
    opacity: 0.68,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pane = new THREE.PlaneGeometry();
  const sphere = new THREE.SphereGeometry(1, 12, 8);
  const disc = new THREE.CircleGeometry(1, 64);
  const cone = new THREE.ConeGeometry(1, 1, 8);
  const hip = new THREE.CylinderGeometry(0.49, 1, 1, 4).rotateY(Math.PI / 4);
  const ring = new THREE.TorusGeometry(1, 0.064, 8, 48);
  const crown = new THREE.CylinderGeometry(0.22, 1, 1, 6);

  // Deep stone vault, open from the outer quadrangle through to the inner court.
  const arch = new THREE.Shape();
  arch.moveTo(-5.2, 0);
  arch.lineTo(-3, 0);
  arch.lineTo(-3, 4.45);
  arch.absarc(0, 4.45, 3, Math.PI, 0, true);
  arch.lineTo(3, 0);
  arch.lineTo(5.2, 0);
  arch.lineTo(5.2, 8.1);
  arch.lineTo(-5.2, 8.1);
  arch.closePath();
  const vault = new THREE.Mesh(
    new THREE.ExtrudeGeometry(arch, { depth: 6.1, bevelEnabled: false, curveSegments: 32 }),
    ashlar
  );
  vault.position.z = -26.1;
  vault.name = 'holborn-vault';
  group.add(vault);
  for (const z of [-19.85, -22.9, -25.98]) {
    for (let j = 0; j < 29; j++) {
      const a = (Math.PI * (j + 0.5)) / 29;
      const r = z === -19.85 ? 3.26 : 2.98;
      block(
        j === 14 ? brass : trim,
        r * Math.cos(a),
        4.45 + r * Math.sin(a),
        z,
        j === 14 ? 0.97 : 0.61,
        0.34,
        0.41,
        0,
        cube,
        a
      );
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 9; j++) block(trim, side * 3.26, 0.25 + j * 0.49, z, 0.61, 0.465, 0.44);
      block(trim, side * 3.26, 4.44, z, 0.95, 0.21, 0.68);
    }
  }
  // Double iron gates swung back into the passage.
  for (const side of [-1, 1]) {
    const yaw = -side * 1.31;
    for (let i = 0; i < 13; i++) {
      const u = i * 0.215;
      const h = 3.42 + 0.42 * Math.cos(u * 2.24);
      const x = side * (2.93 - u * Math.cos(yaw)),
        z = -20.1 - u * Math.abs(Math.sin(yaw));
      block(iron, x, h * 0.5, z, 0.039, h, 0.039, 0, round);
      block(brass, x, h + 0.13, z, 0.082, 0.31, 0.082, 0, cone);
    }
    for (const y of [0.34, 2.6, 2.99]) block(iron, side * 2.59, y, -21.35, 2.73, 0.12, 0.13, yaw);
    for (let j = 0; j < 10; j++) {
      block(ashlar, side * 4.65, 0.4 + j * 0.81, -19.92, 1.04, 0.78, 0.81);
    }
    for (const y of [0.34, 4.4, 7.76, 8.11]) block(trim, side * 4.65, y, -19.85, 1.32, 0.23, 1.03);
  }
  block(red, 0, 10.9, -23.28, 10.34, 5.68, 6.56);
  block(trim, 0, 8.14, -19.93, 10.9, 0.34, 0.66);
  block(new THREE.MeshBasicMaterial({ map: plate }), 0, 8.67, -19.79, 6.52, 0.68, 1, 0, pane);
  block(trim, 0, 13.36, -23, 10.85, 0.36, 6.64);
  for (let i = -12; i <= 12; i++) {
    block(trim, i * 0.414, 13.03, -19.92, 0.233, 0.33, 0.48);
  }
  for (const y of [8.1, 9.17, 12.71]) {
    block(trim, 0, y, -19.94, 10.46, 0.118, 0.28);
  }
  block(copper, 0, 14.55, -23, 7.81, 2.18, 4.87, 0, hip);
  block(iron, 0, 11.21, -19.88, 2.01, 2.01, 0.18, 0, disc);
  block(brass, 0, 11.21, -19.75, 1.85, 1.85, 1, 0, ring);
  block(
    new THREE.MeshBasicMaterial({ map: face, color: new THREE.Color(1.54, 1.24, 0.85) }),
    0,
    11.21,
    -19.67,
    1.69,
    1.69,
    1,
    0,
    disc
  );
  const secondHand = new THREE.Mesh(new THREE.BoxGeometry(0.037, 1.78, 0.046).translate(0, 0.6, 0), iron);
  secondHand.position.set(0, 11.21, -19.61);
  secondHand.name = 'clock-second-hand';
  group.add(secondHand);

  for (const side of [-1, 1]) {
    const x = side * 4.64;
    block(red, x, 11, -20.36, 0.82, 5.64, 1.16);
    for (const y of [9.14, 12.88, 13.65]) block(trim, x, y, -20.36, 1.1, 0.21, 1.55);
    block(copper, x, 14.96, -20.36, 0.81, 2.62, 0.81, 0, cone);
    block(brass, x, 16.38, -20.36, 0.128, 0.27, 0.128, 0, sphere);
    for (let j = 0; j < 3; j++) {
      block(dark, side * (2.68 + j * 0.42), 11.1, -19.95, 0.26, 2.68, 0.11);
      block(j === 1 ? gold : brass, side * (2.68 + j * 0.42), 11.1, -19.87, 0.097, 2.35, 0.06);
    }
  }

  // Repeated bays face inwards along both sides of the quadrangle.
  function wing(cx: number, cz: number, yaw: number, width: number, bays: number, height: number) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    function part(
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      shape: THREE.BufferGeometry = cube,
      roll = 0
    ) {
      block(mat, cx + x * c + z * s, y, cz - x * s + z * c, w, h, d, yaw, shape, roll);
    }
    part(red, 0, height / 2, -2.28, width, height, 4.56);
    part(slate, 0, height + 0.86, -2.22, width * 0.75, 1.85, 3.68, hip);
    for (const y of [0.48, 4.21, 7.65, height]) {
      part(trim, 0, y, 0.11, width + 0.24, 0.16, 0.48);
      part(ashlar, 0, y - 0.19, 0.04, width + 0.13, 0.18, 0.24);
    }
    for (let i = 0; i < bays; i++) {
      const spacing = width / bays;
      const x = (i - (bays - 1) / 2) * spacing;
      part(ashlar, x - spacing / 2, height / 2, 0.14, 0.29, height, 0.43);
      if (i % 3 === 1) {
        part(red, x, height + 1.23, -1.78, 1.54, 3.94, 0.93);
        part(trim, x, height + 3.12, -1.78, 1.78, 0.19, 1.14);
        for (const k of [-1, 0, 1]) part(oak, x + k * 0.46, height + 3.55, -1.78, 0.172, 0.72, 0.172, round);
      } else {
        part(slate, x, height + 0.74, -0.46, 1.56, 1.61, 1.2);
        part(trim, x, height + 1.57, -0.2, 1.7, 0.13, 1.05);
        part(random() > 0.66 ? amber : dark, x, height + 0.78, 0.16, 1.01, 1.07, 1, pane);
        part(iron, x, height + 0.78, 0.19, 0.079, 1.09, 0.06);
      }
      for (let floor = 0; floor < 3; floor++) {
        const y = [2.27, 5.93, 9.21][floor];
        const h = floor === 0 ? 2.96 : 2.35;
        const w = 1.79;
        part(trim, x, y, 0.13, w + 0.29, h + 0.24, 0.24);
        part(iron, x, y, 0.262, w, h, 0.105);
        const brightness = random();
        part(brightness > 0.67 ? amber : brightness > 0.35 ? shaded : dark, x, y, 0.32, w - 0.14, h - 0.11, 1, pane);
        for (const dx of [-0.42, 0, 0.42]) part(iron, x + dx, y, 0.36, 0.057, h, 0.094);
        for (const dy of [-0.25, 0, 0.25]) part(iron, x, y + dy * h, 0.36, w, 0.073, 0.08);
        part(trim, x, y - h / 2 - 0.1, 0.27, w + 0.52, 0.19, 0.57);
        if (floor === 0) {
          for (let j = -5; j <= 5; j++)
            part(ashlar, x + j * 0.19, y + 1.72 - j * j * 0.006, 0.24, 0.181, 0.314, 0.31, cube, -j * 0.06);
        }
      }
    }
  }
  for (const side of [-1, 1]) {
    wing(10.14 * side, -23.92, 0, 10.1, 3, 11.42);
    wing(14.28 * side, -16, (-side * Math.PI) / 2, 16.3, 5, 11.15);
  }
  wing(0, -43, 0, 29, 9, 12.32);
  for (const side of [-1, 1]) wing(side * 9.8, -34, (-side * Math.PI) / 2, 17.7, 6, 11.1);

  const paving = new THREE.PlaneGeometry(44, 38);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 10, uv.getY(i) * 9);
  const court = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: 0.067, color: 0x586471, roughness: 0.47 })
  );
  court.position.set(0, 0.06, -24.24);
  court.rotation.x = -Math.PI / 2;
  court.receiveShadow = true;
  group.add(court);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 17; j++) {
      block(ashlar, side * 3.29, 0.067, -5.76 - j * 0.855, 0.23, 0.021, 0.823);
    }
    block(slate, side * 3.48, 0.065, -12.63, 0.21, 0.019, 14.67);
    block(ashlar, side * 9.26, 0.18, -15.42, 7.98, 0.36, 13.74);
    for (let j = 0; j <= 27; j++) {
      const x = side * (5.51 + j * 0.283);
      block(iron, x, 0.86, -8.58, 0.034, 1.19, 0.034, 0, round);
      block(brass, x, 1.54, -8.58, 0.063, 0.19, 0.063, 0, cone);
    }
    for (let j = 0; j < 13; j++) block(iron, side * (5.795 + j * 0.566), 1.068, -8.581, 0.249, 0.249, 0.249, 0, ring);
    for (const y of [0.55, 1.32]) block(iron, side * 9.39, y, -8.58, 7.83, 0.079, 0.073);
    // Slatted benches face the walkway.
    for (const depth of [12.1, 17.9]) {
      for (let j = 0; j < 5; j++) {
        block(oak, side * (6.15 + 0.12 * j), 0.88, -depth, 0.105, 0.09, 2.91);
        block(oak, side * 6.71, 1.12 + 0.128 * j, -depth, 0.09, 0.11, 2.91);
      }
      for (const dz of [-1.16, 1.16]) {
        block(iron, side * 6.63, 1.05, -depth + dz, 0.077, 1.45, 0.12);
        block(iron, side * 6.18, 0.62, -depth + dz, 0.09, 0.56, 0.13);
      }
    }
  }

  // Cast iron standards with hexagonal glass lanterns and domed caps.
  const lantern = new THREE.CylinderGeometry(0.316, 0.227, 0.79, 6);
  const lampGlass = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.96, 1.29, 0.32) });
  const shaft = new THREE.LatheGeometry(
    [
      [0.37, 0],
      [0.37, 0.21],
      [0.26, 0.28],
      [0.23, 0.87],
      [0.16, 1.04],
      [0.09, 1.18],
      [0.067, 2.74],
      [0.27, 2.91],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    16
  );
  function gasLamp(x: number, z: number) {
    block(iron, x, 0.06, z, 1, 1, 1, 0, shaft);
    for (const [y, r] of [
      [0.34, 0.29],
      [1.05, 0.19],
      [1.24, 0.135],
      [2.71, 0.126],
      [2.97, 0.274],
      [3.81, 0.358],
    ]) {
      block(brass, x, y, z, r, 0.061, r, 0, round);
    }
    block(lampGlass, x, 3.39, z, 1, 1, 1, 0, lantern);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      block(
        iron,
        x + 0.279 * Math.sin(a),
        3.39,
        z + 0.279 * Math.cos(a),
        0.038,
        0.85,
        0.038,
        a - Math.PI / 2,
        cube,
        -0.112
      );
    }
    block(iron, x, 3.99, z, 0.437, 0.35, 0.437, 0, crown);
    block(brass, x, 4.23, z, 0.103, 0.17, 0.103, 0, sphere);
    block(iron, x, 4.42, z, 0.081, 0.33, 0.081, 0, cone);
    block(glow, x, 3.38, z + 0.34, 3.91, 3.91, 1, 0, pane);
  }
  for (const side of [-1, 1]) {
    for (const lamp of LAMPS) gasLamp(lamp.x * side, -lamp.y);
    gasLamp(2.91 * side, -31.87);
  }
  for (const depth of [21.2, 24.75]) {
    block(iron, 0, 6.53, -depth, 0.032, 1.76, 0.032, 0, round);
    block(iron, 0, 5.69, -depth, 0.42, 0.33, 0.42, 0, crown);
    block(flame, 0, 5.21, -depth, 0.261, 0.66, 0.261, 0, round);
    block(brass, 0, 4.88, -depth, 0.31, 0.08, 0.31, 0, round);
    block(glow, 0, 5.21, -depth + 0.32, 3.4, 3.4, 1, 0, pane);
  }
  // A stone sundial in the second court.
  for (const [y, r, h] of [
    [0.22, 2, 0.43],
    [0.53, 1.55, 0.26],
    [0.91, 0.65, 0.54],
    [1.74, 0.39, 1.32],
    [2.48, 0.76, 0.21],
  ]) {
    block(trim, 0, y, -35.1, r, h, r, 0, round);
  }
  block(brass, 0, 3.38, -35.1, 0.86, 0.86, 0.86, 0, ring);
  block(brass, 0, 3.38, -35.1, 0.86, 0.86, 0.86, 1.36, ring);
  block(brass, 0, 3.38, -35.1, 0.041, 2.44, 0.041, 0, round, -0.65);
  addTo(group);
  const night = holbornNight(group);
  const walker = nightWatchman(group, iron, flame, glow);
  walker(reduced ? 3 : 0);
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      night(t);
      walker(t);
      secondHand.rotation.z = (-Math.floor(t % 60) * Math.PI) / 30;
      lampGlass.color.g = 1.29 + 0.11 * Math.sin(t * 7.2) + 0.065 * Math.sin(t * 17.5);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}

function nightWatchman(group: THREE.Group, coat: THREE.Material, light: THREE.Material, halo: THREE.Material) {
  const man = new THREE.Group();
  man.name = 'night-watchman';
  const { block, round, addTo } = landmarkDetails();
  const cloak = new THREE.CylinderGeometry(0.18, 0.34, 0.98, 12);
  block(coat, 0, 1.04, 0, 1, 1, 1, 0, cloak);
  block(coat, 0.014, 1.65, 0, 0.156, 0.34, 0.16, 0, round);
  block(coat, 0, 1.8, 0, 0.253, 0.057, 0.253, 0, round);
  block(coat, 0, 1.92, 0, 0.156, 0.23, 0.156, 0, round);
  block(coat, 0.24, 1.27, 0.13, 0.079, 0.64, 0.079, 0, round, 0.82);
  block(coat, 0.48, 1.01, 0.13, 0.022, 0.31, 0.022, 0, round);
  block(light, 0.48, 0.82, 0.13, 0.081, 0.21, 0.081, 0, round);
  block(halo, 0.48, 0.82, 0, 1.73, 1.73, 1, 0, new THREE.PlaneGeometry());
  addTo(man);
  const leg = new THREE.CylinderGeometry(0.087, 0.069, 0.84, 8).translate(0, -0.42, 0);
  const legs = [new THREE.Mesh(leg, coat), new THREE.Mesh(leg, coat)];
  man.add(...legs);
  group.add(man);
  // Turn out of sight behind the stone piers.
  function tick(t: number) {
    const phase = (t * Math.PI) / 21 - 0.84;
    const x = 5.28 * Math.sin(phase);
    const stride = Math.sin(4.59 * x);
    man.position.set(x, 0.068 + 0.028 * stride * stride, -27.46);
    man.rotation.y = Math.cos(phase) > 0 ? 0 : Math.PI;
    legs.forEach((foot, i) => {
      const side = i === 0 ? -1 : 1;
      foot.position.set(0, 0.84, side * 0.102);
      foot.rotation.z = side * stride * 0.36;
    });
  }
  return tick;
}

import * as THREE from 'three';
import { bondPavement, fascia, silk } from './bond-art';
import { makePavingTexture, paintTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { landmarkDetails } from './landmark-details';
import { lampHalo } from './station-textures';
import { streetCrowd } from './street-crowd';

export const BOND_YAW = -Math.PI / 4;
const FRONT = 17.65;
const HALF = 5.9;

export function buildBondStreet() {
  const group = new THREE.Group();
  group.name = 'bond-street';
  group.rotation.y = BOND_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { block, round, cube, addTo } = landmarkDetails();
  const plane = new THREE.PlaneGeometry();
  const ball = new THREE.SphereGeometry(1, 12, 8);
  const jewel = new THREE.OctahedronGeometry(1);
  const handle = new THREE.TorusGeometry(0.22, 0.031, 8, 20, Math.PI);
  const skirt = new THREE.LatheGeometry(
    [
      [0.57, 0],
      [0.56, 0.12],
      [0.28, 0.89],
      [0.178, 1.24],
      [0.24, 1.61],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    24
  );
  const textures: THREE.Texture[] = [];
  function art(map: THREE.Texture, brightness = 1) {
    textures.push(map);
    return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(brightness, brightness, brightness) });
  }
  const finish = (color: number, emissive = 0, metalness = 0.08) =>
    new THREE.MeshStandardMaterial({ color, emissive, metalness, roughness: 0.38 });
  const limestone = finish(0xf6dfbc, 0x4e2a19);
  const stone = finish(0xb79780, 0x291927);
  const trim = finish(0xffe9ce, 0x573627);
  const jet = finish(0x151723, 0x09060e);
  const slate = finish(0x202235, 0x0b0717);
  const brass = finish(0xf3ac45, 0x85400d, 0.54);
  const emerald = finish(0x045344, 0x022019);
  const ruby = finish(0xbf1439, 0x5f0414);
  const velvet = finish(0x59122d, 0x200414);
  const pearl = finish(0xffebc3, 0x9b603c);
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.29, 0.36) });
  const flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.25, 2.73, 1.08) });
  const cool = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 2.05, 3.1) });
  const salon = art(silk(false), 1.28);
  const upstairs = art(silk(true), 0.73);
  const halo = art(lampHalo());
  halo.transparent = true;
  halo.blending = THREE.AdditiveBlending;
  halo.depthWrite = false;
  const glass = art(
    paintTexture(256, 256, (ctx) => {
      const pane = ctx.createLinearGradient(0, 0, 243, 126);
      for (const [x, a] of [
        [0, 0.31],
        [0.28, 0.02],
        [0.29, 0.14],
        [0.37, 0.04],
        [0.42, 0.19],
        [0.58, 0],
        [0.85, 0],
        [1, 0.16],
      ])
        pane.addColorStop(x, `rgba(255,241,218,${a})`);
      ctx.fillStyle = pane;
      ctx.fillRect(0, 0, 256, 256);
    })
  );
  glass.transparent = true;
  glass.depthWrite = false;

  const navy = finish(0x153275, 0x071134, 0.32);
  const leafy = finish(0x17332a, 0x06160e);
  const petal = new THREE.IcosahedronGeometry(1);
  const houses = [
    { name: 'MONTROSE', colour: '#101724', panel: jet },
    { name: 'AURELLE', colour: '#07332f', panel: emerald },
    { name: 'VALENNE', colour: '#110f19', panel: jet },
    { name: 'BELMONT', colour: '#470a1c', panel: velvet },
    { name: 'HART & CO', colour: '#101724', panel: jet },
  ];
  // Each shop has local coordinates along its fascia, with positive z pointing
  // out of the window. Batch all five fronts by geometry and finish.
  houses.forEach(({ name, colour, panel }, i) => {
    const index = i - 2;
    const central = index === 0;
    const side = Math.sign(index);
    const yaw = (side * Math.PI) / 4;
    const along = central ? 0 : ((Math.abs(index) * 2 - 1) * HALF) / Math.SQRT2;
    const originX = side * (HALF + along);
    const originZ = -FRONT - along;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    function piece(
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      geo: THREE.BufferGeometry = cube,
      roll = 0
    ) {
      block(mat, originX + x * c + z * s, y, originZ - x * s + z * c, w, h, d, yaw, geo, roll);
    }
    const height = central ? 12.21 : Math.abs(index) === 1 ? 11.53 : 14.92;
    const facade = i % 2 ? stone : limestone;
    piece(facade, 0, height / 2, -4.52, 11.8, height, 7.26);
    piece(panel, 0, 2.49, -0.59, 11.81, 4.98, 0.64);
    piece(panel, 0, 0.23, 0, 11.79, 0.46, 0.62);
    piece(panel, 0, 4.41, -0.12, 11.78, 1.17, 0.92);
    piece(art(fascia(name, colour), 1.9), 0, 4.41, 0.361, 8.06, 0.99, 1, plane);
    for (const y of [0.41, 3.86, 4.94]) piece(brass, 0, y, 0.34, 11.8, 0.061, 0.12);
    for (const x of [-5.55, -1.24, 1.24, 5.55]) {
      piece(panel, x, 2.15, 0.08, 0.51, 3.52, 0.61);
      for (const dx of [-0.18, 0.18]) piece(brass, x + dx, 2.15, 0.395, 0.037, 3.49, 0.046);
      for (const y of [0.55, 3.71]) piece(brass, x, y, 0.14, 0.62, 0.13, 0.62);
    }
    for (const sign of [-1, 1]) {
      const x = 3.4 * sign;
      piece(salon, x, 2.11, -0.244, 3.83, 3.34, 1, plane);
      piece(glass, x, 2.11, 0.334, 3.83, 3.34, 1, plane);
      piece(pearl, x, 0.48, 0.018, 3.81, 0.09, 0.53);
      piece(warm, x, 3.75, 0.29, 3.82, 0.062, 0.07);
      // Display plinths with silk gowns, necklace busts and structured handbags.
      for (const offset of [-0.88, 0.88]) {
        const px = x + offset;
        const raised = offset * sign > 0;
        const base = raised ? 0.97 : 0.69;
        piece(panel, px, (base + 0.5) / 2, 0, 1.31, base - 0.5, 0.59);
        piece(brass, px, base, 0.02, 1.35, 0.066, 0.62);
        piece(flame, px, 3.64, 0.07, 0.136, 0.061, 0.136, round);
        if (central) {
          const fabric = sign === 1 ? (raised ? emerald : velvet) : raised ? navy : ruby;
          piece(brass, px, base + 0.26, 0, 0.038, 0.48, 0.038, round);
          piece(fabric, px, base + 0.24, 0.022, raised ? 0.85 : 1.08, 1, 0.49, skirt);
          piece(fabric, px, base + 1.81, 0.026, 0.33, 0.102, 0.138, ball);
          piece(brass, px, base + 0.29, 0.02, raised ? 0.487 : 0.618, 0.037, 0.283, round);
          for (let j = -3; j <= 3; j++) {
            piece(warm, px + j * 0.046, base + 1.714 + j * j * 0.013, 0.157, 0.017, 0.025, 0.012, jewel);
          }
          piece(brass, px, base + 1.5, 0.022, 0.19, 0.072, 0.11, round);
          piece(jet, px, base + 1.91, 0, 0.112, 0.19, 0.098, round);
          piece(brass, px, base + 2.02, 0, 0.12, 0.06, 0.11, round);
          piece(flame, px, base + 1.74, 0.175, 0.045, 0.083, 0.045, jewel);
        } else if (index < 0) {
          piece(jet, px, base + 0.98, 0.005, 0.547, 0.68, 0.25, ball);
          piece(jet, px, base + 1.54, 0.005, 0.225, 0.49, 0.215, round);
          for (let k = -7; k <= 7; k++) {
            piece(k % 2 ? warm : cool, px + 0.052 * k, base + 0.86 + 0.011 * k * k, 0.261, 0.039, 0.046, 0.032, jewel);
          }
          piece(raised ? emerald : ruby, px, base + 0.68, 0.26, 0.151, 0.226, 0.129, jewel);
        } else {
          const leather = raised ? ruby : jet;
          piece(trim, px, base + 0.26, 0.031, 1.04, 0.5, 0.48);
          piece(leather, px, base + 0.91, 0.04, 1.06, 0.76, 0.41);
          piece(brass, px, base + 0.97, 0.261, 1.04, 0.041, 0.041);
          piece(brass, px, base + 0.97, 0.29, 0.142, 0.15, 0.052);
          piece(leather, px, base + 1.29, 0.04, 1, 1, 1, handle);
        }
      }
      piece(upstairs, sign * 0.514, 1.94, -0.23, 0.99, 3.72, 1, plane);
      for (const dx of [0, 0.98]) piece(brass, sign * (0.04 + dx), 1.96, -0.16, 0.046, 3.77, 0.06);
      piece(brass, sign * 0.19, 1.66, 0.019, 0.044, 1.08, 0.06);
      piece(panel, sign * 0.516, 0.43, -0.16, 0.94, 0.79, 0.084);
    }
    piece(panel, 0, 3.36, 0.66, 2.98, 0.22, 1.71);
    piece(brass, 0, 3.29, 1.53, 3.01, 0.073, 0.073);
    for (let j = -5; j <= 5; j++) piece(warm, j * 0.26, 3.23, 1.43, 0.052, 0.057, 0.052, ball);

    if (Math.abs(index) === 1) {
      const banner = art(
        paintTexture(256, 512, (ctx) => {
          ctx.fillStyle = colour;
          ctx.fillRect(0, 0, 256, 512);
          ctx.strokeStyle = '#e5ac50';
          ctx.lineWidth = 4;
          ctx.strokeRect(10, 10, 236, 492);
          ctx.font = '152px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffdc89';
          ctx.fillText(name[0], 128, 314);
          ctx.translate(128, 258);
          ctx.scale(0.85, 1.49);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-84, -84, 168, 168);
        }),
        1.12
      );
      const x = originX + side * 1.73,
        z = originZ + 1.73;
      block(banner, x, 7.1, z, 1.62, 3.35, 1, 0, plane);
      block(brass, originX + side * 1.18, 8.83, originZ + 1.18, 0.075, 0.075, 3.62, yaw);
      block(brass, x, 8.83, z, 1.86, 0.073, 0.073);
      block(brass, x, 5.43, z, 1.76, 0.07, 0.077);
      for (const dx of [-0.77, 0.77]) block(warm, x + dx, 5.29, z, 0.054, 0.153, 0.054, 0, jewel);
    }
    // Portland stone, lit sash windows, wrought-iron balconies and roof cornices.
    for (const y of [5.14, 8.47, height]) {
      piece(trim, 0, y, -0.37, 11.92, 0.236, 1.44);
      piece(brass, 0, y - 0.155, 0.25, 11.85, 0.054, 0.12);
    }
    const floors = height > 14 ? 3 : 2;
    for (let level = 0; level < floors; level++) {
      const y = 6.79 + level * 3.18;
      for (let bay = -2; bay <= 2; bay++) {
        const x = bay * 2.24;
        piece(trim, x, y, -0.54, 1.72, 2.65, 0.84);
        piece(jet, x, y, -0.077, 1.48, 2.44, 0.18);
        if ((bay + level * 2 + i + 6) % 5 !== 0) piece(upstairs, x, y, 0.018, 1.27, 2.23, 1, plane);
        piece(jet, x, y, 0.054, 0.073, 2.33, 0.092);
        for (const dy of [-0.37, 0.56]) piece(jet, x, y + dy, 0.054, 1.39, 0.071, 0.092);
        piece(trim, x, y + 1.32, -0.1, 1.96, 0.136, 0.62);
        if (level === 0) {
          for (const dy of [-1.16, -0.54]) piece(jet, x, y + dy, 0.54, 2.24, 0.061, 0.082);
          for (let j = -5; j <= 5; j++) piece(jet, x + j * 0.2, y - 0.85, 0.54, 0.04, 0.66, 0.04);
          piece(trim, x, y - 1.24, 0.136, 2.24, 0.16, 1.06);
        }
      }
    }
    if (central) {
      for (const x of [-5.55, -3.36, -1.12, 1.12, 3.36, 5.55]) {
        piece(limestone, x, 8.59, 0.06, 0.351, 6.67, 0.361);
        for (const y of [5.49, 8.45, 11.68]) piece(trim, x, y, 0.06, 0.556, 0.25, 0.51);
      }
      for (const x of [-4.48, -2.24, 2.24, 4.48]) {
        piece(jet, x, 5.79, 0.584, 1.6, 0.28, 0.271);
        for (let j = 0; j < 24; j++) {
          const u = x - 0.71 + j * 0.062;
          const y = 6.01 + 0.074 * Math.sin(j * 4);
          piece(leafy, u, y, 0.597, 0.135, 0.15, 0.166, petal);
          piece(j % 4 ? ruby : pearl, u, y + 0.042 * Math.sin(j), 0.727, 0.068, 0.067, 0.072, petal);
        }
      }
    }
    for (let j = -12; j <= 12; j++) piece(trim, j * 0.465, height - 0.22, 0.028, 0.24, 0.28, 0.49);
    piece(slate, 0, height + 1, -3.31, 11.8, 2.11, 5.44);
    for (let j = -2; j <= 2; j++) {
      piece(jet, j * 2.22, height + 0.89, -0.39, 1.25, 1.64, 0.68);
      piece(upstairs, j * 2.22, height + 0.89, -0.034, 0.9, 1.21, 1, plane);
      piece(trim, j * 2.22, height + 1.71, -0.26, 1.49, 0.147, 0.76);
    }
  });

  const pavement = new THREE.Shape();
  pavement.moveTo(0, 10.61);
  pavement.lineTo(24, 34.61);
  pavement.lineTo(-24, 34.61);
  pavement.closePath();
  const flags = new THREE.ShapeGeometry(pavement);
  const uv = flags.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
  const paving = new THREE.Mesh(flags, new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.43 }));
  paving.rotation.x = -Math.PI / 2;
  paving.position.y = 0.064;
  group.add(paving, bondPavement(FRONT, HALF));

  for (const side of [-1, 1]) {
    const light = new THREE.PointLight(side === 1 ? 0xffac74 : 0xffc16e, 29, 9);
    light.position.set(3.8 * side, 3.2, -15.6);
    group.add(light);
    for (const offset of [0, 9]) {
      const x = (5.61 + offset) * side,
        z = -13.62 - offset;
      block(jet, x, 2.76, z, 0.077, 5.52, 0.077, 0, round);
      block(jet, x, 0.66, z, 0.173, 1.32, 0.173, 0, round);
      for (const y of [1.32, 4.18, 5.39]) block(brass, x, y, z, 0.156, 0.115, 0.156, 0, round);
      block(jet, x, 4.31, z, 0.34, 0.14, 0.34, 0, round);
      block(flame, x, 4.79, z, 0.27, 0.83, 0.27, 0, round);
      for (const dx of [-0.22, 0.22]) block(jet, x + dx, 4.79, z + 0.196, 0.043, 0.84, 0.057);
      block(jet, x, 5.24, z, 0.37, 0.157, 0.37, 0, round);
      block(halo, x, 4.78, z + 0.32, 3.3, 3.3, 1, 0, plane);
      block(jet, x, 0.37, z, 0.91, 0.74, 0.91);
      block(brass, x, 0.69, z, 0.96, 0.084, 0.96);
      block(leafy, x, 0.94, z, 0.54, 0.46, 0.54, 0, ball);
      for (let j = 0; j < 28; j++) {
        const a = j * 2.4;
        const r = 0.54 * Math.sqrt(j / 28);
        block(
          j % 4 ? ruby : pearl,
          x + r * Math.cos(a),
          1.38 - r * r * 1.62,
          z + r * Math.sin(a),
          0.096,
          0.086,
          0.091,
          0,
          petal
        );
      }
    }
  }
  // Suspended crystal pendants, with fine chains of lights draped between them.
  const crystal = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.86, 0.72) });
  const sparkle = art(
    paintTexture(128, 128, (ctx) => {
      ctx.translate(64, 64);
      for (let i = 0; i < 4; i++) {
        const streak = ctx.createLinearGradient(0, 0, 0, 62);
        streak.addColorStop(0, '#fffce9');
        streak.addColorStop(1, 'rgba(255,208,151,0)');
        ctx.fillStyle = streak;
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(0, 62);
        ctx.lineTo(5, 0);
        ctx.fill();
        ctx.rotate(Math.PI / 2);
      }
    })
  );
  sparkle.blending = THREE.AdditiveBlending;
  sparkle.transparent = true;
  sparkle.depthWrite = false;
  const sparks = new THREE.InstancedMesh(plane, sparkle, 13);
  sparks.name = 'crystal-glints';
  sparks.frustumCulled = false;
  group.add(sparks);
  const glints: THREE.Vector3[] = [];
  function wireHeight(x: number) {
    return 8.42 + 1.01 * (1 - Math.cos(x * 0.55)) * 0.5;
  }
  for (let n = -6; n <= 6; n++) {
    const x = n * 1.47;
    const depth = 10.42 + Math.abs(x) * 0.33;
    const size = n === 0 ? 1.46 : n % 2 === 0 ? 0.86 : 0.54;
    const y = 6.9 + Math.abs(n) * 0.145 + (n % 2 === 0 ? 0 : 0.32);
    glints.push(new THREE.Vector3(x, y - 0.72 * size, -depth + 0.07));
    const top = y + size * 0.68;
    const wire = wireHeight(x);
    block(brass, x, (wire + top) / 2, -depth, 0.019, wire - top, 0.019);
    for (const side of [-1, 1]) {
      for (const up of [-1, 1]) {
        block(
          crystal,
          x + side * 0.23 * size,
          y + up * 0.343 * size,
          -depth,
          0.033,
          0.837 * size,
          0.033,
          0,
          cube,
          side * up * 0.59
        );
      }
    }
    block(cool, x, y, -depth, 0.164 * size, 0.346 * size, 0.18 * size, 0, jewel);
    block(halo, x, y, -depth + 0.15, size * 1.39, size * 1.39, 1, 0, plane);
    for (let k = -3; k <= 3; k++) {
      const drop = 0.89 - Math.abs(k) * 0.168;
      block(warm, x + k * 0.097 * size, y - drop * 0.5 * size, -depth, 0.013, drop * size, 0.015);
      block(flame, x + k * 0.097 * size, y - drop * size, -depth, 0.034, 0.091, 0.034, 0, jewel);
    }
  }
  for (let row = 0; row < 3; row++) {
    for (let i = -191; i <= 191; i++) {
      const x = i * 0.121;
      const y = wireHeight(x) + row * 0.48;
      const z = -10.42 - Math.min(Math.abs(x), 9) * 0.33 - row * 0.28;
      block(i % 5 === 0 ? flame : warm, x, y, z, 0.034, 0.039, 0.034, 0, jewel);
      if (i % 6 === 0) block(halo, x, y, z + 0.09, 0.36, 0.36, 1, 0, plane);
    }
  }
  addTo(group);
  const shoppers = streetCrowd(group, {
    seed: 185,
    count: 26,
    shopping: true,
    path(x, lane) {
      // Follow the kerb beyond the rounded corner, leaving the lamp planters clear.
      const span = 3.9;
      const bend = Math.abs(x) > span ? Math.abs(x) : ((x * x) / span + span) / 2;
      return { depth: 9.17 + lane * 0.825 + bend, slope: THREE.MathUtils.clamp(x / span, -1, 1) };
    },
  });
  const flash = new THREE.Matrix4();
  function glimmer(t: number) {
    glints.forEach((p, i) => {
      const size = 0.24 + 1.02 * Math.max(0, Math.cos(t * 1.45 + i * 2.4)) ** 12;
      sparks.setMatrixAt(i, flash.makeScale(size, size, 1).setPosition(p));
    });
    sparks.instanceMatrix.needsUpdate = true;
  }
  glimmer(0);
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      shoppers(t);
      glimmer(t);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}

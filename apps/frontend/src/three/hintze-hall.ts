import * as THREE from 'three';
import { brickwork } from './baker-textures';
import { paintTexture } from './canvas-textures';
import { markLamp } from './lamp-light';
import { landmarkDetails } from './landmark-details';

export function galleryBanner() {
  return paintTexture(512, 1152, (ctx) => {
    const bg = ctx.createLinearGradient(0, 0, 0, 1152);
    bg.addColorStop(0, '#021931');
    bg.addColorStop(1, '#086375');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 1152);
    ctx.strokeStyle = '#ffce81';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 14, 480, 1124);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffefbd';
    ctx.font = 'bold 84px Georgia,serif';
    for (const [i, line] of ['Natural', 'History', 'Museum'].entries()) ctx.fillText(line, 256, 159 + 95 * i, 445);
    // Engraved ammonite with a spiral of chamber walls.
    ctx.translate(248, 702);
    for (let i = 0; i < 63; i++) {
      const a = i * 0.287;
      const r = 11 * Math.exp(a * 0.165);
      const inner = 11 * Math.exp((a - 2 * Math.PI) * 0.165);
      ctx.beginPath();
      ctx.arc(0, 0, r, a, a + 0.296);
      ctx.lineTo(inner * Math.cos(a + 0.296), inner * Math.sin(a + 0.296));
      ctx.quadraticCurveTo(
        0.63 * r * Math.cos(a + 0.07),
        0.63 * r * Math.sin(a + 0.07),
        r * Math.cos(a),
        r * Math.sin(a)
      );
      ctx.fillStyle = i % 2 ? '#e5ae63' : '#fff1bb';
      ctx.fill();
    }
    ctx.font = '36px Georgia,serif';
    ctx.fillText('L O N D O N', 8, 350);
  });
}

export function roseWindow() {
  return paintTexture(768, 768, (ctx) => {
    ctx.translate(384, 384);
    ctx.fillStyle = '#172842';
    ctx.fillRect(-384, -384, 768, 768);
    for (let i = 0; i < 16; i++) {
      ctx.rotate(Math.PI / 8);
      for (const [j, color] of ['#ffc55f', '#62b4ca', '#f49840', '#ffe9b2'].entries()) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(0, 113 + 65 * j, 16 + 6 * j, 48 - j * 3, 0, 0, 2 * Math.PI);
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#412d35';
        ctx.stroke();
      }
    }
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fillStyle = '#fff1bd';
    ctx.fill();
  });
}

export function hintzeHall(group: THREE.Group, textures: THREE.Texture[]) {
  const { block, round, addTo, cube } = landmarkDetails();
  const stone = (color: number, emissive: number) =>
    new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.634 });
  const umber = stone(0x814022, 0x331820);
  const clay = stone(0xd19261, 0x532820);
  const sand = stone(0xefcc91, 0x64422a);
  const slate = stone(0x243546, 0x0b1729);
  const brass = stone(0xe8a548, 0x863906);
  const iron = stone(0x213b47, 0x0b1222);
  const brick = brickwork();
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
  brick.repeat.set(2, 3);
  const stonework = new THREE.MeshStandardMaterial({
    map: brick,
    emissiveMap: brick,
    emissive: 0x914239,
    color: 0xffc891,
  });
  const banner = galleryBanner();
  const rose = roseWindow();
  textures.push(brick, banner, rose);
  const silk = new THREE.MeshBasicMaterial({ map: banner, color: new THREE.Color(1.41, 1.25, 1.04) });
  const pane = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.57, 0.518, 0.118) });
  const glass = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.052, 0.212, 0.511) });
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.42, 1.63, 0.502) });
  const globe = new THREE.SphereGeometry(1, 12, 8);
  const rosette = new THREE.CircleGeometry(1, 48);
  const moulding = new THREE.TorusGeometry(1, 0.053, 7, 48);
  const arch = new THREE.TorusGeometry(1, 0.059, 6, 32, Math.PI);
  const half = new THREE.CircleGeometry(1, 32, 0, Math.PI);

  // Warm terracotta arcades, with alternating dark and pale voussoirs.
  function arcade(s: number, z: number, y: number, r: number) {
    const yaw = (-s * Math.PI) / 2;
    const x = s * 11.81;
    block(clay, x, y, z, r, r, r, yaw, arch);
    block(umber, x - s * 0.08, y, z, r * 0.902, r * 0.902, r * 0.79, yaw, arch);
    for (let i = 0; i < 23; i++) {
      const a = ((i + 0.5) * Math.PI) / 23;
      block(
        i % 2 === 0 ? sand : slate,
        x,
        y + Math.sin(a) * r * 1.071,
        z + s * Math.cos(a) * r * 1.071,
        r * 0.145,
        r * 0.114,
        0.416,
        yaw,
        cube,
        a - Math.PI / 2
      );
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 6; i++) {
      const z = -6.42 - i * 6.28;
      const x = 12 * s;
      block(umber, x, 6.58, z, 1.433, 13.16, 1.411);
      for (const offset of [-0.416, 0.416]) {
        block(clay, x - s * 0.691, 2.691, z + offset, 0.266, 5.295, 0.266, 0, round);
        block(sand, x - s * 0.701, 10.23, z + offset, 0.208, 5.64, 0.208, 0, round);
      }
      for (const y of [0.39, 0.89, 4.13, 4.43, 7.42, 8.19, 10.62, 12.92]) {
        block(y === 0.39 || y === 7.42 ? slate : sand, x, y, z, 2.147, y === 0.39 ? 0.681 : 0.251, 1.988);
        block(clay, x, y + 0.179, z, 1.94, 0.117, 1.85);
      }
      block(iron, x - s * 1.06, 3.223, z, 1.36, 0.079, 0.113);
      block(brass, x - s * 1.68, 3.301, z, 0.194, 0.211, 0.194, 0, round);
      block(lamp, x - s * 1.68, 3.643, z, 0.251, 0.371, 0.251, 0, globe);
      markLamp(group, { colour: 0xffb866, intensity: 0.2, reach: 7 }, { x: x - s * 1.68, y: 3.643, z });
      if (i === 6) continue;
      const bay = z - 3.14;
      block(stonework, s * 15.47, 6.58, bay, 1.18, 13.2, 6.32);
      block(stonework, s * 12.38, 7.16, bay, 0.79, 1.64, 6.28);
      block(umber, s * 12.38, 12.68, bay, 0.79, 1.124, 6.28);
      for (const y of [7.17, 7.398, 8.16, 13.157])
        block(y === 7.398 ? slate : sand, s * 11.8, y, bay, 0.51, 0.137, 6.34);
      arcade(s, bay, 4.223, 2.457);
      arcade(s, bay, 10.256, 2.442);
      for (const level of [0, 1]) {
        const base = level * 7.3;
        const yaw = (-s * Math.PI) / 2;
        const top = base + (level ? 2.98 : 4.13);
        block(level ? glass : pane, s * 14.799, (base + top) / 2, bay, 0.15, top - base, 4.98);
        block(level ? glass : pane, s * 14.709, top, bay, 2.49, 2.49, 1, yaw, half);
        for (let j = -2; j <= 2; j++) {
          block(iron, s * 14.626, (base + top) / 2 + 0.396, bay + j * 0.876, 0.127, top - base + 0.812, 0.131);
        }
        for (const y of [base + 1.62, top]) block(iron, s * 14.604, y, bay, 0.138, 0.104, 5.02);
        for (let i = 0; i < 9; i++) {
          const angle = (i * Math.PI) / 8;
          block(
            iron,
            s * 14.622,
            top + 1.226 * Math.sin(angle),
            bay + s * 1.226 * Math.cos(angle),
            2.544,
            0.087,
            0.116,
            yaw,
            cube,
            angle
          );
        }
      }
      for (let j = -6; j <= 6; j++) block(clay, s * 11.689, 7.801, bay + j * 0.41, 0.108, 0.879, 0.108, 0, round);
    }
    for (const depth of [10, 25.73]) {
      block(brass, s * 10.314, 8.176, -depth, 3.152, 0.114, 0.143);
      block(silk, s * 10.314, 5.224, -depth, 2.523, 5.784, 0.069);
      block(brass, s * 10.314, 2.321, -depth, 2.63, 0.096, 0.127);
    }
  }

  // Ribbed iron and glass roof. The transverse arches span the entire nave.
  const roofArch = new THREE.TorusGeometry(1, 0.019, 7, 48, Math.PI);
  for (let i = 0; i <= 6; i++) {
    const z = -6.42 - i * 6.28;
    block(iron, 0, 11.907, z, 11.93, 8.472, 12, 0, roofArch);
    block(brass, 0, 11.907, z + 0.061, 11.575, 8.208, 4, 0, roofArch);
    for (const s of [-1, 1]) {
      const angle = s * Math.atan2(7.33, 12.33);
      block(slate, s * 6.165, 16.986, z, 14.38, 0.313, 0.356, 0, cube, -angle);
      if (i !== 6) {
        block(glass, s * 6.165, 17.136, z - 3.14, 14.38, 0.113, 6.32, 0, cube, -angle);
        for (let j = 1; j <= 3; j++) block(iron, s * 6.165, 17.012, z - j * 1.57, 14.38, 0.111, 0.101, 0, cube, -angle);
      }
    }
  }
  for (let i = -9; i <= 9; i++) block(iron, i * 1.35, 20.61 - Math.abs(i) * 0.803, -25.26, 0.12, 0.188, 37.68);

  // Rear staircase and the circular stained glass above the landing.
  block(stonework, 0, 10, -44.752, 31, 20, 1.23);
  block(
    new THREE.MeshBasicMaterial({ map: rose, color: new THREE.Color(2.19, 1.7, 1.41) }),
    0,
    13.61,
    -43.782,
    4.846,
    4.846,
    1,
    0,
    rosette
  );
  block(sand, 0, 13.61, -43.811, 4.976, 4.976, 4.976, 0, moulding);
  for (let i = -4; i <= 4; i++) {
    const x = i * 2.836;
    block(slate, x, 5.64, -43.51, 2.72, 4.82, 0.268);
    block(pane, x, 5.613, -43.34, 2.279, 4.66, 0.087);
    block(clay, x, 7.894, -43.092, 1.287, 1.287, 1.57, 0, arch);
    block(iron, x, 5.62, -43.168, 0.139, 4.71, 0.197);
    block(sand, x, 7.121, -43.137, 2.577, 0.136, 0.119);
  }
  for (let i = 0; i < 20; i++) {
    const z = -31.91 - i * 0.489;
    const y = 0.163 + i * 0.196;
    block(clay, 0, y * 0.5, z, 9.16, y, 0.518);
    block(sand, 0, y, z + 0.043, 9.21, 0.062, 0.527);
    for (const s of [-1, 1]) {
      block(slate, s * 4.492, y + 0.521, z, 0.132, 1.16, 0.132, 0, round);
      block(brass, s * 4.492, y + 1.102, z, 0.269, 0.193, 0.582);
    }
  }
  block(umber, 0, 1.937, -42.687, 25, 3.874, 2.67);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = side * (5.929 + i * 2.76);
      block(slate, x, 1.187, -41.304, 2.103, 2.35, 0.14);
      block(slate, x, 2.344, -41.227, 1.034, 1.034, 1, 0, half);
      block(sand, x, 2.344, -41.151, 1.127, 1.127, 1.176, 0, arch);
      block(lamp, x, 2.56, -41.133, 0.149, 0.199, 0.148, 0, globe);
      for (const s of [-1, 1]) block(clay, x + 1.109 * s, 1.17, -41.164, 0.103, 2.33, 0.114, 0, round);
    }
    for (let i = 0; i < 4; i++) {
      const x = (5.824 + i * 1.765) * side;
      block(slate, x, 11.408, -43.422, 1.412, 4.84, 0.213);
      block(glass, x, 11.336, -43.266, 1.149, 4.223, 0.138);
      block(iron, x, 11.336, -43.137, 0.093, 4.223, 0.078);
    }
    block(sand, side * 8.545, 3.927, -41.251, 8.366, 0.221, 0.571);
  }
  addTo(group);
  for (const part of group.children) {
    if (part instanceof THREE.Mesh && part.material === silk) part.name = 'gallery-banner';
    if (part instanceof THREE.Mesh && part.material === stonework) part.name = 'gallery-brick';
  }
}

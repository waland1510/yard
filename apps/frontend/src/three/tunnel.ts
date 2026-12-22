import * as THREE from 'three';
import { DOORS_SHUT } from '../core/journey-timing';
import { paintTexture } from './canvas-textures';
import { makeRng, pickFloat } from './rng';

export interface TunnelRig {
  group: THREE.Group;
  /** Puts the camera where it should be at `t`, from 0 at street level to 1 at the far end. */
  travel: (camera: THREE.PerspectiveCamera, t: number) => void;
  dispose: () => void;
}

export interface TunnelStyle {
  wall: number;
  floor: number;
  stripe: number;
  light: number;
  train: boolean;
}

export interface TunnelTrip {
  /** Top of the stairs, at eye height. */
  start: THREE.Vector3;
  forward: THREE.Vector3;
  destination: string;
  steady: boolean;
}

export const TUBE_TUNNEL: TunnelStyle = {
  wall: 0x1d1d20,
  floor: 0x2c2620,
  stripe: 0xaa6a1a,
  light: 0xfff5c8,
  train: true,
};

const ROUNDEL_RED = '#dc241f';
const ROUNDEL_BLUE = '#12239e';
const LETTERING = '"Gill Sans", "Gill Sans MT", "Johnston", "Helvetica Neue", Arial, sans-serif';

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

/**
 * Everything down here is unlit. A lamp would change how many lights the scene has, and every
 * material in the street above would stall the first frames of the ride to recompile.
 */
function unlit(options: THREE.MeshBasicMaterialParameters, brightness = 1) {
  const material = new THREE.MeshBasicMaterial(options);
  material.color.multiplyScalar(brightness);
  return material;
}

export function createTunnelRig(style: TunnelStyle, trip: TunnelTrip): TunnelRig {
  const group = new THREE.Group();
  group.name = 'tunnel-rig';
  group.position.copy(trip.start);
  // Deep enough that no cellar, pavement or river bed cuts through it.
  group.position.y -= DEPTH;
  group.rotation.y = Math.atan2(trip.forward.x, trip.forward.z);
  const place = style.train ? buildTubeLine(group, trip) : buildChute(group, style, trip.steady);
  group.updateMatrixWorld(true);

  const eye = new THREE.Vector3();
  const target = new THREE.Vector3();
  return {
    group,
    travel: (camera, t) => {
      const roll = place(t, eye, target, camera);
      group.localToWorld(eye);
      group.localToWorld(target);
      camera.position.copy(eye);
      camera.lookAt(target);
      camera.rotateZ(roll);
    },
    dispose: () => {
      group.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        object.material.map?.dispose();
        object.material.dispose();
        if (object instanceof THREE.InstancedMesh) object.dispose();
      });
    },
  };
}

/** Sets the eye and what it looks at, and returns how far to tip the head. */
type Place = (t: number, eye: THREE.Vector3, target: THREE.Vector3, camera: THREE.PerspectiveCamera) => number;

const DEPTH = 60;
const SLOPE = Math.PI / 6;
const SHAFT_LENGTH = 17;
const SHAFT_RUN = 9.5;
const LINE_DEPTH = -30;
const LINE_RUN = 32;
const PLATFORM_START = 15;
const SIGN_SPACING = 4.8;
const SIGN_X = 3.56;
/** The big pane sits right of the middle, so the train stops a little short of the sign. */
const WINDOW_CENTRE = 0.27;

function buildTubeLine(group: THREE.Group, { destination }: TunnelTrip): Place {
  const shaft = buildEscalator();
  shaft.rotation.x = SLOPE;
  const line = buildStation(destination);
  line.position.y = LINE_DEPTH;
  group.add(shaft, line);

  return (t, eye, target, camera) => {
    const riding = t >= DOORS_SHUT;
    shaft.visible = !riding;
    line.visible = riding;
    if (!riding) {
      const u = t / DOORS_SHUT;
      const down = SHAFT_RUN * (u * u * (3 - 2 * u) * 0.75 + u * 0.25);
      eye.set(0, -Math.sin(SLOPE) * down, Math.cos(SLOPE) * down);
      target.set(0, eye.y - Math.sin(SLOPE * 0.86) * 10, eye.z + Math.cos(SLOPE * 0.86) * 10);
      return 0;
    }
    const u = (t - DOORS_SHUT) / (1 - DOORS_SHUT);
    const across = SIGN_X * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const stop = LINE_RUN - across * WINDOW_CENTRE;
    const along = stop * (1 - (1 - u) ** 2.1) * Math.min(1, 0.35 + u * 1.4);
    const rattle = Math.sin(along * 2.6) * 0.012 * (1 - u);
    eye.set(0, LINE_DEPTH + rattle, along);
    target.set(4, LINE_DEPTH + rattle, along);
    return Math.sin(along * 0.9) * 0.008 * (1 - u);
  };
}

function buildEscalator(): THREE.Group {
  const shaft = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    shaft.add(mesh);
    return mesh;
  };

  const vault = paintTexture(1024, 512, (ctx) => {
    ctx.fillStyle = '#d8cfb4';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.strokeStyle = 'rgba(70, 60, 40, 0.28)';
    ctx.lineWidth = 2;
    for (let y = 0; y <= 512; y += 32) ctx.strokeRect(-4, y, 1032, 32);
    for (let x = 0; x <= 1024; x += 64) ctx.strokeRect(x, -4, 64, 520);
    ctx.fillStyle = '#1f5a44';
    ctx.fillRect(0, 0, 1024, 40);
    ctx.fillRect(0, 472, 1024, 40);
    const posters = ['#b5322a', '#1d5c86', '#d79b2c', '#5d3a78', '#24705a'];
    for (const y of [62, 366]) {
      posters.forEach((color, i) => {
        const x = 24 + i * 204;
        ctx.fillStyle = '#17130f';
        ctx.fillRect(x - 5, y - 5, 86, 94);
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 76, 84);
        ctx.fillStyle = '#f4ead0';
        ctx.beginPath();
        ctx.arc(x + 38, y + 36, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x + 12, y + 64, 52, 7);
      });
    }
  });
  vault.wrapT = THREE.RepeatWrapping;
  vault.wrapS = THREE.RepeatWrapping;
  // The cylinder's own seams run round it, so its picture is turned to follow the slope.
  vault.center.set(0.5, 0.5);
  vault.rotation = Math.PI / 2;
  vault.repeat.set(1, 2);
  const arch = new THREE.CylinderGeometry(2.3, 2.3, SHAFT_LENGTH, 32, 1, true, Math.PI / 2, Math.PI);
  arch.rotateX(Math.PI / 2);
  add(arch, unlit({ map: vault, side: THREE.BackSide }, 0.8), 0, -0.55, SHAFT_LENGTH / 2 - 1);

  const treads = paintTexture(128, 128, (ctx) => {
    ctx.fillStyle = '#3b3d42';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#17181b';
    for (let x = 0; x < 128; x += 8) ctx.fillRect(x, 0, 3, 128);
    ctx.fillRect(0, 0, 128, 34);
    ctx.fillStyle = '#e4b52b';
    ctx.fillRect(0, 34, 128, 9);
  });
  treads.wrapT = THREE.RepeatWrapping;
  treads.repeat.set(1, SHAFT_LENGTH / 0.42);
  const steps = new THREE.PlaneGeometry(1.15, SHAFT_LENGTH);
  steps.rotateX(-Math.PI / 2);
  add(steps, unlit({ map: treads }), 0, -1.5, SHAFT_LENGTH / 2 - 1);

  const panel = unlit({ color: 0x6b4a2c });
  const rubber = unlit({ color: 0x101012 });
  const lamp = unlit({ color: 0xffdf9e }, 2.4);
  for (const side of [-1, 1]) {
    add(new THREE.BoxGeometry(1.05, 0.7, SHAFT_LENGTH), panel, side * 1.12, -1.22, SHAFT_LENGTH / 2 - 1);
    add(new THREE.BoxGeometry(0.12, 0.09, SHAFT_LENGTH), rubber, side * 0.64, -0.8, SHAFT_LENGTH / 2 - 1);
  }
  const globes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 12, 8), lamp, 18);
  const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.035, 0.5, 8), rubber.clone(), 18);
  const at = new THREE.Matrix4();
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1;
    const z = 0.8 + Math.floor(i / 2) * 1.75;
    globes.setMatrixAt(i, at.makeTranslation(side * 1.2, -0.32, z));
    stems.setMatrixAt(i, at.makeTranslation(side * 1.2, -0.62, z));
  }
  shaft.add(globes, stems);

  const end = new THREE.PlaneGeometry(4.8, 4.8);
  end.rotateY(Math.PI);
  add(end, unlit({ color: 0xb9b096 }, 0.75), 0, -0.4, SHAFT_LENGTH - 1.5);
  const sign = new THREE.PlaneGeometry(1.9, 1.52);
  sign.rotateY(Math.PI);
  add(sign, unlit({ map: roundel('UNDERGROUND'), transparent: true }, 1.05), 0, 0.1, SHAFT_LENGTH - 1.6);
  return shaft;
}

function roundel(name: string) {
  return paintTexture(1024, 820, (ctx) => {
    ctx.fillStyle = '#fbfaf5';
    ctx.beginPath();
    ctx.arc(512, 410, 372, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ROUNDEL_RED;
    ctx.lineWidth = 118;
    ctx.beginPath();
    ctx.arc(512, 410, 318, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = ROUNDEL_BLUE;
    ctx.fillRect(16, 324, 992, 172);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lettering = (px: number) => `600 ${px}px ${LETTERING}`;
    ctx.font = lettering(104);
    ctx.font = lettering(Math.min(104, (104 * 940) / ctx.measureText(name.toUpperCase()).width));
    ctx.fillText(name.toUpperCase(), 512, 414);
  });
}

function poster(paint: (ctx: CanvasRenderingContext2D) => void) {
  return paintTexture(384, 560, (ctx) => {
    ctx.fillStyle = '#20180f';
    ctx.fillRect(0, 0, 384, 560);
    ctx.save();
    ctx.translate(14, 14);
    paint(ctx);
    ctx.restore();
  });
}

const POSTERS = [
  () =>
    poster((ctx) => {
      ctx.fillStyle = '#ead9b0';
      ctx.fillRect(0, 0, 356, 532);
      ctx.fillStyle = '#2a1c12';
      ctx.textAlign = 'center';
      ctx.font = '700 74px Georgia, serif';
      ctx.fillText('WANTED', 178, 88);
      ctx.fillRect(40, 116, 276, 292);
      ctx.fillStyle = '#c9ab6d';
      ctx.beginPath();
      ctx.ellipse(178, 280, 70, 84, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#120c08';
      ctx.fillRect(70, 210, 216, 22);
      ctx.fillRect(106, 142, 144, 74);
      ctx.fillRect(98, 256, 160, 30);
      ctx.beginPath();
      ctx.moveTo(56, 408);
      ctx.lineTo(120, 330);
      ctx.lineTo(178, 372);
      ctx.lineTo(236, 330);
      ctx.lineTo(300, 408);
      ctx.fill();
      ctx.fillStyle = '#8e1f17';
      ctx.font = '700 62px Georgia, serif';
      ctx.fillText('MR. X', 178, 490);
    }),
  () =>
    poster((ctx) => {
      ctx.fillStyle = '#1e5f7a';
      ctx.fillRect(0, 0, 356, 532);
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.arc(178, 196, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#123c4e';
      for (let i = 0; i < 6; i++) ctx.fillRect(20 + i * 54, 300 - (i % 3) * 46, 48, 240);
      ctx.fillStyle = '#fdf3da';
      ctx.textAlign = 'center';
      ctx.font = `700 46px ${LETTERING}`;
      ctx.fillText('SEE LONDON', 178, 452);
      ctx.font = `500 32px ${LETTERING}`;
      ctx.fillText('before it sees you', 178, 498);
    }),
  () =>
    poster((ctx) => {
      ctx.fillStyle = '#a8352c';
      ctx.fillRect(0, 0, 356, 532);
      ctx.fillStyle = '#fdf3da';
      ctx.beginPath();
      ctx.ellipse(168, 292, 96, 78, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillRect(72, 214, 192, 82);
      ctx.lineWidth = 20;
      ctx.strokeStyle = '#fdf3da';
      ctx.beginPath();
      ctx.arc(276, 272, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 9;
      for (const x of [124, 168, 212]) {
        ctx.beginPath();
        ctx.moveTo(x, 190);
        ctx.bezierCurveTo(x - 26, 160, x + 26, 140, x, 108);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.font = `700 52px ${LETTERING}`;
      ctx.fillText('TEA FIRST', 178, 446);
      ctx.font = `500 32px ${LETTERING}`;
      ctx.fillText('then the chase', 178, 494);
    }),
];

function buildStation(destination: string): THREE.Group {
  const line = new THREE.Group();
  // The passenger looks out sideways, so every wall faces back across the track.
  const wall = (width: number, height: number, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.rotation.y = -Math.PI / 2;
    mesh.position.set(x, y, z);
    line.add(mesh);
    return mesh;
  };

  const random = makeRng(163);
  const soot = paintTexture(1024, 512, (ctx) => {
    ctx.fillStyle = '#16171b';
    ctx.fillRect(0, 0, 1024, 512);
    for (let x = 0; x < 1024; x += 128) {
      ctx.fillStyle = '#26282e';
      ctx.fillRect(x, 0, 14, 512);
      ctx.fillStyle = '#0b0c0e';
      ctx.fillRect(x + 14, 0, 6, 512);
      ctx.fillStyle = '#3a3c42';
      for (let y = 24; y < 512; y += 58) ctx.fillRect(x + 3, y, 7, 7);
    }
    for (const [y, color, thickness] of [
      [118, '#6a5a4a', 9],
      [146, '#8e4a30', 7],
      [170, '#565b66', 11],
      [330, '#41735a', 8],
      [356, '#5e5a52', 12],
    ] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = thickness;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x < 1024; x += 256) ctx.quadraticCurveTo(x + 128, y + 16, x + 256, y);
      ctx.stroke();
    }
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = `rgba(190, 180, 160, ${pickFloat(random, 0.02, 0.07)})`;
      ctx.fillRect(random() * 1024, random() * 512, pickFloat(random, 20, 140), 2);
    }
  });
  soot.wrapS = THREE.RepeatWrapping;
  soot.repeat.x = 4;
  const tunnelLength = PLATFORM_START + 8;
  wall(tunnelLength, 4.6, unlit({ map: soot }, 2.4), 2.1, 0, PLATFORM_START - tunnelLength / 2);
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.07, 0.8), unlit({ color: 0xffd48a }, 3), 6);
  const at = new THREE.Matrix4();
  for (let i = 0; i < lamps.count; i++) lamps.setMatrixAt(i, at.makeTranslation(2.05, 0.7, i * 2.6));
  line.add(lamps);

  const platformLength = LINE_RUN + 12 - PLATFORM_START;
  const middle = PLATFORM_START + platformLength / 2;
  const tiles = paintTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#efe6cd';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) {
      for (let x = 0; x < 512; x += 64) {
        ctx.fillStyle = `rgba(120, 100, 60, ${pickFloat(random, 0.02, 0.13)})`;
        ctx.fillRect(x + ((y / 32) % 2) * 32 + 1, y + 1, 62, 30);
      }
    }
    ctx.fillStyle = '#7d1f1b';
    ctx.fillRect(0, 332, 512, 30);
    ctx.fillStyle = '#1f5a44';
    ctx.fillRect(0, 366, 512, 12);
  });
  tiles.wrapS = THREE.RepeatWrapping;
  tiles.repeat.x = platformLength / 3.2;
  wall(platformLength, 3.2, unlit({ map: tiles }, 0.92), 3.6, 0.2, middle);
  wall(0.4, 4.6, unlit({ color: 0x0c0c0e }), 2.1, 0, PLATFORM_START + 0.1);

  const flat = (width: number, color: number, brightness: number, x: number, y: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, platformLength), unlit({ color, side: 2 }, brightness));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, middle);
    line.add(mesh);
  };
  flat(2, 0x6d675c, 1, 2.6, -1.35);
  flat(0.12, 0xf0c02e, 1, 1.86, -1.34);
  flat(2.6, 0x8a8472, 1, 2.6, 1.78);
  flat(0.3, 0xfff3d0, 2.2, 2.7, 1.77);

  const sign = unlit({ map: roundel(destination), transparent: true });
  const signs = Math.floor((LINE_RUN - PLATFORM_START) / SIGN_SPACING);
  for (let i = -2; i <= signs; i++) {
    const z = LINE_RUN - i * SIGN_SPACING;
    wall(1.3, 1.04, sign, SIGN_X, 0.12, z);
    const picture = POSTERS[(i + 2) % POSTERS.length];
    if (i < signs) wall(0.95, 1.38, unlit({ map: picture() }, 0.95), SIGN_X, 0.12, z - SIGN_SPACING / 2);
  }
  return line;
}

const CHUTE_LENGTH = 110;
const CHUTE_RUN = 78;
const CHUTE_SLOPE = 0.24;

function buildChute(group: THREE.Group, style: TunnelStyle, steady: boolean): Place {
  const random = makeRng(style.stripe);
  const swirl = paintTexture(512, 512, (ctx) => {
    ctx.fillStyle = css(style.wall);
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = css(style.stripe);
    ctx.lineWidth = 44;
    for (const [offset, alpha] of [
      [0, 0.85],
      [256, 0.4],
    ]) {
      ctx.globalAlpha = alpha;
      for (const wrap of [-512, 0, 512]) {
        ctx.beginPath();
        ctx.moveTo(offset + wrap - 100, -100);
        ctx.lineTo(offset + wrap + 612, 612);
        ctx.stroke();
      }
    }
    ctx.fillStyle = css(style.light);
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = pickFloat(random, 0.25, 0.95);
      ctx.beginPath();
      ctx.ellipse(
        random() * 512,
        random() * 512,
        pickFloat(random, 1, 3.4),
        pickFloat(random, 3, 15),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  });
  swirl.wrapS = THREE.RepeatWrapping;
  swirl.wrapT = THREE.RepeatWrapping;
  swirl.repeat.set(2, 11);
  const tube = new THREE.CylinderGeometry(2.1, 2.1, CHUTE_LENGTH, 40, 1, true);
  tube.rotateX(Math.PI / 2);
  const chute = new THREE.Mesh(tube, unlit({ map: swirl, side: THREE.BackSide }, 1.25));
  chute.position.z = CHUTE_LENGTH / 2 - 2;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(2.1, 40), unlit({ color: style.light, fog: false }, 1.6));
  glow.rotation.y = Math.PI;
  glow.position.z = CHUTE_LENGTH - 3;
  const slope = new THREE.Group();
  slope.rotation.x = CHUTE_SLOPE;
  slope.add(chute, glow);
  group.add(slope);

  return (t, eye, target) => {
    const along = CHUTE_RUN * t * t * (2.2 - 1.2 * t);
    eye.set(Math.sin(t * 9) * 0.3, Math.cos(t * 7) * 0.2, along).applyAxisAngle(ACROSS, CHUTE_SLOPE);
    target.set(0, 0, along + 9).applyAxisAngle(ACROSS, CHUTE_SLOPE);
    return steady ? 0 : Math.sin(t * Math.PI) * 0.9;
  };
}

const ACROSS = new THREE.Vector3(1, 0, 0);

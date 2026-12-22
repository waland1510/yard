import * as THREE from 'three';
import { getNode, LANDMARK_NAMES, ST_PAULS, TOWER_HILL, WATERLOO } from '../core/map-data';
import { ALL_EDGES, ALL_NODE_IDS } from '../game/london-coords';
import { paintTexture } from './canvas-textures';
import { makeRng, pickFloat } from './rng';

export const NIGHT_HAZE = 0x2b2553;
export const CITY_HAZE_RANGE: readonly [number, number] = [26, 112];

const BOARD_CENTRE = { x: 600, y: 430 };
const BOARD_SCALE = 0.1;
const RIVER_HALF_WIDTH = 2.1;
const ROAD_CLEARANCE = 0.62;

export function cityPosition(nodeId: number, height = 0): THREE.Vector3 {
  const node = getNode(nodeId) ?? BOARD_CENTRE;
  return new THREE.Vector3((node.x - BOARD_CENTRE.x) * BOARD_SCALE, height, (node.y - BOARD_CENTRE.y) * BOARD_SCALE);
}

// Threads the board's four piers (194, 157, 115, 118) and runs off both edges of the map.
const RIVER = new THREE.CatmullRomCurve3(
  [
    [-150, 62],
    [-70, 50],
    [-38, 44],
    [-15, 38],
    [6, 32],
    [15, 21],
    [15, 8],
    [24, 1],
    [40, 2],
    [66, 7],
    [150, 2],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z))
);

function distanceToSegment(px: number, pz: number, a: THREE.Vector3, b: THREE.Vector3): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const length = dx * dx + dz * dz;
  const t = length === 0 ? 0 : THREE.MathUtils.clamp(((px - a.x) * dx + (pz - a.z) * dz) / length, 0, 1);
  return Math.hypot(px - a.x - dx * t, pz - a.z - dz * t);
}

function windowTexture(seed: number): THREE.CanvasTexture {
  const rng = makeRng(seed);
  return paintTexture(64, 128, (ctx) => {
    ctx.fillStyle = '#212749';
    ctx.fillRect(0, 0, 64, 128);
    for (let y = 6; y < 122; y += 11) {
      for (let x = 5; x < 58; x += 11) {
        const lit = rng() < 0.42;
        ctx.fillStyle = lit ? (rng() < 0.8 ? '#ffc676' : '#a9d2ff') : '#1b2145';
        ctx.globalAlpha = lit ? pickFloat(rng, 0.45, 1) : 1;
        ctx.fillRect(x, y, 6, 7);
      }
    }
    ctx.globalAlpha = 1;
  });
}

export function nightSky(): THREE.CanvasTexture {
  const rng = makeRng(1888);
  const texture = paintTexture(1024, 512, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#050816');
    gradient.addColorStop(0.3, '#141a48');
    gradient.addColorStop(0.44, '#33296a');
    gradient.addColorStop(0.5, '#5b3d6b');
    gradient.addColorStop(0.54, '#2b2553');
    gradient.addColorStop(1, '#0a0c1c');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = `rgba(226, 232, 255, ${pickFloat(rng, 0.15, 0.85)})`;
      const size = rng() < 0.1 ? 1.6 : 0.8;
      ctx.fillRect(rng() * 1024, rng() * 215, size, size);
    }
  });
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}

export function glowTexture(): THREE.CanvasTexture {
  return paintTexture(64, 64, (ctx) => {
    const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.25, 'rgba(255,255,255,0.45)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 64, 64);
  });
}

/**
 * A camera-facing picture. Points rather than a sprite: the contact-shadow pass skips
 * points but draws a sprite's quad as a solid black card.
 */
export function billboard(map: THREE.Texture, size: number, color: THREE.ColorRepresentation, additive: boolean) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  const material = new THREE.PointsMaterial({
    map,
    size,
    color,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

function labelTexture(name: string): THREE.CanvasTexture {
  return paintTexture(512, 512, (ctx) => {
    ctx.font = '700 50px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(5,6,20,0.95)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffe3b0';
    for (let pass = 0; pass < 2; pass++) ctx.fillText(name.toUpperCase(), 256, 256, 500);
  });
}

function buildRiver(): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const segments = 220;
  const position = new Float32Array((segments + 1) * 6);
  const uv = new Float32Array((segments + 1) * 4);
  const index: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const at = RIVER.getPoint(i / segments);
    const along = RIVER.getTangent(i / segments);
    const side = new THREE.Vector3(-along.z, 0, along.x).normalize().multiplyScalar(RIVER_HALF_WIDTH);
    position.set([at.x + side.x, 0.03, at.z + side.z, at.x - side.x, 0.03, at.z - side.z], i * 6);
    uv.set([i / segments, 0, i / segments, 1], i * 4);
    if (i < segments) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      time: { value: 0 },
      haze: { value: new THREE.Color(NIGHT_HAZE) },
      hazeRange: { value: new THREE.Vector2(...CITY_HAZE_RANGE) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        vUv = uv;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec3 haze;
      uniform vec2 hazeRange;
      varying vec2 vUv;
      varying float vDepth;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        float ripple = noise(vec2(vUv.x * 1500.0 + time * 0.7, vUv.y * 22.0 - time * 0.3));
        float glint = smoothstep(0.62, 0.95, ripple * noise(vec2(vUv.x * 420.0 - time * 0.4, vUv.y * 7.0)) * 1.6);
        float bank = smoothstep(0.32, 0.5, abs(vUv.y - 0.5));
        vec3 colour = mix(vec3(0.035, 0.12, 0.34), vec3(0.08, 0.24, 0.52), ripple);
        colour += glint * vec3(1.0, 0.66, 0.32) * (0.35 + bank);
        colour += bank * vec3(0.1, 0.065, 0.04);
        gl_FragColor = vec4(mix(colour, haze, smoothstep(hazeRange.x, hazeRange.y, vDepth)), 1.0);
      }`,
  });
  return new THREE.Mesh(geometry, material);
}

function buildSkyline(material: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, node: number, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(cityPosition(node)).add(new THREE.Vector3(x, y, z));
    group.add(mesh);
    return mesh;
  };

  add(new THREE.TorusGeometry(2, 0.07, 8, 48), WATERLOO, -1.5, 2.3, 1.5).name = 'eye';
  for (let i = 0; i < 6; i++) {
    const spoke = add(new THREE.CylinderGeometry(0.015, 0.015, 4, 4), WATERLOO, -1.5, 2.3, 1.5);
    spoke.rotation.z = (i * Math.PI) / 6;
  }

  add(new THREE.CylinderGeometry(0.85, 0.95, 1.5, 20), ST_PAULS, 1.4, 0.75, 1.4);
  add(new THREE.SphereGeometry(0.85, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), ST_PAULS, 1.4, 1.5, 1.4);
  add(new THREE.ConeGeometry(0.12, 1.1, 8), ST_PAULS, 1.4, 2.8, 1.4);

  for (const [x, z] of [
    [-0.8, -0.8],
    [0.8, -0.8],
    [-0.8, 0.8],
    [0.8, 0.8],
  ]) {
    add(new THREE.CylinderGeometry(0.26, 0.28, 2, 10), TOWER_HILL, 1.8 + x, 1, 1.8 + z);
    add(new THREE.ConeGeometry(0.32, 0.6, 10), TOWER_HILL, 1.8 + x, 2.3, 1.8 + z);
  }
  add(new THREE.BoxGeometry(1.5, 1.5, 1.5), TOWER_HILL, 1.8, 0.75, 1.8);
  return group;
}

export interface NightCity {
  group: THREE.Group;
  tick: (t: number) => void;
  dispose: () => void;
}

export function buildNightCity(): NightCity {
  const group = new THREE.Group();
  group.name = 'night-city';
  const rng = makeRng(24);
  const textures: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(texture: T) => {
    textures.push(texture);
    return texture;
  };

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshBasicMaterial({ color: 0x0c0f26 }));
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);

  const river = buildRiver();
  group.add(river);
  const riverPoints = RIVER.getSpacedPoints(160);

  const roads = ALL_EDGES.filter((e) => e.kind === 'taxi' || e.kind === 'bus').map((e) => ({
    a: cityPosition(e.a),
    b: cityPosition(e.b),
  }));
  const lamps: number[] = [];
  const tarmac = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x3a2a30 }),
    roads.length
  );
  const pose = new THREE.Object3D();
  roads.forEach(({ a, b }, i) => {
    const length = a.distanceTo(b);
    pose.position.set((a.x + b.x) / 2, 0.05, (a.z + b.z) / 2);
    pose.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0);
    pose.scale.set(0.34, 1, length);
    pose.updateMatrix();
    tarmac.setMatrixAt(i, pose.matrix);
    for (let d = 0.6; d < length; d += 1.15) {
      const p = a.clone().lerp(b, d / length);
      lamps.push(p.x + pickFloat(rng, -0.16, 0.16), 0.24, p.z + pickFloat(rng, -0.16, 0.16));
    }
  });
  tarmac.frustumCulled = false;
  group.add(tarmac);

  const lampGeometry = new THREE.BufferGeometry();
  lampGeometry.setAttribute('position', new THREE.Float32BufferAttribute(lamps, 3));
  const lampPoints = new THREE.Points(
    lampGeometry,
    new THREE.PointsMaterial({
      map: track(glowTexture()),
      color: new THREE.Color(2.4, 1.35, 0.55),
      size: 0.42,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  group.add(lampPoints);

  const stops = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.08, 14),
    new THREE.MeshBasicMaterial({ color: 0xd9c4a0 }),
    ALL_NODE_IDS.length
  );
  pose.rotation.set(0, 0, 0);
  pose.scale.setScalar(1);
  ALL_NODE_IDS.forEach((id, i) => {
    pose.position.copy(cityPosition(id, 0.1));
    pose.updateMatrix();
    stops.setMatrixAt(i, pose.matrix);
  });
  stops.frustumCulled = false;
  group.add(stops);

  const skylineMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.44, 0.25) });
  group.add(buildSkyline(skylineMaterial));
  const monuments = [
    cityPosition(WATERLOO).add(new THREE.Vector3(-1.5, 0, 1.5)),
    cityPosition(ST_PAULS).add(new THREE.Vector3(1.4, 0, 1.4)),
    cityPosition(TOWER_HILL).add(new THREE.Vector3(1.8, 0, 1.8)),
  ];

  const plots: THREE.Matrix4[][] = [[], [], []];
  for (let x = -116; x <= 116; x += 1.45) {
    for (let z = -96; z <= 96; z += 1.45) {
      const px = x + pickFloat(rng, -0.25, 0.25);
      const pz = z + pickFloat(rng, -0.25, 0.25);
      if (riverPoints.some((p) => Math.hypot(p.x - px, p.z - pz) < RIVER_HALF_WIDTH + 0.9)) continue;
      if (monuments.some((p) => Math.hypot(p.x - px, p.z - pz) < 2.5)) continue;
      if (roads.some(({ a, b }) => distanceToSegment(px, pz, a, b) < ROAD_CLEARANCE)) continue;
      const tower = rng() < 0.035;
      const height = tower ? pickFloat(rng, 2.4, 4.6) : pickFloat(rng, 0.45, 1.5);
      const width = pickFloat(rng, 0.6, 0.95);
      pose.position.set(px, height / 2, pz);
      pose.scale.set(width, height, pickFloat(rng, 0.6, 0.95));
      pose.updateMatrix();
      plots[Math.floor(rng() * plots.length)].push(pose.matrix.clone());
    }
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  const roof = new THREE.MeshBasicMaterial({ color: 0x2f3763 });
  plots.forEach((plot, variant) => {
    const map = track(windowTexture(700 + variant));
    const wall = (shade: number) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(shade) });
    const [bright, dim] = [wall(1.15), wall(0.7)];
    const block = new THREE.InstancedMesh(box, [bright, dim, roof, roof, bright, dim], plot.length);
    plot.forEach((matrix, i) => {
      block.setMatrixAt(i, matrix);
    });
    block.frustumCulled = false;
    group.add(block);
  });

  for (const [id, name] of Object.entries(LANDMARK_NAMES)) {
    const label = billboard(track(labelTexture(name)), 6.2, 0xffffff, false);
    label.position.copy(cityPosition(Number(id), 3.6));
    group.add(label);
  }

  const eye = group.getObjectByName('eye');
  return {
    group,
    tick: (t) => {
      river.material.uniforms.time.value = t;
      if (eye) eye.rotation.z = t * 0.05;
    },
    dispose: () => {
      group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        for (const m of Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [])
          m.dispose();
        if (obj instanceof THREE.InstancedMesh) obj.dispose();
      });
      for (const texture of textures) texture.dispose();
    },
  };
}

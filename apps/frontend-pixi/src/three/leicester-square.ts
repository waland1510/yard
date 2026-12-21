import * as THREE from 'three';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { alibiPoster, cinemaName, lobby, premiereSign, redCarpet } from './premiere-art';
import { premiereCrowd } from './premiere-crowd';

export const LEICESTER_YAW = (3 * Math.PI) / 4;
const FRONT = 23;

export function buildLeicesterSquare() {
  const group = new THREE.Group();
  group.name = 'leicester-square';
  group.rotation.y = LEICESTER_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const textures: THREE.Texture[] = [];
  const slate = new THREE.MeshStandardMaterial({ color: 0x211726, roughness: 0.37 });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xf7bd61,
    roughness: 0.29,
    metalness: 0.38,
    emissive: 0x542309,
  });
  const wine = new THREE.MeshStandardMaterial({ color: 0x7c0921, roughness: 0.73 });
  const bulbs = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.1, 2.77, 0.79) });
  const ruby = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.15, 0.023, 0.055) });
  const cream = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 0.95, 0.31) });

  // Repeated trim, doors, railings and bulbs share an instance batch per finish.
  const cube = new THREE.BoxGeometry();
  const round = new THREE.SphereGeometry(1, 10, 7);
  const pillar = new THREE.CylinderGeometry(1, 1, 1, 12);
  const batches = new Map<THREE.BufferGeometry, Map<THREE.Material, THREE.Matrix4[]>>();
  const shape = new THREE.Object3D();
  function block(
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    geo: THREE.BufferGeometry = cube
  ) {
    shape.position.set(x, y, z);
    shape.scale.set(w, h, d);
    shape.rotation.z = angle;
    shape.updateMatrix();
    let finishes = batches.get(geo);
    if (!finishes) {
      finishes = new Map();
      batches.set(geo, finishes);
    }
    const parts = finishes.get(mat) ?? [];
    parts.push(shape.matrix.clone());
    finishes.set(mat, parts);
  }
  function art(map: THREE.Texture, x: number, y: number, z: number, w: number, h: number) {
    textures.push(map);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
    panel.position.set(x, y, z);
    group.add(panel);
    return panel;
  }

  const paving = new THREE.PlaneGeometry(25, 25);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.25, uv.getY(i) * 6.25);
  const court = new THREE.Mesh(paving, new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.36 }));
  court.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  court.position.set(0, 0.055, -20 * Math.SQRT2);
  court.receiveShadow = true;
  group.add(court);

  // A stepped Art Deco crown, with a radiating gold star above the theatre name.
  block(slate, 0, 5.1, -FRONT - 3.5, 24.5, 10.2, 7);
  for (let i = 0; i < 4; i++) {
    const width = 14.4 - i * 2.87;
    const y = 10.21 + i * 0.86;
    block(slate, 0, y, -FRONT - 2, width, 1.08, 4.3);
    block(brass, 0, y + 0.49, -FRONT + 0.18, width, 0.16, 0.3);
    block(cream, 0, y + 0.53, -FRONT + 0.37, width, 0.052, 0.07);
  }
  for (let i = -7; i <= 7; i++) {
    const a = i * 0.191;
    const length = 2.52 + Math.abs(i) * 0.19;
    block(
      i % 2 === 0 ? cream : brass,
      Math.sin(a) * length * 0.5,
      10.06 + Math.cos(a) * length * 0.5,
      -22.51,
      0.082,
      length,
      0.13,
      -a
    );
  }
  const star = new THREE.Shape();
  star.moveTo(0, 1.32);
  for (let i = 1; i < 10; i++) {
    const r = i % 2 ? 0.59 : 1.32;
    star.lineTo(r * Math.sin((i * Math.PI) / 5), r * Math.cos((i * Math.PI) / 5));
  }
  star.closePath();
  const emblem = new THREE.Mesh(
    new THREE.ExtrudeGeometry(star, { depth: 0.13, bevelSize: 0.049, bevelThickness: 0.03, bevelSegments: 1 }),
    bulbs
  );
  emblem.position.set(0, 10.67, -22.23);
  group.add(emblem);
  block(wine, 0, 8.13, -22.59, 14.8, 2.64, 0.58);
  for (const y of [7.02, 9.26]) block(brass, 0, y, -22.19, 14.63, 0.13, 0.2);
  art(cinemaName(), 0, 8.31, -22.23, 13.18, 1.75);

  for (const side of [-1, 1]) {
    const x = side * 9.66;
    block(slate, x, 5.7, -23.9, 5.24, 11.4, 3.63);
    block(wine, x, 5.47, -22, 4.42, 10.49, 0.27);
    for (const dx of [-2.43, -2.16, 2.16, 2.43]) {
      block(brass, x + dx, 5.78, -21.82, 0.17, 11.5, 0.37);
      block(cream, x + dx, 5.78, -21.62, 0.055, 11.5, 0.07);
    }
    for (let j = 0; j < 3; j++) {
      block(brass, x, 11.46 + 0.32 * j, -22.7, 5.36 - 0.86 * j, 0.31, 2.04);
      block(ruby, x, 11.46 + 0.32 * j, -21.66, 5.37 - 0.86 * j, 0.09, 0.16);
    }
    block(brass, x, 6.17, -21.77, 4.02, 7.04, 0.31);
    art(alibiPoster(side === 1), x, 6.17, -21.58, 3.84, 6.84);
    for (let i = 0; i < 6; i++) block(cream, x, 10.04 + i * 0.18, -21.75, 3.84 - 0.53 * i, 0.055, 0.13);
    for (const dx of [4.59, 5.25, 5.91, 6.57]) {
      block(wine, side * dx, 2.1, -22.79, 0.59, 4.1, 0.65);
      block(brass, side * dx, 2.1, -22.37, 0.103, 4.1, 0.25);
    }
    for (const dx of [4.18, 6.92]) {
      block(brass, side * dx, 2.04, -22.64, 0.26, 4, 0.64);
      block(bulbs, side * dx, 2.57, -22.14, 0.28, 1.82, 0.32);
    }
    const light = new THREE.PointLight(0xff9143, 62, 11);
    light.position.set(side * 3.32, 3.31, -19.37);
    group.add(light);
  }
  art(lobby(), 0, 2.06, -22.95, 8.12, 3.78);

  // Marquee projects over the lobby, with individual bulbs along both lips.
  block(slate, 0, 5.31, -21.34, 14.6, 2.63, 3.58);
  art(premiereSign(), 0, 5.31, -19.46, 13.42, 2.09);
  for (const y of [4.11, 6.51]) {
    block(brass, 0, y, -19.48, 14.71, 0.24, 0.34);
    block(ruby, 0, y + (y > 5 ? 0.2 : -0.2), -19.51, 14.72, 0.095, 0.37);
    for (let i = -28; i <= 28; i++) block(bulbs, i * 0.254, y, -19.29, 0.083, 0.083, 0.084, 0, round);
  }
  for (let i = -14; i <= 14; i++) block(bulbs, i * 0.48, 3.97, -20.59, 0.108, 0.047, 0.108, 0, round);

  // The carpet starts at the corner kerb and runs all the way to the glass doors.
  const carpet = art(redCarpet(), 0, 0.223, -14.92, 3.86, 16.14);
  carpet.name = 'red-carpet';
  carpet.rotation.x = -Math.PI / 2;
  block(wine, 0, 0.12, -14.93, 3.86, 0.2, 16.13);
  block(brass, 0, 0.135, -6.85, 3.87, 0.062, 0.032);
  const key = new THREE.PointLight(0xffe8cc, 21, 8.4);
  key.position.set(0.7, 3.63, -10.36);
  group.add(key);
  const rope = new THREE.TubeGeometry(
    new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0.26, -0.96),
      new THREE.Vector3(0, 1, -1.92)
    ),
    16,
    0.047,
    7,
    false
  );
  for (const side of [-1, 1]) {
    const x = side * 2.03;
    for (let i = 0; i < 7; i++) {
      const z = -9.93 - i * 1.92;
      block(brass, x, 0.137, z, 0.225, 0.12, 0.225, 0, pillar);
      block(brass, x, 0.56, z, 0.047, 0.86, 0.047, 0, pillar);
      block(brass, x, 0.96, z, 0.1, 0.11, 0.1, 0, pillar);
      block(cream, x, 1.105, z, 0.112, 0.112, 0.112, 0, round);
      if (i < 6) {
        const link = new THREE.Mesh(rope, wine);
        link.position.set(x, 0, z);
        group.add(link);
      }
    }
  }
  for (const [geometry, finishes] of batches) {
    for (const [mat, parts] of finishes) {
      const mesh = new THREE.InstancedMesh(geometry, mat, parts.length);
      parts.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  group.add(marqueeReflections());
  const lights = searchlights(group);
  const animate = premiereCrowd(group, reduced);
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      animate(t);
      lights(t);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}

function searchlights(group: THREE.Group) {
  const cone = new THREE.PlaneGeometry(8, 32);
  cone.translate(0, 16, 0);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv;
    void main(){
      vUv=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `varying vec2 vUv;
    void main(){
      float d=abs(vUv.x-.5)/(.022+.478*vUv.y);
      float intensity=(1.-smoothstep(.2,1.,d))*(1.-smoothstep(.02,1.,vUv.y));
      gl_FragColor=vec4(.78,.83,1.,intensity*.32);
    }`,
  });
  const beams = [-1, 1].flatMap((side) =>
    [0, 1].map((i) => {
      const beam = new THREE.Mesh(cone, material);
      beam.name = 'premiere-searchlight';
      beam.position.set(side * (8.82 + 1.42 * i), 11.7, -24.2);
      group.add(beam);
      return { beam, side, i };
    })
  );
  function aim(t: number) {
    for (const { beam, side, i } of beams)
      beam.rotation.z = side * (i ? -0.68 : 0.55) + 0.34 * Math.sin(0.49 * t + side * 0.54 + i);
  }
  aim(0);
  return aim;
}

// A broken streak of reflected light on each side of the carpet. The
// crossing stripes still show through even at the brightest part.
function marqueeReflections() {
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 15),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 street;
        void main(){
          street=position.xy+vec2(0.,7.5);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 street;
        float hash(vec2 p){
          vec3 q=fract(p.xyx*.1031);
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        void main(){
          float ripple=hash(floor(street*vec2(4.,75.)));
          float fleck=hash(floor(street*vec2(15.,120.)));
          float z=street.y;
          float x=abs(street.x)+.42*(ripple-.5);
          float dx=x-.386*z;
          float trail=exp(-dx*dx*1.94);
          float pool=exp(-.42*x*x);
          vec3 warm=vec3(1.,.44,.12)*trail+vec3(.81,.019,.032)*pool;
          float edge=smoothstep(.5,4.,z)*(1.-smoothstep(7.,14.,z));
          gl_FragColor=vec4(warm,edge*(.04+.54*ripple*fleck));
        }`,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.072, -7.5);
  return pool;
}

import * as THREE from 'three';
import { premiereTiming } from '../core/premiere-timing';
import { makeRng, pickFrom } from './rng';

type XYZ = [number, number, number];

// Bake each person's local pose once. Only their group transform and waving
// arms change during the shot. One instanced draw per shape across the crowd.
export function premiereCrowd(group: THREE.Group, reduced: boolean) {
  const rng = makeRng(897);
  const sphere = new THREE.SphereGeometry(1, 10, 8);
  const cube = new THREE.BoxGeometry();
  const taper = new THREE.CylinderGeometry(0.86, 1, 1, 9);
  const skirt = new THREE.CylinderGeometry(0.31, 1, 1, 16);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 10);
  const pool = new THREE.CircleGeometry(1, 16);
  const glow = new THREE.MeshBasicMaterial();
  const fabric = new THREE.MeshStandardMaterial({ roughness: 0.64 });
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const actors: THREE.Object3D[] = [];
  const cameras: { person: THREE.Object3D; position: THREE.Vector3 }[] = [];
  const actions: ((t: number) => void)[] = [];
  interface Part {
    parent: THREE.Object3D;
    matrix: THREE.Matrix4;
    colour: THREE.Color;
  }
  const parts = new Map<THREE.BufferGeometry, Part[]>();
  const lamp = cube.clone();
  let person: THREE.Object3D;
  function put(geometry: THREE.BufferGeometry, colour: number, pos: XYZ, size: XYZ, angle: XYZ = [0, 0, 0]) {
    dummy.position.set(...pos);
    dummy.scale.set(...size);
    dummy.rotation.set(...angle);
    dummy.updateMatrix();
    register(geometry, colour);
  }
  function register(geometry: THREE.BufferGeometry, colour: number) {
    const batch = parts.get(geometry) ?? [];
    const matrix = dummy.matrix.clone();
    batch.push({ parent: person, matrix, colour: new THREE.Color(colour) });
    parts.set(geometry, batch);
  }
  function limb(colour: number, a: XYZ, b: XYZ, r: number) {
    dummy.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    dummy.scale.set(r, direction.length() + 0.048, r);
    dummy.quaternion.setFromUnitVectors(up, direction.normalize());
    dummy.updateMatrix();
    register(taper, colour);
  }
  const black = 0x10101b;
  const skin = [0xf2b58c, 0xaa6450, 0x714136, 0xc38964];
  const hair = [0x120e1b, 0x391f25, 0x723626, 0xb68344];
  const coats = [0x143245, 0x392247, 0x962735, 0x293052, 0x39665f, 0xb58058, 0x382641];
  function figure(
    x: number,
    y: number,
    z: number,
    yaw: number,
    height: number,
    face: number,
    hairColour: number,
    coat: number,
    dress = false
  ) {
    person = new THREE.Object3D();
    person.position.set(x, y, z);
    person.rotation.y = yaw;
    person.scale.setScalar(height);
    actors.push(person);
    put(pool, 0x180d19, [0, 0.007, 0], [dress ? 0.54 : 0.36, 0.235, 1], [-Math.PI / 2, 0, 0]);
    if (dress) {
      put(skirt, coat, [0, 0.505, 0], [0.515, 1, 0.42]);
      put(taper, 0xe6ac4c, [0, 0.976, 0], [0.185, 0.047, 0.146]);
      put(sphere, hairColour, [0, 1.77, -0.101], [0.103, 0.12, 0.115]);
    } else {
      for (const s of [-1, 1]) {
        limb(black, [s * 0.12, 0.1, 0.02], [s * 0.095, 0.91, 0], 0.09);
        put(sphere, black, [s * 0.12, 0.067, 0.06], [0.1, 0.068, 0.173]);
      }
    }
    put(taper, coat, [0, 1.129, 0], [dress ? 0.187 : 0.231, dress ? 0.33 : 0.615, 0.156]);
    put(sphere, coat, [0, 1.324, 0], [0.241, 0.15, 0.162]);
    put(cylinder, face, [0, 1.48, 0], [0.079, 0.158, 0.079]);
    put(sphere, face, [0, 1.654, 0.019], [0.145, 0.19, 0.154]);
    put(sphere, hairColour, [0, 1.743, -0.013], [0.153, 0.126, 0.163]);
    put(sphere, face, [0, 1.643, 0.161], [0.03, 0.035, 0.033]);
    return person;
  }
  // Four rows fanning out behind each line of velvet ropes.
  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 12; i++) {
        const depth = 11.43 + row * 0.91 + i * (0.846 - row * 0.077) + rng() * 0.13;
        const x = side * (2.77 + row * 0.83 + i * (0.047 + row * 0.078) + rng() * 0.16);
        const face = pickFrom(rng, skin);
        const press = row === 0;
        const coat = press ? pickFrom(rng, [black, 0x293042, 0x322432]) : pickFrom(rng, coats);
        const yaw = -side * (1.31 - 0.073 * i + rng() * 0.18);
        const base = figure(x, 0.082, -depth, yaw, 0.89 + rng() * 0.19, face, pickFrom(rng, hair), coat);
        const phase = rng() * 6.28;
        actions.push((t) => {
          base.rotation.y = yaw + 0.115 * Math.sin(t * 1.52 + phase);
          base.rotation.z = 0.046 * Math.sin(phase + 0.98 * t);
        });
        if (press) {
          for (const arm of [-1, 1]) {
            limb(coat, [arm * 0.197, 1.35, 0], [arm * 0.256, 1.24, 0.275], 0.081);
            limb(coat, [arm * 0.256, 1.24, 0.275], [arm * 0.132, 1.59, 0.34], 0.069);
            put(sphere, face, [arm * 0.132, 1.59, 0.34], [0.068, 0.082, 0.07]);
          }
          put(cube, black, [0, 1.633, 0.316], [0.32, 0.208, 0.165]);
          put(cylinder, 0x151827, [0, 1.636, 0.47], [0.093, 0.27, 0.093], [Math.PI / 2, 0, 0]);
          put(cylinder, 0x44738f, [0, 1.636, 0.61], [0.075, 0.015, 0.075], [Math.PI / 2, 0, 0]);
          put(cube, black, [0, 1.825, 0.305], [0.11, 0.22, 0.096]);
          put(lamp, 0xc5ddff, [0, 1.905, 0.356], [0.18, 0.103, 0.089]);
          cameras.push({ person: base, position: new THREE.Vector3(0, 1.905, 0.424) });
        } else {
          const arm = i % 2 === 0 ? 1 : -1;
          limb(coat, [-arm * 0.2, 1.35, 0], [-arm * 0.26, 0.825, 0.14], 0.072);
          if ((i + row) % 3 === 0) {
            limb(coat, [arm * 0.19, 1.35, 0], [arm * 0.21, 1.01, 0.28], 0.073);
          } else {
            limb(coat, [arm * 0.192, 1.34, 0], [arm * 0.29, 1.618, 0.18], 0.078);
            const joint = new THREE.Object3D();
            joint.position.set(arm * 0.29, 1.618, 0.18);
            base.add(joint);
            person = joint;
            limb(coat, [0, 0, 0], [0, 0.285, 0.115], 0.063);
            put(sphere, face, [0, 0.355, 0.14], [0.06, 0.103, 0.056]);
            if (i % 2) {
              put(cube, black, [0, 0.466, 0.161], [0.133, 0.23, 0.03]);
              put(lamp, 0x92bfff, [0, 0.47, 0.14], [0.114, 0.19, 0.02]);
            }
            actions.push((t) => {
              joint.rotation.z = arm * 0.26 + 0.38 * Math.sin(phase + t * (i % 2 ? 1.9 : 4.15));
            });
          }
        }
      }
    }
  }

  // Two guests pose for the cameras. The tuxedo guest turns towards each
  // bank of photographers, while the other waves above her shoulder.
  function portrait() {
    for (const s of [-1, 1]) {
      put(sphere, black, [s * 0.06, 1.665, 0.16], [0.013, 0.018, 0.011]);
    }
    put(sphere, 0x762830, [0, 1.595, 0.164], [0.037, 0.008, 0.007]);
  }
  const tux = figure(0.51, 0.23, -13.32, 0.32, 1.08, 0x9b5942, black, 0xeee1bd);
  portrait();
  put(cube, black, [0, 1.216, 0.155], [0.016, 0.335, 0.018]);
  for (const s of [-1, 1]) {
    put(cube, black, [s * 0.081, 1.29, 0.16], [0.056, 0.325, 0.035], [0, 0, -s * 0.39]);
    put(sphere, black, [s * 0.052, 1.431, 0.13], [0.058, 0.039, 0.033]);
    limb(0xeee1bd, [s * 0.214, 1.37, 0], [s * 0.276, 0.862, 0.068], 0.084);
    put(sphere, 0x9b5942, [s * 0.276, 0.775, 0.068], [0.065, 0.105, 0.062]);
  }
  const teal = 0x0a937f;
  const guest = figure(-0.45, 0.23, -13.17, -0.41, 1.025, 0xe1a07d, 0x2a1519, teal, true);
  portrait();
  for (const s of [-1, 1]) put(sphere, 0xfbc35c, [s * 0.145, 1.592, 0.04], [0.02, 0.045, 0.022]);
  limb(0xe1a07d, [0.195, 1.36, 0], [0.332, 1.103, 0.048], 0.065);
  limb(0xe1a07d, [0.332, 1.103, 0.048], [0.157, 0.978, 0.135], 0.057);
  limb(0xe1a07d, [-0.189, 1.351, 0], [-0.433, 1.47, 0], 0.063);
  put(sphere, 0xffde74, [0, 1.32, 0.166], [0.036, 0.055, 0.024]);
  const wave = new THREE.Object3D();
  wave.position.set(-0.433, 1.47, 0);
  guest.add(wave);
  person = wave;
  limb(0xe1a07d, [0, 0, 0], [0, 0.308, 0.06], 0.057);
  put(sphere, 0xe1a07d, [0, 0.399, 0.08], [0.059, 0.108, 0.044]);
  actions.push((t) => {
    wave.rotation.z = 0.47 + 0.27 * Math.sin(t * 4.31);
    guest.rotation.y = -0.33 + 0.41 * Math.sin(t * 0.94);
    tux.rotation.y = 0.24 + 0.56 * Math.sin(t * 0.81 + 0.38);
  });

  const batches = Array.from(parts, ([geometry, items]) => {
    const mesh = new THREE.InstancedMesh(geometry, geometry === lamp ? glow : fabric, items.length);
    mesh.name = geometry === lamp ? 'press-cameras' : 'premiere-crowd';
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    items.forEach(({ colour }, i) => mesh.setColorAt(i, colour));
    group.add(mesh);
    return { mesh, items };
  });
  const flash = reduced ? null : cameraFlash(group);
  const world = new THREE.Matrix4();
  function animate(t: number) {
    for (const action of actions) action(t);
    for (const actor of actors) actor.updateMatrixWorld();
    for (const { mesh, items } of batches) {
      items.forEach(({ parent, matrix }, i) => mesh.setMatrixAt(i, world.multiplyMatrices(parent.matrixWorld, matrix)));
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (flash) {
      const { shot, age } = premiereTiming(performance.now());
      const perSide = cameras.length / 2;
      const camera = cameras[(shot % 2) * perSide + ((shot * 5 + 2) % perSide)];
      flash.position.copy(camera.position).applyMatrix4(camera.person.matrixWorld);
      flash.material.uniforms.strength.value = Math.exp(-Math.max(0, age - 62) / 97);
    }
  }
  animate(0);
  return animate;
}

// One local flash at a time. Only the tiny lens flare brightens, never the
// entire screen. Keep the illuminated camera heads in reduced motion.
function cameraFlash(group: THREE.Group) {
  const flare = new THREE.Mesh(
    new THREE.PlaneGeometry(2.66, 2.66),
    new THREE.ShaderMaterial({
      uniforms: { strength: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 p;
    void main(){
      p=uv*2.-1.;
      vec4 centre=modelViewMatrix*vec4(0.,0.,0.,1.);
      centre.xy+=position.xy;
      gl_Position=projectionMatrix*centre;
    }`,
      fragmentShader: `varying vec2 p;
    uniform float strength;
    void main(){
      float d=length(p);
      float spike=exp(-abs(p.x)*61.)+exp(-abs(p.y)*61.);
      float rays=exp(-abs(abs(p.x)-abs(p.y))*58.);
      float glow=3.*exp(-6.*d)+(2.1*spike+rays)*(1.-smoothstep(.02,.87,d));
      gl_FragColor=vec4(1.21,1.68,2.17,strength*glow);
    }`,
    })
  );
  flare.name = 'camera-flash';
  group.add(flare);
  return flare;
}

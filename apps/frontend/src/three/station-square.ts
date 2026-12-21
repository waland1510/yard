import * as THREE from 'three';
import { makeRng } from './rng';
import { HALL_HEIGHT, HALL_WIDTH } from './station-textures';

// Project the reflection ray onto the station front. This costs one plane even on
// mobile, and keeps the reflections attached to the arches during the arrival pan.
export function wetSquare(front: THREE.Texture, distance: number) {
  const time = { value: 0 };
  const material = new THREE.ShaderMaterial({
    uniforms: {
      front: { value: front },
      time,
      distanceToHall: { value: distance },
      size: { value: new THREE.Vector2(HALL_WIDTH, HALL_HEIGHT) },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      varying vec3 ray;
      varying vec2 ground;
      void main() {
        vec4 p = modelMatrix * vec4(position, 1.);
        vec3 viewRay = p.xyz - cameraPosition;
        // Plane X and Y point along the frontage and toward the building.
        ray = vec3(dot(viewRay, modelMatrix[0].xyz), -viewRay.y, dot(viewRay, modelMatrix[1].xyz));
        ground = position.xy;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 ray;
      varying vec2 ground;
      uniform float time;
      uniform float distanceToHall;
      uniform vec2 size;
      uniform sampler2D front;
      float hash(vec2 p) {
        vec3 p3 = fract(p.xyx * .1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main() {
        vec2 p = ground + vec2(0., distanceToHall*.5);
        float depth = distanceToHall - p.y;
        float grain = noise(p * vec2(14., 85.));
        float ripple = noise(p * vec2(3., 32.) + time * .35);
        float wet = smoothstep(.17,.78,noise(p*1.8)*.65 + grain*.35);
        vec2 hit = vec2(p.x,0.) + ray.xy * depth / max(.05,ray.z);
        hit += vec2(grain-.5, ripple-.5) * vec2(1.5,5.) * (1.4-wet*.8);
        vec2 uv = hit / size + vec2(.5,0.);
        float edge = smoothstep(0.,2.,depth) * smoothstep(0.,1.,p.y) * smoothstep(0.,2.,ray.z);
        float coverage = (1.-smoothstep(.44,.51,abs(uv.x-.5))) * (1.-smoothstep(.8,1.,uv.y));
        vec3 glow = texture2D(front, uv).rgb * coverage * .72;
        glow += vec3(.014,.033,.076) * (1.-coverage);
        // Long glints cast by the two rows of lanterns on the square.
        for (int i=0; i<2; ++i) {
          vec2 lights = i == 0 ? vec2(4.1,14.7) : vec2(8.4,20.);
          float offset = abs(p.x + ray.x * (lights.y-p.y)/max(.05,ray.z));
          float d = offset-lights.x + (grain-.5)*.45;
          glow += vec3(1.,.44,.095) * exp(-d*d*7.) * smoothstep(0.,3.,lights.y-p.y);
        }
        gl_FragColor = vec4(glow, edge * (.065 + wet*.47));
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(32, distance), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.075, -distance / 2);
  return { mesh, time };
}

// A handful of distant commuters crossing the forecourt, in two opposing streams.
// One instanced draw per silhouette part irrespective of the size of the crowd.
export function commuters(group: THREE.Group) {
  const random = makeRng(46);
  const people = Array.from({ length: 12 }, (_, i) => ({
    phase: random(),
    height: 0.89 + random() * 0.15,
    speed: (0.85 + random() * 0.5) * (i % 2 ? -1 : 1),
    depth: 19 + random() * 5,
  }));
  const dummy = new THREE.Object3D();
  function part(geometry: THREE.BufferGeometry, colors: number[], count = people.length) {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial(), count);
    for (let i = 0; i < count; i++) mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  }
  const coats = part(
    new THREE.CylinderGeometry(0.16, 0.24, 0.78, 8),
    [0x27334b, 0x983623, 0x241a2d, 0xcb8840, 0x142e36]
  );
  coats.name = 'commuters';
  const heads = part(new THREE.SphereGeometry(0.15, 8, 6), [0x49352c, 0x211b26, 0x96704f]);
  const arms = part(new THREE.CylinderGeometry(0.067, 0.055, 0.59, 6), [0x1e2031], people.length * 2);
  const legs = part(new THREE.CylinderGeometry(0.068, 0.055, 0.76, 6), [0x111926], people.length * 2);
  const umbrellas = part(
    new THREE.SphereGeometry(0.64, 10, 4, 0, 2 * Math.PI, 0, Math.PI / 2),
    [0x8e2631, 0x152636, 0xd29947],
    people.length / 2
  );
  function tick(t: number) {
    people.forEach(({ phase, height, speed, depth }, i) => {
      const progress = THREE.MathUtils.euclideanModulo(phase + (t * speed) / 16, 1);
      const x = (progress - 0.5) * 16;
      const scale = height * THREE.MathUtils.smoothstep(Math.min(progress, 1 - progress), 0, 0.06);
      const stride = Math.sin(t * speed * 5 + phase * 6);
      const bob = 0.035 * stride * stride;
      function place(mesh: THREE.InstancedMesh, index: number, y: number, angle = 0, sy = 1, dx = 0, dz = 0) {
        dummy.position.set(x + dx * scale, 0.06 + y * scale, -depth + dz * scale);
        dummy.scale.set(scale, scale * sy, scale);
        dummy.rotation.z = angle;
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      }
      place(coats, i, 1.05 + bob);
      place(heads, i, 1.58 + bob);
      for (let j = 0; j < 2; j++) {
        const angle = (j ? 1 : -1) * stride * 0.45;
        place(legs, i * 2 + j, 0.39, angle, 1, Math.sin(angle) * 0.37, j ? 0.09 : -0.09);
        place(arms, i * 2 + j, 1.11 + bob, -angle, 1, -Math.sin(angle) * 0.29, j ? 0.17 : -0.17);
      }
      if (i % 2 === 0) place(umbrellas, i / 2, 1.72 + bob, 0.08 * speed, 0.48);
    });
    for (const mesh of [coats, heads, legs, arms, umbrellas]) mesh.instanceMatrix.needsUpdate = true;
  }
  tick(0);
  return tick;
}

import * as THREE from 'three';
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
  mesh.name = 'wet-square';
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.075, -distance / 2);
  return { mesh, time };
}

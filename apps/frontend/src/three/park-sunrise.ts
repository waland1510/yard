import * as THREE from 'three';

// A shaft of sunlight through the gap in the trees, behind the gates. The
// distance fog and the fountain provide depth without a volume render pass.
export function addSunrise(group: THREE.Group) {
  const time = { value: 0 };
  const light = new THREE.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 garden;
      void main() {
        garden = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 garden;
      uniform float time;
      void main() {
        vec2 p = garden - vec2(1.95,.25);
        float radius = length(p);
        float sun = (1. - smoothstep(.36, .53, radius)) * (.25+.75*sqrt(max(0.,1.-3.6*radius*radius)));
        float corona = exp(-radius * 1.65);
        float angle = atan(p.x,-p.y);
        float flicker = .03*sin(time*.31);
        float shafts = pow(max(0., .5 + .5*cos(27.*angle + .4*sin(11.*angle)+flicker)), 4.);
        float mist = smoothstep(-.95,-.42,angle)*(1.-smoothstep(-.08,.36,angle));
        float glow = exp(-radius*.38) * (.31 + mist*(.35+shafts));
        vec3 color = vec3(6.,4.3,2.2) * sun + vec3(1.,.52,.13) * (glow + corona*2.);
        gl_FragColor = vec4(color,1.-smoothstep(4.,6.,radius));
      }`,
  });
  const sunrise = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), light);
  sunrise.name = 'park-sunrise';
  sunrise.position.set(0, 6, -22);
  group.add(sunrise);

  // Wind moves the broken light along the path in the same direction as the leaves.
  const glints = new THREE.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 path;
      void main() {
        path = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 path;
      uniform float time;
      void main() {
        vec2 p = path;
        p.x -= p.y*.29;
        float rim = (1.-smoothstep(1.3,4.,abs(p.x))) * (1.-smoothstep(2.,3.7,abs(p.y)));
        float wind = sin(time*.46 + p.y)*.13;
        float dapples = sin(7.*p.x+wind)*sin(4.*p.y+wind) + .47*sin(17.*p.x-8.*p.y+wind);
        float light = .14 + .16 * smoothstep(-.45,.77,dapples);
        gl_FragColor = vec4(1.,.54,.16,rim*light);
      }`,
  });
  const path = new THREE.Mesh(new THREE.PlaneGeometry(13, 7.5), glints);
  path.name = 'park-dapples';
  path.rotation.x = -Math.PI / 2;
  path.position.set(-0.68, 0.088, -9.1);
  group.add(path);
  return time;
}

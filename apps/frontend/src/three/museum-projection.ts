import * as THREE from 'three';
import { SCORE_LENGTH } from '../core/museum-score';
import { makeRng } from './rng';

// A travelling light installation beneath the suspended specimen. Offset the
// fish along the same rising curve so a bend passes through the whole shoal.
export function oceanProjection(group: THREE.Group) {
  const rng = makeRng(930);
  const fish = new THREE.Shape();
  fish.moveTo(0.59, 0);
  fish.quadraticCurveTo(0.27, 0.238, 0.053, 0.148);
  fish.lineTo(-0.132, 0.213);
  fish.lineTo(-0.089, 0.114);
  fish.lineTo(-0.413, 0.026);
  fish.lineTo(-0.639, 0.167);
  fish.lineTo(-0.592, 0);
  fish.lineTo(-0.639, -0.167);
  fish.lineTo(-0.413, -0.026);
  fish.lineTo(-0.042, -0.115);
  fish.quadraticCurveTo(0.361, -0.206, 0.59, 0);
  const shape = new THREE.ShapeGeometry(fish, 6);
  const time = { value: 0 };
  const strength = { value: 0 };
  const silk = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time, strength },
    vertexShader: `
      uniform float time;
      varying float glint;
      void main(){
        vec3 p=position;
        float offset=instanceMatrix[3].z;
        float bend=sin(6.*time+offset*4.+4.*p.x);
        p.z+=.214*bend*(.56-p.x);
        glint=.58+.36*bend+.21*p.x;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float strength;
      varying float glint;
      void main(){gl_FragColor=vec4(.091,.84,1.46,strength*glint);}
    `,
  });
  const shoal = new THREE.InstancedMesh(shape, silk, 79);
  shoal.name = 'projected-shoal';
  shoal.frustumCulled = false;
  shoal.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(shoal);
  const fishData = Array.from({ length: shoal.count }, () => ({
    along: (rng() + rng() - 1) * 7.4,
    level: rng() - 0.5,
    depth: -11 - rng() * 7.31,
    size: 0.203 + rng() * 0.391,
  }));
  const pose = new THREE.Object3D();
  return (seconds: number) => {
    const t = seconds % SCORE_LENGTH;
    time.value = t;
    strength.value = THREE.MathUtils.smoothstep(t, 1.2, 5) * (1 - THREE.MathUtils.smoothstep(t, 15, 19));
    shoal.visible = strength.value > 0;
    if (shoal.visible) {
      fishData.forEach(({ along, level, depth, size }, i) => {
        const x = 1.46 * (t - 10) + along;
        const phase = x * 0.536 - 0.452 * t + depth * 0.139;
        const y = 2.836 + level * 1.44 + 0.475 * Math.sin(phase) + 0.026 * x * x;
        pose.position.set(x, y, depth + 0.632 * Math.sin(phase));
        pose.rotation.set(0, 0.316 * Math.cos(phase), Math.atan(0.213 * Math.cos(phase) + 0.052 * x));
        pose.scale.setScalar(size * (1 - THREE.MathUtils.smoothstep(Math.abs(x), 8, 10.63)));
        pose.updateMatrix();
        shoal.setMatrixAt(i, pose.matrix);
      });
      shoal.instanceMatrix.needsUpdate = true;
    }
    return strength.value;
  };
}

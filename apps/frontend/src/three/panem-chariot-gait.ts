import * as THREE from 'three';

const [SHORT, LONG] = [1.7, 5.2];
const FULL_TROT = 11;
const PUT_ELSEWHERE = 3;
const LONGEST_FRAME = 0.1;

export interface Gait {
  metres: number;
  stride: number;
  vigour: number;
}

export function createGait(body: THREE.Object3D): (seconds: number) => Gait {
  const before = body.position.clone();
  const step = new THREE.Vector3();
  const gait: Gait = { metres: 0, stride: 0, vigour: 0 };
  let last = Number.NaN;
  let speed = 0;
  return (seconds) => {
    const dt = Math.min(LONGEST_FRAME, seconds - last);
    last = seconds;
    step.copy(body.position).sub(before);
    before.copy(body.position);
    if (!(dt > 0)) return gait;
    const ahead = step.x * Math.sin(body.rotation.y) + step.z * Math.cos(body.rotation.y);
    const gone = Math.abs(ahead) > PUT_ELSEWHERE ? 0 : ahead;
    speed += (Math.abs(gone) / dt - speed) * (1 - Math.exp(-10 * dt));
    gait.metres += gone;
    gait.stride += gone / THREE.MathUtils.lerp(SHORT, LONG, Math.min(1, speed / FULL_TROT));
    gait.vigour = THREE.MathUtils.smoothstep(speed, 0.1, 1.4);
    return gait;
  };
}

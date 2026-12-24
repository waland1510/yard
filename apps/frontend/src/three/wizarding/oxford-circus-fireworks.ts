import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { lit } from '../street-kit';

const LETTERS: Record<string, readonly number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  H: [17, 17, 17, 31, 17, 17, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  W: [17, 17, 17, 21, 21, 27, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  '?': [14, 17, 1, 2, 4, 0, 4],
  '!': [4, 4, 4, 4, 4, 0, 4],
  ' ': [0, 0, 0, 0, 0, 0, 0],
};
const WORDS = ['OOPS!', 'NEARLY', 'HA HA', 'WHAT?', 'SORRY', 'UM', 'BLAST!'];
const [GAP, SPARKS, SHOW] = [0.33, 70, 6.5];
const INKS = [0xffc45a, 0x8dff7a, 0xff7a5c, 0xc79bff, 0x7fd8ff].map((colour) => lit(colour, 3.4));

function spelt(word: string): THREE.Vector3[] {
  const dots: THREE.Vector3[] = [];
  [...word].forEach((letter, i) => {
    LETTERS[letter].forEach((row, down) => {
      for (let bit = 0; bit < 5; bit++)
        if (row & (16 >> bit)) dots.push(new THREE.Vector3((i - (word.length - 1) / 2) * 6 + bit - 2, 3 - down, 0));
    });
  });
  return dots.map((dot) => dot.multiplyScalar(GAP));
}

export const sparkle = () =>
  paintTexture(64, 64, (c) => {
    const soft = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    soft.addColorStop(0, '#ffffff');
    soft.addColorStop(0.3, '#ffffff');
    soft.addColorStop(0.55, '#5a5a5a');
    soft.addColorStop(1, '#000000');
    c.fillStyle = soft;
    c.fillRect(0, 0, 64, 64);
  });

/** Rockets that go up on either side by turns and burst into one more useless word. */
export function fireworks(group: THREE.Group, spark: THREE.Texture, sides: readonly THREE.Vector3[]) {
  const words = WORDS.map(spelt);
  const most = Math.max(...words.map((dots) => dots.length));
  const places = new THREE.BufferAttribute(new Float32Array((most + SPARKS) * 3), 3);
  const colours = new THREE.BufferAttribute(new Float32Array((most + SPARKS) * 3), 3);
  const cloud = new THREE.BufferGeometry();
  cloud.setAttribute('position', places);
  cloud.setAttribute('color', colours);
  const sky = new THREE.Points(
    cloud,
    new THREE.PointsMaterial({
      size: 0.5,
      map: spark,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    })
  );
  sky.name = 'useless-fireworks';
  sky.frustumCulled = false;
  group.add(sky);
  const [spot, ink] = [new THREE.Vector3(), new THREE.Color()];
  const { smoothstep } = THREE.MathUtils;
  return (time: number) => {
    const t = time + 2.4;
    const round = Math.floor(t / SHOW);
    const at = t % SHOW;
    const dots = words[round % words.length];
    const home = sides[round % sides.length];
    const [climb, spread, fall] = [
      smoothstep(at, 0, 0.9),
      1 - (1 - smoothstep(at, 0.9, 1.9)) ** 3,
      Math.max(0, at - 4.4),
    ];
    for (let i = 0; i < most + SPARKS; i++) {
      const loose = i - most;
      const lucky = (i * 0.618) % 1;
      if (loose >= 0) {
        const angle = i * 2.4;
        const reach = 3.6 * Math.sqrt((loose + 0.5) / SPARKS) * spread;
        spot.set(Math.cos(angle) * reach, Math.sin(angle) * reach * 0.8 - Math.max(0, at - 0.9) ** 2 * 0.5, -0.4);
      } else spot.copy(dots[i % dots.length]).multiplyScalar(spread);
      spot.y += (climb - 1) * 9 - fall * fall * (0.6 + lucky);
      spot.x += fall * (lucky - 0.5) * 1.4;
      spot.add(home);
      if (climb < 1) spot.y -= lucky * 1.1 * (1 - climb);
      places.setXYZ(i, spot.x, spot.y, spot.z);
      const fade = loose < 0 ? 1 - smoothstep(at, 4.2, 5.9) : 1 - smoothstep(at, 1.2, 2.6);
      const twinkle = 0.78 + 0.22 * Math.sin(t * 9 + i * 1.7);
      ink.copy(INKS[(round + (loose < 0 ? 0 : 2)) % INKS.length]).multiplyScalar(fade * twinkle);
      colours.setXYZ(i, ink.r, ink.g, ink.b);
    }
    places.needsUpdate = true;
    colours.needsUpdate = true;
  };
}

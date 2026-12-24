import * as THREE from 'three';

const ROOTS = new THREE.Color(0x8f6a34);
const GOLD = new THREE.Color(0xd9b26a);
const SUN = new THREE.Color(0xf0d9a0);

/** The crown is at the origin and the hair hangs along -Y. */
export function brushedHair(length: number) {
  const [around, down] = [84, 30];
  const positions: number[] = [];
  const colours: number[] = [];
  const index: number[] = [];
  const tone = new THREE.Color();
  for (let i = 0; i <= down; i++) {
    const v = i / down;
    const cap = Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, v / 0.3)) ** 2));
    const fall = v < 0.3 ? 0 : (v - 0.3) / 0.7;
    const body =
      0.093 * cap +
      0.03 * Math.sin(Math.min(1, fall * 1.25) * Math.PI * 0.5) -
      0.035 * Math.max(0, fall - 0.72) ** 1.4 * 4;
    for (let k = 0; k <= around; k++) {
      const turn = (k / around) * Math.PI * 2;
      const lock = turn * 9 + Math.sin(v * 7 + turn * 2) * 0.9;
      const strand = turn * 41 + Math.sin(v * 9 + turn * 3) * 1.6;
      const loose = fall ** 0.8;
      const wave = 0.009 * loose * Math.sin(v * 15 + Math.sin(turn * 3) * 0.9);
      const radius = body * (1 + loose * 0.07 * Math.sin(lock) + 0.012 * Math.sin(strand)) + wave;
      const ragged = fall > 0.9 ? 0.02 * Math.sin(lock * 1.3 + 1) * ((fall - 0.9) / 0.1) : 0;
      positions.push(
        Math.sin(turn) * radius,
        -v * length + 0.006 * cap - ragged,
        Math.cos(turn) * radius * 0.94 + 0.03 * loose
      );
      const shine = 0.5 + 0.5 * Math.sin(strand + lock * 0.5);
      const parting = v < 0.24 ? Math.exp(-((Math.sin(turn) * 9) ** 2)) * 0.6 : 0;
      const band = Math.exp(-(((v - 0.2) / 0.06) ** 2)) * 0.55 + Math.exp(-(((v - 0.52) / 0.08) ** 2)) * 0.3;
      tone.copy(ROOTS).lerp(GOLD, 0.3 + 0.5 * shine + 0.2 * fall - parting);
      tone.lerp(SUN, band * (0.4 + 0.6 * shine));
      tone.multiplyScalar(0.72 + 0.28 * (0.5 + 0.5 * Math.sin(lock)));
      colours.push(tone.r, tone.g, tone.b);
    }
    if (i === down) break;
    for (let k = 0; k < around; k++) {
      const a = i * (around + 1) + k;
      index.push(a, a + around + 1, a + 1, a + 1, a + around + 1, a + around + 2);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

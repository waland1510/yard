import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import type { CityStage } from '../city-look';
import { makeRng, pickFloat } from '../rng';

export function duskSky(hazeColour: number): THREE.CanvasTexture {
  const rng = makeRng(0x5c1);
  const haze = new THREE.Color(hazeColour).getStyle();
  const texture = paintTexture(1024, 512, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#0a0820');
    gradient.addColorStop(0.26, '#1c1650');
    gradient.addColorStop(0.39, '#452a78');
    gradient.addColorStop(0.46, '#8a4f8c');
    gradient.addColorStop(0.485, '#a8688f');
    // The ground ends short of the horizon, so the sky down there has to look like the haze over it.
    gradient.addColorStop(0.505, haze);
    gradient.addColorStop(0.64, haze);
    gradient.addColorStop(1, '#0d0a20');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 460; i++) {
      ctx.fillStyle = `rgba(236, 228, 255, ${pickFloat(rng, 0.15, 0.9)})`;
      const size = rng() < 0.1 ? 1.6 : 0.8;
      ctx.fillRect(rng() * 1024, rng() * 205, size, size);
    }
    for (let i = 0; i < 70; i++) {
      const [x, y] = [rng() * 1024, pickFloat(rng, 196, 247)];
      const [long, thick] = [pickFloat(rng, 40, 150), pickFloat(rng, 0.8, 2.6)];
      const wisp = ctx.createRadialGradient(0, 0, 0, 0, 0, long);
      const tint = y > 226 ? '232,150,160' : '150,110,190';
      wisp.addColorStop(0, `rgba(${tint},${pickFloat(rng, 0.12, 0.34)})`);
      wisp.addColorStop(1, `rgba(${tint},0)`);
      ctx.fillStyle = wisp;
      for (const wrap of [-1024, 0, 1024]) {
        ctx.setTransform(1, 0, 0, thick / long, x + wrap, y);
        ctx.fillRect(-long, -long, long * 2, long * 2);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
  });
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}

function moonTexture() {
  const rng = makeRng(0x300);
  return paintTexture(512, 512, (ctx) => {
    const glow = ctx.createRadialGradient(256, 256, 100, 256, 256, 256);
    glow.addColorStop(0, 'rgba(255,214,196,0.5)');
    glow.addColorStop(0.2, 'rgba(220,160,200,0.2)');
    glow.addColorStop(1, 'rgba(150,110,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 512);
    ctx.save();
    ctx.beginPath();
    ctx.arc(256, 256, 108, 0, Math.PI * 2);
    ctx.clip();
    const disc = ctx.createRadialGradient(220, 210, 10, 256, 256, 112);
    disc.addColorStop(0, '#fff6e2');
    disc.addColorStop(0.75, '#f6dfc4');
    disc.addColorStop(1, '#dcb6ae');
    ctx.fillStyle = disc;
    ctx.fillRect(140, 140, 232, 232);
    for (let i = 0; i < 34; i++) {
      const [turn, out] = [rng() * Math.PI * 2, Math.sqrt(rng()) * 100];
      const [x, y, r] = [256 + Math.cos(turn) * out, 256 + Math.sin(turn) * out, pickFloat(rng, 4, 34)];
      const sea = ctx.createRadialGradient(x, y, 0, x, y, r);
      sea.addColorStop(0, 'rgba(150,112,130,0.26)');
      sea.addColorStop(0.7, 'rgba(150,112,130,0.16)');
      sea.addColorStop(1, 'rgba(150,112,130,0)');
      ctx.fillStyle = sea;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  });
}

function moonrise(keep: CityStage['keep']) {
  const moon = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 76),
    new THREE.MeshBasicMaterial({
      map: keep(moonTexture()),
      transparent: true,
      depthWrite: false,
      fog: false,
      color: new THREE.Color(1.15, 1.1, 1.1),
    })
  );
  moon.name = 'moon';
  // Just behind the fells. Any further and the widest shots cut it off at the far plane.
  moon.position.set(-143, 36, -191);
  moon.lookAt(0, 26, 0);
  return moon;
}

function fells(hazeColour: number) {
  const rng = makeRng(0xfe11);
  const haze = new THREE.Color(hazeColour);
  /** Peaks of different heights with straight sides between them. */
  const ridge = (seed: number) => {
    const layers = [13, 31, 71].map((count, i) => ({
      count,
      share: [0.52, 0.32, 0.16][i],
      peaks: Array.from({ length: count }, () => pickFloat(rng, i ? 0 : 0.1, 1)),
      from: (seed * 0.37 + i * 0.41) % 1,
    }));
    return (turn: number) =>
      layers.reduce((sum, { count, share, peaks, from }) => {
        const along = ((turn / (Math.PI * 2) + from) % 1) * count;
        const [i, t] = [Math.floor(along), along % 1];
        return sum + share * THREE.MathUtils.lerp(peaks[i % count], peaks[(i + 1) % count], t);
      }, 0);
  };
  const [positions, colours]: [number[], number[]] = [[], []];
  const moon = new THREE.Vector3(0.55, 0.5, 0.67).normalize();
  const [around, rows] = [230, 5];
  const [rock, snow] = [new THREE.Color(0.03, 0.028, 0.055), new THREE.Color(0.3, 0.26, 0.4)];
  for (const { far, tall, mist } of [
    { far: 212, tall: 46, mist: 0.72 },
    { far: 160, tall: 23, mist: 0.52 },
  ]) {
    const crest = ridge(far);
    const spots = Array.from({ length: around * (rows + 1) }, (_, n) => {
      const [i, k] = [n % around, Math.floor(n / around)];
      const [up, turn] = [k / rows, ((i + (k % rows ? pickFloat(rng, -0.4, 0.4) : 0)) / around) * Math.PI * 2];
      const out = far - (1 - up) * tall * 1.15 + pickFloat(rng, -0.12, 0.12) * tall;
      const y =
        k === 0 ? -1 : crest((i / around) * Math.PI * 2) * tall * up * (k === rows ? 1 : pickFloat(rng, 0.78, 1.2));
      return new THREE.Vector3(Math.cos(turn) * out, y, Math.sin(turn) * out * 0.92);
    });
    const [side, other, normal, shade] = [
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Color(),
    ];
    const face = (corners: readonly THREE.Vector3[]) => {
      const [a, b, c] = corners;
      normal.crossVectors(side.copy(b).sub(a), other.copy(c).sub(a)).normalize();
      if (normal.y < 0) normal.negate();
      const middle = (a.y + b.y + c.y) / 3;
      const white = THREE.MathUtils.smoothstep(middle / tall + normal.y * 0.24, 0.62, 0.8);
      const light = 0.22 + 0.95 * Math.max(0, normal.dot(moon));
      for (const { x, y, z } of corners) {
        shade.copy(rock).lerp(snow, white).multiplyScalar(light);
        shade.lerp(haze, Math.max(mist, 1 - y / (tall * 0.3)));
        positions.push(x, y, z);
        colours.push(shade.r, shade.g, shade.b);
      }
    };
    for (let k = 0; k < rows; k++) {
      for (let i = 0; i < around; i++) {
        const [a, b] = [spots[k * around + i], spots[k * around + ((i + 1) % around)]];
        const [c, d] = [spots[(k + 1) * around + i], spots[(k + 1) * around + ((i + 1) % around)]];
        face([a, b, d]);
        face([a, d, c]);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })
  );
  mesh.name = 'fells';
  return mesh;
}

export function raiseHeavens({ group, keep }: CityStage, haze: number) {
  group.add(fells(haze), moonrise(keep));
}

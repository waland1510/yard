import * as THREE from 'three';
import type { Direction } from './directions';
import type { DistrictLook, Dressing } from './district-look';
import { markWater } from './mesh-flags';
import { noise } from './night-shaders';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { COURT_DEPTH, QUAY } from './street-ground';
import { buildHouse } from './street-houses';
import { lit, type StreetKit } from './street-kit';
import { PAVEMENT_Y, QUADRANTS, quadrantDirs, rotYForDirection } from './street-plan';
import { BESIDE_RIVER, mouthOf, type StreetSite } from './street-site';
import { openWater, TIDEWAY } from './water-surface';

const FAR_BANK = 88;
const HALF_WIDTH = 120;
const WATER_Y = 0.008;
const GRANITE = 0xa29c90;
const IRON = 0x1c2422;
const WEED = 0x343d1f;
const DAMP = 0x837d70;
const PARAPET = 0.42;
/** Must line up with the pier that `buildRiverPier` in london-stops.ts places. */
const GANGWAY = { from: 4.5, to: 7.5 };
const LAMPS = [-15.2, -6.4, 9.6, 17.6];
const FAR_LAMPS = { gap: 9, each: 8 };

function bankLength(site: StreetSite, dir: Direction, side: 1 | -1): number {
  const yaw = rotYForDirection(dir);
  const beside = { x: Math.round(Math.cos(yaw) * side), z: Math.round(-Math.sin(yaw) * side) };
  const next = QUADRANTS.flatMap(quadrantDirs).find((other) => {
    const at = rotYForDirection(other);
    return Math.round(Math.sin(at)) === beside.x && Math.round(Math.cos(at)) === beside.z;
  });
  const mouth = next && mouthOf(site, next);
  if (mouth === 'road') return BESIDE_RIVER - 0.1;
  return mouth === 'court' ? COURT_DEPTH : QUAY;
}

/** `kit.box` has no back face, so this turns the frame until the front faces the junction. */
function facingJunction(kit: StreetKit, draw: () => void) {
  kit.at(0, 0, 0, Math.PI, draw);
}

function parapet(kit: StreetKit, from: number, to: number) {
  const length = to - from;
  const middle = (from + to) / 2;
  facingJunction(kit, () => {
    kit.box('wall', GRANITE, [-middle, 0, -QUAY], [length, PARAPET, 0.44]);
    kit.box('trim', 0xb8b2a5, [-middle, PARAPET, -QUAY], [length, 0.08, 0.54]);
  });
  const rail = PARAPET + 0.72;
  for (const y of kit.fine ? [rail, rail - 0.2, PARAPET + 0.16] : [rail]) {
    kit.rod('solid', IRON, [from, y, QUAY], [to, y, QUAY], y === rail ? 0.035 : 0.018);
  }
  const posts = Math.max(1, Math.round(length / 1.6));
  for (let i = 0; i <= posts; i++) {
    const x = from + (length * i) / posts;
    kit.rod('solid', IRON, [x, PARAPET, QUAY], [x, rail + 0.06, QUAY], 0.035);
    if (!kit.fine || i === posts) continue;
    for (let k = 1; k < 8; k++) {
      const bar = x + (length / posts) * (k / 8);
      kit.rod('trim', IRON, [bar, PARAPET + 0.14, QUAY], [bar, rail - 0.18, QUAY], 0.011);
    }
  }
}

export function buildEmbankment(
  kit: StreetKit,
  look: DistrictLook,
  dressing: Dressing,
  site: StreetSite,
  { dir, nodeId }: { dir: Direction; nodeId: number }
) {
  const [left, right] = [bankLength(site, dir, -1), bankLength(site, dir, 1)];
  if (site.rivers.has(dir)) {
    parapet(kit, -left, GANGWAY.from);
    parapet(kit, GANGWAY.to, right);
  } else parapet(kit, -left, right);
  for (const x of LAMPS) {
    if (x < -left || x > right) continue;
    kit.at(x, PAVEMENT_Y, QUAY - 0.62, Math.PI, () => {
      dressing.lamp(kit, true);
      kit.light({ ...look.lamps, hooded: true }, [0, 3.9, 0]);
    });
  }
  const rng = makeRng(nodeId * 2719 + 5);
  facingJunction(kit, () => {
    const long = HALF_WIDTH * 1.5;
    kit.box('wall', GRANITE, [0, 0, -FAR_BANK - 0.5], [long, 1.3, 1]);
    if (!kit.fine) return;
    for (const [y, h, top] of [
      [0, 0.45, WEED],
      [0.45, 0.4, DAMP],
    ] as const)
      kit.sheet('trim', WEED, [-long / 2, y, 0.03 - FAR_BANK], [long, 0, 0], [0, h, 0], top);
  });
  let x = -HALF_WIDTH * 0.72;
  while (x < HALF_WIDTH * 0.72) {
    const house = dressing.house(rng);
    kit.at(x + house.width / 2, 0, FAR_BANK + 5, Math.PI, () => buildHouse(kit, house, rng, false));
    x += house.width + (rng() < 0.2 ? 4 : 0);
  }
  if (!look.night) return;
  const glow = lit(look.lamps.colour, 1.8);
  for (let i = -FAR_LAMPS.each; i <= FAR_LAMPS.each; i++)
    kit.box('glow', glow, [i * FAR_LAMPS.gap, 3.1, FAR_BANK - 0.2], [0.34, 0.34, 0.34]);
}

export interface RiverWater {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  time: { value: number };
}

/** Works in world positions, so that two rivers show no seam where they meet. */
function paintedRiver(surface: THREE.BufferGeometry, { night, lamps, water }: DistrictLook, time: { value: number }) {
  return new THREE.Mesh(
    surface,
    new THREE.ShaderMaterial({
      fog: true,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        time,
        silt: { value: new THREE.Color(water?.silt ?? (night ? 0x182636 : 0x3f5148)) },
        lamplight: { value: lit(lamps.colour, night ? 1 : 0) },
      },
      vertexShader: `
        varying vec3 at;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.);
          at = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: `
        varying vec3 at;
        uniform float time, fogNear, fogFar;
        uniform vec3 fogColor, silt, lamplight;
        ${noise}
        // Waves too small for the screen would only sparkle.
        float waves(vec2 p, float footprint) {
          return (noiseAt(p) - .5) * (1. - smoothstep(.5, 1.6, footprint));
        }
        void main() {
          vec3 away = at - cameraPosition;
          float range = length(away.xz);
          vec2 way = away.xz / range + 1e-5;
          vec2 p = at.xz;
          float pixel = length(fwidth(p));
          float swell = waves(p * .16 + vec2(time * .11, time * .07), pixel * .16);
          float chop = waves(p * .53 + vec2(-time * .31, time * .23) + swell, pixel * .53);
          float ripple = waves(p * 1.9 + vec2(time * .6, -time * .8) + chop, pixel * 1.9);
          ripple += .6 * waves(p * 5.3 + vec2(-time * 1.7, time * 1.3) + ripple, pixel * 5.3);
          float tilt = swell * .5 + chop * .7 + ripple * .6;
          float facing = clamp(-away.y / range + .1 + tilt * .22, 0., 1.);
          float mirror = .03 + .97 * pow(1. - facing, 5.);
          vec3 sky = fogColor * mix(vec3(1.), vec3(.42, .58, .82), smoothstep(-.35, .45, tilt));
          vec2 bank = (${FAR_BANK}. * sign(way) - p) / way;
          float reach = max(0., min(bank.x, bank.y));
          vec2 hit = p + way * reach;
          float along = (bank.x < bank.y ? hit.y : hit.x) + (chop + ripple) * 5.;
          float lamp = abs(mod(along + ${FAR_LAMPS.gap / 2}, ${FAR_LAMPS.gap}.) - ${FAR_LAMPS.gap / 2});
          float streak = exp(-lamp * 1.6) * step(abs(along), ${FAR_LAMPS.gap * (FAR_LAMPS.each + 0.5)});
          sky += lamplight * streak * smoothstep(8., 60., range) * smoothstep(-.1, .25, tilt);
          vec3 colour = mix(silt * max(.2, .85 + 2.8 * tilt), sky, mirror);
          gl_FragColor = vec4(mix(colour, fogColor, smoothstep(fogNear, fogFar, range)), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
}

const facing = (dir: Direction) => rotYForDirection(dir) + Math.PI;

/** Two rivers that meet overlap: one is `sunk` a little below the other, and both share a `current`. */
export function riverWater(
  look: DistrictLook,
  dir: Direction,
  sunk: number,
  quality: QualityTier,
  { shore = QUAY, current = dir }: { shore?: number; current?: Direction } = {}
): RiverWater {
  const time = { value: 0 };
  const body = look.water?.body ?? TIDEWAY;
  const surface = new THREE.PlaneGeometry(HALF_WIDTH * 2, FAR_BANK - shore)
    .rotateX(-Math.PI / 2)
    .translate(0, WATER_Y - sunk, -(FAR_BANK + shore) / 2)
    .rotateY(facing(dir));
  const along = facing(current);
  const mesh =
    quality === 'high'
      ? openWater('street-river', surface, {
          body,
          bank: FAR_BANK,
          chop: 0.11,
          flow: [0.45 * Math.cos(along), 0.45 * Math.sin(along)],
          time,
        })
      : paintedRiver(surface, look, time);
  mesh.name = 'street-river';
  markWater(mesh);
  mesh.receiveShadow = true;
  return { mesh, time };
}

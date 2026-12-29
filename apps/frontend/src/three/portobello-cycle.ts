import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CROSSING, MARKET_LOOP } from '../core/portobello-waltz';
import { basketTerrier, TERRIER_NECK } from './basket-terrier';
import { bearing, type Vec } from './figure-maths';
import { markRestless } from './mesh-flags';
import type { QualityTier } from './post-processing';
import { Mannequin } from './street-mannequin';
import { Puppets } from './street-puppets';
import { castAs } from './street-stance';
import {
  AXLES,
  BASKET,
  CRANK,
  GRIP,
  SADDLE,
  townFrame,
  townPedal,
  townWheel,
  WHEEL,
  wickerBasket,
} from './town-bicycle';

const SPEED = { stroll: 2.37, ride: 4.6, gains: 0.6 } as const;
const STROLLS = 3;
const GEAR = 0.45;
const SIDES = [-1, 1] as const;

/** Across the pavement, down the kerb onto the road, through the barrier and round the corner behind the last house. */
const WAY = [
  [7.637, 0],
  [7.637, 23],
  [7.4, 25],
  [4.6, 33.4],
  [4.4, 35.6],
  [4.4, 42.6],
  [4.7, 44],
  [5.6, 45],
  [7.1, 45.4],
  [30, 45.4],
] as const;
const [PLAZA, STREET] = [0.084, 0.012];
const DOWN = { from: 26, to: 31.5 } as const;

const legs = WAY.slice(1).map(([x, z], i) => {
  const [fromX, fromZ] = WAY[i];
  return { x: fromX, z: fromZ, dx: x - fromX, dz: z - fromZ, long: Math.hypot(x - fromX, z - fromZ) };
});

/** Metres from the middle of the market, by the clock. Each rider is out of sight before the next one comes. */
function ridden(seconds: number): number {
  const since = Math.abs(seconds);
  const gaining = (SPEED.ride - SPEED.stroll) / SPEED.gains;
  const rushed = Math.min(gaining, Math.max(0, since - STROLLS));
  const cruised = Math.max(0, since - STROLLS - gaining);
  const metres = SPEED.stroll * (since - cruised) + (SPEED.gains / 2) * rushed ** 2 + SPEED.ride * cruised;
  return Math.sign(seconds) * metres;
}

function along(metres: number): readonly [x: number, z: number] {
  let left = Math.abs(metres);
  const leg = legs.find(({ long }, i) => {
    if (left <= long || i === legs.length - 1) return true;
    left -= long;
    return false;
  });
  if (!leg) return WAY[0];
  const share = left / leg.long;
  return [leg.x + leg.dx * share, Math.sign(metres) * (leg.z + leg.dz * share)];
}

const TURNS = 0.9;

/** In the frame of the set, whose x runs south and whose z runs west. */
function placeAt(metres: number) {
  const [[x, z], before, after] = [metres, metres - TURNS, metres + TURNS].map(along);
  const [ahead, aside] = [after[1] - before[1], before[0] - after[0]];
  const height = THREE.MathUtils.lerp(PLAZA, STREET, THREE.MathUtils.smoothstep(Math.abs(z), DOWN.from, DOWN.to));
  return { x: z, y: height, z: -x, yaw: Math.atan2(-aside, ahead) };
}

const RIDER = castAs('woman', {
  cut: 'coat',
  scale: 1,
  coat: 0xc58a17,
  shirt: 0xb9402f,
  trim: 0xe4ddcf,
  legs: 0x253454,
  shoes: 0x5a2f1c,
  skin: 0xb77f5c,
  hair: 0x3a2116,
  hairstyle: 'bun',
  scarf: 0xa82230,
  hat: { kind: 'helmet', colour: 0xb3202c },
});

function streamer() {
  const long = 0.56;
  const geometry = new THREE.PlaneGeometry(long, 0.105, 18, 1).translate(-long / 2, 0, 0);
  const cloth = new THREE.MeshStandardMaterial({ color: 0xa82230, side: THREE.DoubleSide, roughness: 0.9 });
  cloth.userData.surface = 'none';
  const mesh = new THREE.Mesh(geometry, cloth);
  const { position, uv } = geometry.attributes;
  const flutter = (t: number) => {
    for (let i = 0; i < position.count; i++) {
      const u = -position.getX(i);
      const wave = Math.sin(15 * u - 9 * t);
      position.setY(i, (uv.getY(i) - 0.5) * 0.105 + u * (0.11 * wave - 0.24));
      position.setZ(i, u * 0.09 * Math.sin(11 * u - 7.3 * t + uv.getY(i)));
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  return { mesh, flutter };
}

interface Bicycle {
  frame: THREE.Group;
  wheels: readonly THREE.Object3D[];
  shoes: readonly THREE.Object3D[];
  pup: THREE.Object3D;
  scarf: THREE.Object3D;
}

function bicycle(name: string): Bicycle {
  const frame = new THREE.Group();
  frame.name = name;
  function part([x, y, z]: Vec, named = '') {
    const object = new THREE.Object3D();
    object.position.set(x, y, z);
    object.name = named;
    frame.add(object);
    return object;
  }
  return {
    frame,
    wheels: AXLES.map((x) => part([x, WHEEL, 0], 'cycle-wheel')),
    shoes: SIDES.map((side) => part([0, 0, side * CRANK.side], 'cycle-shoe')),
    pup: part([BASKET.x + TERRIER_NECK[0], BASKET.y + TERRIER_NECK[1], 0], 'basket-terrier'),
    scarf: part([-0.16, 1.685, 0.03]),
  };
}

export function portobelloCycle(parent: THREE.Group, quality: QualityTier = 'high') {
  const grain = quality === 'high' ? 'near' : 'far';
  const bikes = ['market-cycle', 'market-cycle-far'].map(bicycle);
  parent.add(...bikes.map(({ frame }) => frame));
  const finish = (roughness: number) => {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness });
    material.userData.surface = 'none';
    return material;
  };
  const enamel = finish(0.32);
  const plain = finish(0.62);

  const drawn: { mesh: THREE.InstancedMesh; parts: readonly THREE.Object3D[] }[] = [];
  function draw(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    of: (bike: Bicycle) => readonly THREE.Object3D[]
  ) {
    const parts = bikes.flatMap(of);
    const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    markRestless(mesh);
    parent.add(mesh);
    drawn.push({ mesh, parts });
  }
  draw(townFrame(grain, [0.01, 0.12, 0.1]), enamel, ({ frame }) => [frame]);
  draw(townWheel(grain), plain, ({ wheels }) => wheels);
  draw(townPedal(grain), plain, ({ shoes }) => shoes);
  const { chest, head } = basketTerrier(grain);
  const load = [wickerBasket(grain), chest].map((geometry) => geometry.translate(BASKET.x, BASKET.y, 0));
  const joined = mergeGeometries(load);
  if (joined) for (const each of load) each.dispose();
  for (const geometry of joined ? [joined] : load) draw(geometry, plain, ({ frame }) => [frame]);
  draw(head, plain, ({ pup }) => [pup]);
  const { mesh: cloth, flutter } = streamer();
  draw(cloth.geometry, cloth.material, ({ scarf }) => [scarf]);

  const puppets = new Puppets();
  const riders = bikes.map(() => ({
    rider: new Mannequin(puppets, RIDER),
    arms: SIDES.map(() => puppets.piece('limb', 0x8d9095, 'metal')),
  }));
  puppets.raise(parent, grain, { mixed: true });

  function ride({ rider, arms }: (typeof riders)[number], pedal: number, t: number) {
    const { rig } = rider;
    const rock = Math.sin(pedal);
    const lean = 0.27;
    rig.trunk(
      [0.014 * rock, SADDLE.y + 0.09, SADDLE.x - 0.014],
      bearing(lean * 0.5, 0, 0.05 * rock),
      bearing(lean, 0.02 * rock, -0.02 * rock)
    );
    for (const i of [0, 1] as const) {
      const side = i ? -1 : 1;
      const turn = pedal + (i ? Math.PI : 0);
      const at: Vec = [
        side * CRANK.side,
        CRANK.y + CRANK.reach * Math.sin(turn),
        CRANK.x + CRANK.reach * Math.cos(turn),
      ];
      puppets.rod(arms[i], [side * 0.075, CRANK.y, CRANK.x], [side * 0.075, at[1], at[2]], 0.011);
      const tilt = 0.16 + 0.2 * Math.sin(turn + 0.7);
      rig.leg(i, [side * 0.105, at[1] + 0.105 + 0.1 * Math.sin(tilt), at[2] - 0.1], tilt, 0.05);
      rig.arm(i, [side * (GRIP.side - 0.005), GRIP.y + 0.045, GRIP.x - 0.075], 1.6, [side * 0.7, -0.8, -0.35]);
    }
    const seen = Math.exp(-((t - 0.4) ** 2) * 0.9);
    rider.face(bearing(0.05, -0.75 * seen, -0.05 * seen));
    rider.darken(0, 0.02, 0.32, 1.02);
  }

  const at = new THREE.Matrix4();
  return (t: number) => {
    const since = THREE.MathUtils.euclideanModulo(t - CROSSING + MARKET_LOOP / 2, MARKET_LOOP) - MARKET_LOOP / 2;
    flutter(t);
    for (const [n, seconds] of [since, since > 0 ? since - MARKET_LOOP : since + MARKET_LOOP].entries()) {
      const { frame, wheels, shoes, pup } = bikes[n];
      const travel = ridden(seconds);
      const { x, y, z, yaw } = placeAt(travel);
      frame.position.set(x, y, z);
      frame.rotation.y = yaw;
      const rotation = -travel / WHEEL;
      for (const wheel of wheels) wheel.rotation.z = rotation;
      const pedal = rotation * GEAR;
      for (const [i, shoe] of shoes.entries()) {
        const turn = pedal + (i ? Math.PI : 0);
        shoe.position.x = CRANK.x + CRANK.reach * Math.cos(turn);
        shoe.position.y = CRANK.y + CRANK.reach * Math.sin(turn);
      }
      pup.rotation.y = -0.168 - 0.902 * Math.exp(-travel * travel * 0.245);
      pup.rotation.z = 0.05 * Math.sin(7 * t);
      riders[n].rider.stand(x, y, z, yaw + Math.PI / 2);
      ride(riders[n], pedal, seconds);
      frame.updateMatrix();
      for (const part of frame.children) part.updateMatrix();
    }
    for (const { mesh, parts } of drawn) {
      for (const [i, part] of parts.entries()) {
        const { parent: frame } = part;
        mesh.setMatrixAt(i, frame === parent || !frame ? part.matrix : at.multiplyMatrices(frame.matrix, part.matrix));
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    puppets.commit();
  };
}

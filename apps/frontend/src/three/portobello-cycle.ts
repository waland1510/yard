import * as THREE from 'three';
import { CROSSING, MARKET_LOOP } from '../core/portobello-waltz';
import { basketTerrier, TERRIER_NECK } from './basket-terrier';
import { bearing, type Vec } from './figure-maths';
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

const SPEED = 2.37;
const ROAD = 0.084;
const LANE = -7.637;
const GEAR = 0.45;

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

export function portobelloCycle(parent: THREE.Group, quality: QualityTier = 'high') {
  const grain = quality === 'high' ? 'near' : 'far';
  const bike = new THREE.Group();
  bike.name = 'market-cycle';
  parent.add(bike);
  const finish = (roughness: number) => {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness });
    material.userData.surface = 'none';
    return material;
  };
  const enamel = finish(0.32);
  const plain = finish(0.62);

  function part<T extends THREE.Object3D>(object: T, at: Vec, name = ''): T {
    object.position.set(...at);
    object.name = name;
    bike.add(object);
    return object;
  }
  part(new THREE.Mesh(townFrame(grain, [0.01, 0.12, 0.1]), enamel), [0, 0, 0]);
  const tyres = townWheel(grain);
  const wheels = AXLES.map((x) =>
    part(new THREE.Group().add(new THREE.Mesh(tyres, plain)), [x, WHEEL, 0], 'cycle-wheel')
  );
  part(new THREE.Mesh(wickerBasket(grain), plain), [BASKET.x, BASKET.y, 0]);
  const tread = townPedal(grain);
  const pedals = [-1, 1].map((side) => part(new THREE.Mesh(tread, plain), [0, 0, side * CRANK.side], 'cycle-shoe'));
  const { chest, head } = basketTerrier(grain);
  part(new THREE.Mesh(chest, plain), [BASKET.x, BASKET.y, 0]);
  const pup = part(
    new THREE.Group().add(new THREE.Mesh(head, plain)),
    [BASKET.x + TERRIER_NECK[0], BASKET.y + TERRIER_NECK[1], 0],
    'basket-terrier'
  );
  const { mesh: scarf, flutter } = streamer();
  part(scarf, [-0.16, 1.685, 0.03]);
  bike.traverse((child) => {
    child.castShadow = child instanceof THREE.Mesh;
    child.receiveShadow = child instanceof THREE.Mesh;
  });

  const puppets = new Puppets();
  const rider = new Mannequin(puppets, RIDER);
  const arms = [0, 1].map(() => puppets.piece('limb', 0x8d9095, 'metal'));
  puppets.raise(parent, grain, { mixed: true });

  function ride(pedal: number, t: number) {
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

  return (t: number) => {
    const since = THREE.MathUtils.euclideanModulo(t - CROSSING + MARKET_LOOP / 2, MARKET_LOOP) - MARKET_LOOP / 2;
    const travel = SPEED * since;
    const size = 1 - THREE.MathUtils.smoothstep(Math.abs(travel), 18, 21);
    bike.position.set(travel, ROAD, LANE);
    bike.scale.setScalar(size);
    const rotation = -travel / WHEEL;
    for (const wheel of wheels) wheel.rotation.z = rotation;
    const pedal = rotation * GEAR;
    for (const [i, mesh] of pedals.entries()) {
      const turn = pedal + (i ? Math.PI : 0);
      mesh.position.x = CRANK.x + CRANK.reach * Math.cos(turn);
      mesh.position.y = CRANK.y + CRANK.reach * Math.sin(turn);
    }
    pup.rotation.y = -0.168 - 0.902 * Math.exp(-travel * travel * 0.245);
    pup.rotation.z = 0.05 * Math.sin(7 * t);
    flutter(t);
    rider.stand(travel, ROAD, LANE, Math.PI / 2, size);
    ride(pedal, since);
    puppets.commit();
  };
}

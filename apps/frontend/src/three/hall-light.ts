import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBatch } from './mesh-batch';
import { neighbour } from './neighbour';
import { INDOORS } from './set-kit';
import { frameOf } from './station-indoors';
import type { StillLook, StillPose } from './still-figure';
import { type Layer, type Point, StreetKit } from './street-kit';

type Rgb = readonly [r: number, g: number, b: number];

/** The lamps hang in the frame of the kit that the light is given to. */
export interface HallLight {
  lamps: readonly Point[];
  even: Rgb;
  lamp: Rgb;
  reach: number;
  dusk?: { front: number; deep: number };
}

const WHITE = new THREE.Color(1, 1, 1);
const STILL = new THREE.Matrix4();
const KEEPS_ITS_LIGHT: ReadonlySet<Layer> = new Set(['glow', 'pane', 'cutout', 'mark', INDOORS]);

type Falls = (spot: THREE.Vector3, facing: THREE.Vector3) => THREE.Color;

function falling(kit: StreetKit, { lamps, even, lamp, reach, dusk }: HallLight): Falls {
  const spots = lamps.map((at) => kit.world(...at));
  const out = kit.world(0, 0, 1).sub(kit.world(0, 0, 0));
  const [over, light] = [new THREE.Vector3(), new THREE.Color()];
  return (spot, facing) => {
    let key = 0;
    for (const at of spots) {
      const far = over.subVectors(at, spot).length();
      key += Math.max(0, facing.dot(over) / far) / (1 + (far / reach) ** 2);
    }
    const all = 1 + 0.35 * facing.y + 0.55 * Math.max(0, facing.dot(out));
    const left = dusk ? 1 - THREE.MathUtils.clamp((dusk.front - spot.z) / dusk.deep, 0, 1) * 0.4 : 1;
    const [r, g, b] = [0, 1, 2].map((i) => left * (even[i] * all + lamp[i] * key));
    return light.setRGB(r, g, b);
  };
}

function eachCorner(part: THREE.BufferGeometry, falls: Falls, take: (i: number, light: THREE.Color) => void) {
  const { position, normal } = part.attributes;
  const [spot, facing] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < position.count; i++) {
    spot.fromBufferAttribute(position, i);
    take(i, falls(spot, facing.fromBufferAttribute(normal, i)));
  }
}

const lampLit = () =>
  new THREE.ShaderMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec3 lamplight;
      varying vec3 vShade;
      void main() {
        vShade = color * lamplight;
        vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
        gl_Position = projectionMatrix * mvPosition;
        if ( dot( normalMatrix * normal, mvPosition.xyz ) > 0.0 ) gl_Position.z += 4e-6 * gl_Position.w;
      }`,
    fragmentShader: `
      varying vec3 vShade;
      void main() {
        gl_FragColor = vec4( vShade, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

export class LampLit {
  private readonly parts: THREE.BufferGeometry[] = [];

  draw(kit: StreetKit, light: HallLight, draw: (own: StreetKit) => void) {
    const own = new StreetKit(kit.fine, kit.extra);
    own.start(frameOf(kit));
    draw(own);
    const falls = falling(kit, light);
    for (const [layer, batch] of own.layers) {
      if (KEEPS_ITS_LIGHT.has(layer)) {
        kit.layer(layer).join(batch);
        continue;
      }
      const part = batch.geometry();
      const lamplight = new Float32Array(part.attributes.position.count * 3);
      eachCorner(part, falls, (i, colour) => {
        colour.toArray(lamplight, i * 3);
      });
      part.deleteAttribute('uv');
      this.parts.push(part.setAttribute('lamplight', new THREE.BufferAttribute(lamplight, 3)));
    }
    kit.lamps.push(...own.lamps);
  }

  come(group: THREE.Group) {
    if (this.parts.length === 0) return;
    const room = new THREE.Mesh(mergeGeometries(this.parts), lampLit());
    for (const part of this.parts) part.dispose();
    room.material.userData.surface = 'none';
    room.name = 'set-lamplit';
    group.add(room);
  }
}

export class IndoorPeople {
  private readonly batch = new MeshBatch();

  add(kit: StreetKit, light: HallLight, look: StillLook, pose: StillPose, at: Point, yaw: number) {
    const place = frameOf(kit).multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(...at));
    const falls = falling(kit, light);
    for (const part of neighbour(look, pose, kit.fine ? 'near' : 'far')) {
      const { color } = part.applyMatrix4(place).attributes;
      eachCorner(part, falls, (i, { r, g, b }) => {
        color.setXYZ(i, color.getX(i) * r, color.getY(i) * g, color.getZ(i) * b);
      });
      this.batch.add(part, STILL, WHITE);
      part.dispose();
    }
  }

  come(group: THREE.Group) {
    if (this.batch.empty) return;
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    material.userData.surface = 'none';
    const people = new THREE.Mesh(this.batch.geometry(), material);
    people.name = 'life-indoors';
    group.add(people);
  }
}

export interface Lamplight {
  room: LampLit;
  people: IndoorPeople;
}

export const lamplight = (): Lamplight => ({ room: new LampLit(), people: new IndoorPeople() });

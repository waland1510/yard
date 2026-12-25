import * as THREE from 'three';
import { lathed, type Profile } from '../lathe';
import { MeshBatch } from '../mesh-batch';
import { dollPaint } from './film-dusk';
import { SITES, type Site } from './film-map';

export type Point = readonly [x: number, y: number, z: number];

/** One unit across, centred, facing z. */
const heartOutline = new THREE.Shape()
  .moveTo(0, -0.48)
  .bezierCurveTo(-0.16, -0.28, -0.5, -0.12, -0.5, 0.16)
  .bezierCurveTo(-0.5, 0.48, -0.12, 0.5, 0, 0.24)
  .bezierCurveTo(0.12, 0.5, 0.5, 0.48, 0.5, 0.16)
  .bezierCurveTo(0.5, -0.12, 0.16, -0.28, 0, -0.48);

const starOutline = () =>
  new THREE.Shape(
    Array.from({ length: 10 }, (_, i) => {
      const [r, a] = [i % 2 ? 0.22 : 0.5, (i * Math.PI) / 5 + Math.PI / 2];
      return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
    })
  );

const solid = (shape: THREE.Shape, curveSegments: number) =>
  new THREE.ExtrudeGeometry(shape, { depth: 1, curveSegments, bevelEnabled: false }).translate(0, 0, -0.5);

function shapes(fine: boolean) {
  const round = fine ? 20 : 10;
  return {
    box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    drum: new THREE.CylinderGeometry(1, 1, 1, round).translate(0, 0.5, 0),
    cone: new THREE.ConeGeometry(1, 1, fine ? 14 : 8, 1, true).translate(0, 0.5, 0),
    pyramid: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0),
    rod: new THREE.CylinderGeometry(1, 1, 1, fine ? 6 : 4, 1, true).translate(0, 0.5, 0),
    ball: new THREE.SphereGeometry(1, fine ? 16 : 9, fine ? 11 : 6),
    bead: new THREE.OctahedronGeometry(1, fine ? 1 : 0),
    ring: new THREE.TorusGeometry(1, 0.1, fine ? 6 : 4, fine ? 28 : 14).rotateX(Math.PI / 2),
    heart: solid(heartOutline, fine ? 6 : 3),
    star: solid(starOutline(), 1),
  };
}

type ShapeName = keyof ReturnType<typeof shapes>;

export class Toybox {
  private readonly parts: ReturnType<typeof shapes>;
  private readonly plaster = new MeshBatch();
  private readonly neon = new MeshBatch();
  private frame = new THREE.Matrix4();
  private readonly place = new THREE.Object3D();
  private readonly tone = new THREE.Color();

  constructor(readonly fine: boolean) {
    this.parts = shapes(fine);
  }

  at([x, y, z]: Point, turn: number, size: number, build: () => void) {
    const before = this.frame;
    this.frame = before
      .clone()
      .multiply(new THREE.Matrix4().makeTranslation(x, y, z))
      .multiply(new THREE.Matrix4().makeRotationY(turn))
      .multiply(new THREE.Matrix4().makeScale(size, size, size));
    build();
    this.frame = before;
  }

  on(site: Site, turn: number, size: number, build: () => void) {
    const { x, z } = SITES[site];
    this.at([x, 0, z], turn, size, build);
  }

  private add(shape: THREE.BufferGeometry, colour: number, strength: number) {
    this.place.updateMatrix();
    this.tone.set(colour);
    const batch = strength > 0 ? this.neon : this.plaster;
    if (strength > 0) this.tone.multiplyScalar(strength);
    batch.add(shape, this.place.matrix.premultiply(this.frame), this.tone);
  }

  /** `strength` above 0 lights it from within. */
  model(shape: THREE.BufferGeometry, colour: number, at: Point, size: Point, tilt: Point = [0, 0, 0], strength = 0) {
    this.place.position.set(...at);
    this.place.rotation.set(...tilt);
    this.place.scale.set(...size);
    this.add(shape, colour, strength);
  }

  put(shape: ShapeName, colour: number, at: Point, size: Point, tilt?: Point, strength?: number) {
    this.model(this.parts[shape], colour, at, size, tilt, strength);
  }

  box = (colour: number, at: Point, size: Point, strength?: number) =>
    this.put('box', colour, at, size, undefined, strength);
  drum = (colour: number, at: Point, radius: number, tall: number, strength?: number) =>
    this.put('drum', colour, at, [radius, tall, radius], undefined, strength);
  cone = (colour: number, at: Point, radius: number, tall: number) =>
    this.put('cone', colour, at, [radius, tall, radius]);
  ball = (colour: number, at: Point, size: Point) => this.put('ball', colour, at, size);
  bead = (colour: number, at: Point, radius: number, strength?: number) =>
    this.put('bead', colour, at, [radius, radius, radius], undefined, strength);
  ring = (colour: number, at: Point, radius: number, tall: number, strength?: number) =>
    this.put('ring', colour, at, [radius, tall, radius], undefined, strength);

  rod(colour: number, from: Point, to: Point, radius: number, strength = 0) {
    const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
    const along = b.sub(a);
    this.place.position.copy(a);
    this.place.scale.set(radius, along.length(), radius);
    this.place.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, along.normalize());
    this.add(this.parts.rod, colour, strength);
  }

  turned(profile: Profile, colour: number, at: Point = [0, 0, 0], size = 1) {
    const made = lathed(profile, this.fine ? 22 : 11);
    this.model(made, colour, at, [size, size, size]);
    made.dispose();
  }

  around(count: number, visit: (x: number, z: number, angle: number, i: number) => void) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      visit(Math.cos(angle), Math.sin(angle), angle, i);
    }
  }

  /** Everything put in so far, as one or two meshes. The box is spent afterwards. */
  unpack(name: string): THREE.Group {
    const group = new THREE.Group();
    group.name = name;
    const { plaster, neon } = this.shapes();
    if (plaster) group.add(new THREE.Mesh(plaster, dollPaint()));
    if (neon) group.add(new THREE.Mesh(neon, dollPaint({ shine: 1 })));
    for (const mesh of group.children) mesh.name = name;
    return group;
  }

  shapes() {
    for (const part of Object.values(this.parts)) part.dispose();
    return {
      plaster: this.plaster.empty ? null : this.plaster.geometry(),
      neon: this.neon.empty ? null : this.neon.geometry(),
    };
  }
}

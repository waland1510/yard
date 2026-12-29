import * as THREE from 'three';
import { type Layer, type Point, type Shade, type StreetKit, shade } from './street-kit';
import { type Outline, rectangle, rounded, type Shell, type ShellFace, wheelCuts, wheelHem } from './vehicle-shell';

const HERE = new THREE.Matrix4();
const TYRE = new THREE.CylinderGeometry(1, 1, 1, 14).rotateZ(Math.PI / 2);
const TREAD = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).rotateZ(Math.PI / 2);
const FACE = new THREE.CircleGeometry(1, 14);
const FLAT_DOWN = 1 / Math.cos(Math.PI / 8);
const PLAIN_TREAD = new THREE.CylinderGeometry(FLAT_DOWN, FLAT_DOWN, 1, 8, 1, true)
  .rotateY(Math.PI / 8)
  .rotateZ(Math.PI / 2);
const PLAIN_FACE = new THREE.CircleGeometry(FLAT_DOWN, 8).rotateZ(Math.PI / 8);
const HOOP = new THREE.TorusGeometry(1, 0.07, 4, 18).rotateY(Math.PI / 2);
const HEAD = new THREE.CircleGeometry(1, 9);
const RUBBER = 0x111113;

export const BRASS = 0xd0a044;
const [STEEL, GLASS] = [0x8f9399, 0x2c3641];
export const FLANKS: readonly ShellFace[] = ['left', 'right'];

const halved = (outline: Outline): Outline =>
  outline.flatMap(([a, b], i) => {
    const [c, d] = outline[(i + 1) % outline.length];
    return [
      [a, b],
      [(a + c) / 2, (b + d) / 2],
    ] as const;
  });

export interface Wheels {
  axles: readonly number[];
  radius: number;
  track: number;
  wall?: Shade;
  hub?: Shade;
}

interface Bodywork {
  wheels?: Wheels | readonly Wheels[];
  sill?: number;
  skirt?: readonly [height: number, colour: Shade];
  curve?: 1 | 2;
  /** Heights at which the front starts to lean. Without them it would lean from the sill up on the low tier. */
  bends?: readonly number[];
}

/** Only for vehicles that stay at least 8 m away and are never entered. */
export class TrafficWorks {
  constructor(
    readonly kit: StreetKit,
    readonly fine: boolean
  ) {}

  lay(layer: Layer, colour: Shade, geometry: THREE.BufferGeometry) {
    this.kit.layer(layer).add(geometry, HERE, shade(colour));
    geometry.dispose();
  }

  body(
    shell: Shell,
    colour: Shade,
    { wheels = [], sill = shell.spec.bottom, skirt, curve = 2, bends = [] }: Bodywork = {}
  ) {
    const { fine } = this;
    const { bottom, top, rear, front } = shell.spec;
    const waist = bottom + (top - bottom) * 0.62;
    const running = [wheels].flat();
    const arches = running.flatMap(({ axles, radius }) => axles.map((z) => ({ z, y: radius, radius: radius * 1.18 })));
    const cut = arches.length > 0 && fine;
    const skin = shell.skin({
      x: fine ? [0] : [],
      y: [...(skirt ? [skirt[0] - 0.004, skirt[0] + 0.004] : []), ...(fine ? [waist] : bends)],
      z: cut ? wheelCuts(arches, 4) : [rear / 2, ...(fine ? [0] : []), front / 2],
      curve: fine ? curve : 1,
      hem: cut ? wheelHem(arches, sill) : undefined,
      hemTop: waist,
      sheet: (face, _, height) => [0, face === 'top' ? 9 : height],
    });
    if (skirt) {
      const [low, high] = [shade(skirt[1]), shade(colour)];
      const { uv } = skin.attributes;
      const tones = new Float32Array(uv.count * 3);
      for (let i = 0; i < uv.count; i++) (uv.getY(i) < skirt[0] ? low : high).toArray(tones, i * 3);
      skin.setAttribute('color', new THREE.BufferAttribute(tones, 3));
      this.lay('solid', 0xffffff, skin);
    } else this.lay('solid', colour, skin);
    for (const each of running) {
      const { axles, radius, track } = each;
      for (const z of axles)
        this.kit.slab('solid', 0x08080a, [0, radius + 0.1, z], [track * 2 - 0.2, radius * 1.9, radius * 2.2]);
      this.roll(each);
    }
  }

  panel(shell: Shell, colour: Shade) {
    if (this.fine) {
      this.body(shell, colour, { curve: 1 });
      return;
    }
    const { width, bottom, top, rear, front } = shell.spec;
    this.kit.box('solid', colour, [0, bottom, (rear + front) / 2], [width, top - bottom, front - rear]);
  }

  roll({ axles, radius, track, wall, hub = STEEL }: Wheels) {
    const { kit, fine } = this;
    const solid = kit.layer('solid');
    for (const z of axles)
      for (const side of [-1, 1]) {
        const at = new THREE.Matrix4().makeScale(0.22, radius, radius).setPosition(side * (track - 0.11), radius, z);
        solid.add(fine ? TREAD : PLAIN_TREAD, at, shade(RUBBER));
        const put = (out: number, r: number, colour: Shade) =>
          kit.shape(
            fine ? FACE : PLAIN_FACE,
            'solid',
            colour,
            [side * (track + out), radius, z],
            [r, r, 1],
            [0, (side * Math.PI) / 2, 0]
          );
        put(0, radius, RUBBER);
        if (!fine) continue;
        if (wall) put(0.006, radius * 0.82, wall);
        put(0.012, radius * 0.58, hub);
        put(0.02, radius * 0.18, wall ?? 0x3b3d42);
      }
  }

  spoked(z: number, radius: number, track: number, paint: Shade, spokes = 5) {
    for (const side of [-1, 1]) {
      const x = side * track;
      if (!this.fine) {
        const disc = new THREE.Matrix4().makeScale(0.06, radius, radius).setPosition(x, radius, z);
        this.kit.layer('solid').add(TYRE, disc, shade(paint));
        continue;
      }
      const at = new THREE.Matrix4().makeScale(0.9, radius * 0.95, radius * 0.95).setPosition(x, radius, z);
      this.kit.layer('solid').add(HOOP, at, shade(paint));
      for (let i = 0; i < spokes; i++)
        this.kit.slab('solid', paint, [x, radius, z], [0.035, radius * 1.86, 0.045], [(i / spokes) * Math.PI, 0, 0]);
      this.kit.ball('solid', BRASS, [x + side * 0.03, radius, z], [0.06, 0.075, 0.075]);
    }
    if (this.fine) this.kit.rod('solid', 0x1a1512, [-track, radius, z], [track, radius, z], 0.035);
  }

  /** A pane on a strongly bent body needs more corners, or its middle sinks into the paint. */
  glass(shell: Shell, face: ShellFace, outline: Outline, light?: Shade, isBent = false) {
    const { fine } = this;
    const corners = !isBent ? outline : fine ? rounded(outline, 0.04, 2, 0.16) : halved(outline);
    const [bent, flat] = fine ? [0.016, 0.012] : [0.042, 0.026];
    const pane = shell.patch(face, corners, isBent ? bent : flat, isBent ? 2 : 1);
    this.lay(light === undefined ? 'solid' : 'glow', light ?? GLASS, pane);
  }

  line(shell: Shell, face: ShellFace, outline: Outline, colour: Shade, radius = 0.012, closed = false) {
    if (this.fine) this.lay('solid', colour, shell.bead(face, outline, radius, { sides: 3, closed }));
  }

  door(
    shell: Shell,
    face: ShellFace,
    [from, low, to, high]: readonly [number, number, number, number],
    handle: number
  ) {
    if (!this.fine) return;
    this.line(shell, face, rectangle(from, low, to, high), 0x0c0c0e, 0.007, true);
    const grip = new THREE.BoxGeometry(0.15, 0.03, 0.03);
    this.lay('solid', STEEL, grip.applyMatrix4(shell.seat(face, handle, high - 0.16, 0.02)));
  }

  passenger(shell: Shell, face: ShellFace, a: number, sill: number, tone: Shade = 0x35261f, size = 1) {
    if (!this.fine) return;
    const place = (y: number, w: number, h: number) =>
      HEAD.clone()
        .applyMatrix4(new THREE.Matrix4().makeScale(w * size, h * size, 1))
        .applyMatrix4(shell.seat(face, a, sill + y * size, 0.022));
    this.lay('solid', tone, place(0.33, 0.085, 0.11));
    const half = new THREE.CircleGeometry(1, 8, 0, Math.PI).scale(0.19 * size, 0.23 * size, 1);
    this.lay('solid', tone, half.applyMatrix4(shell.seat(face, a, sill, 0.02)));
  }

  sitter([x, y, z]: Point, coat: Shade, skin: Shade, hat?: Shade) {
    const { kit, fine } = this;
    if (!fine) {
      kit.box('solid', coat, [x, y, z], [0.36, 0.52, 0.26]);
      kit.box('solid', skin, [x, y + 0.54, z], [0.18, 0.22, 0.18]);
      return;
    }
    kit.ball('solid', coat, [x, y + 0.26, z], [0.19, 0.3, 0.14]);
    kit.ball('solid', skin, [x, y + 0.66, z + 0.01], [0.085, 0.115, 0.1]);
    for (const side of [-1, 1])
      kit.rod('solid', coat, [x + side * 0.17, y + 0.42, z], [x + side * 0.12, y + 0.22, z + 0.34], 0.05);
    if (hat === undefined) kit.ball('solid', 0x3a2418, [x, y + 0.71, z - 0.02], [0.095, 0.1, 0.105]);
    else {
      kit.post('solid', hat, [x, y + 0.73, z], 0.15, 0.02);
      kit.post('solid', hat, [x, y + 0.74, z], 0.09, 0.13);
    }
  }

  lamps(shell: Shell, x: number, y: number, size: number) {
    for (const side of [-1, 1])
      for (const [face, colour] of [
        ['front', 0xfff3cf],
        ['rear', 0xff2a20],
      ] as const) {
        const r = face === 'front' ? size : size * 0.7;
        const at = shell.seat(face, side * x, y, 0.02);
        if (this.fine) this.lay('solid', STEEL, new THREE.RingGeometry(r * 0.95, r * 1.25, 9).applyMatrix4(at));
        this.lay('glow', colour, new THREE.CircleGeometry(r, this.fine ? 9 : 5).applyMatrix4(at));
      }
  }

  bumper(z: number, y: number, wide: number, colour: Shade = STEEL) {
    if (!this.fine) return;
    this.kit.box('solid', colour, [0, y, z], [wide, 0.1, 0.08]);
  }
}

import * as THREE from 'three';
import { type Cut, figureBody } from './figure-bodies';
import { BONES, RESTS } from './figure-bones';
import { DYE_SLOTS, figureMaterials, LEDGER_WIDTH, WEAVES, type Weave } from './figure-cloth';
import type { Bearing, Vec } from './figure-maths';
import type { Grain } from './figure-sculpt';
import type { Steps } from './in-turns';
import { type CloseUps, COPIES } from './street-close-ups';

interface Batch {
  shape: string;
  model: (grain: Grain) => THREE.BufferGeometry;
  rows: number[];
  matrices: Float32Array;
  mesh: THREE.InstancedMesh | null;
}

export interface Body {
  batch: Batch;
  index: number;
  row: number;
}

interface Raising {
  fine: boolean;
  casts: boolean;
  name: (shape: string) => string;
  closeUps?: CloseUps | null;
}

export class Figures {
  private readonly batches = new Map<string, Batch>();
  private readonly dyes: { colours: readonly THREE.Color[]; weave: number }[] = [];
  private pages = new Float32Array(0);
  private ledger: THREE.DataTexture | null = null;
  private cloth: THREE.Material | null = null;

  body(cut: Cut, colours: readonly number[], weave: Weave = 'plain'): Body {
    return this.enrol(cut, (grain) => figureBody(cut, grain), colours, weave);
  }

  enrol(shape: string, model: Batch['model'], colours: readonly number[], weave: Weave = 'plain'): Body {
    let batch = this.batches.get(shape);
    if (!batch) {
      batch = { shape, model, rows: [], matrices: new Float32Array(0), mesh: null };
      this.batches.set(shape, batch);
    }
    const row = this.dyes.length;
    this.dyes.push({ colours: colours.map((colour) => new THREE.Color(colour)), weave: WEAVES[weave] });
    batch.rows.push(row);
    return { batch, index: batch.rows.length - 1, row };
  }

  *raise(group: THREE.Group, grain: Grain, { fine, casts, name, closeUps }: Raising): Steps<void> {
    if (this.dyes.length === 0) return;
    this.pages = new Float32Array(LEDGER_WIDTH * this.dyes.length * 4);
    this.dyes.forEach(({ colours, weave }, row) => {
      const at = (row * LEDGER_WIDTH + BONES * 3) * 4;
      colours.forEach((colour, i) => colour.toArray(this.pages, at + i * 4));
      this.pages[at + DYE_SLOTS * 4] = weave;
    });
    const ledger = new THREE.DataTexture(this.pages, LEDGER_WIDTH, this.dyes.length, THREE.RGBAFormat, THREE.FloatType);
    ledger.needsUpdate = true;
    const { cloth, shadow } = figureMaterials(ledger, fine);
    const drawn = ({ shape, model }: Batch, how: Grain, rows: Float32Array) => {
      const geometry = model(how);
      geometry.setAttribute('row', new THREE.InstancedBufferAttribute(rows, 1));
      const mesh = new THREE.InstancedMesh(geometry, cloth, rows.length);
      mesh.name = name(shape);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.customDepthMaterial = shadow;
      mesh.castShadow = casts;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      return mesh;
    };
    for (const batch of this.batches.values()) {
      const mesh = drawn(batch, grain, new Float32Array(batch.rows));
      const shown = mesh.instanceMatrix.array as Float32Array;
      shown.fill(0);
      batch.matrices = closeUps ? new Float32Array(shown.length) : shown;
      closeUps?.watch({
        body: true,
        matrices: batch.matrices,
        shown,
        fine: () => drawn(batch, 'near', new Float32Array(COPIES)),
        dress: ({ geometry }, slot, index) => {
          geometry.attributes.row.setX(slot, batch.rows[index]).needsUpdate = true;
        },
      });
      batch.mesh = mesh;
      group.add(mesh);
      yield;
    }
    this.ledger = ledger;
    this.cloth = cloth;
  }

  root({ batch, index }: Body, x: number, y: number, z: number, sin: number, cos: number, size: number) {
    batch.matrices.set(
      [cos * size, 0, -sin * size, 0, 0, size, 0, 0, sin * size, 0, cos * size, 0, x, y, z, 1],
      index * 16
    );
  }

  hide({ batch, index }: Body) {
    batch.matrices.fill(0, index * 16, index * 16 + 16);
  }

  /** The point is in the figure's own space, not the world's. */
  bone({ row }: Body, bone: number, [x, y, z]: Vec, [left, up, front]: Bearing, rest: Vec = RESTS[bone]) {
    const { pages } = this;
    const at = (row * LEDGER_WIDTH + bone * 3) * 4;
    for (let i = 0; i < 3; i++) {
      const to = i === 0 ? x : i === 1 ? y : z;
      pages[at + i * 4] = left[i];
      pages[at + i * 4 + 1] = up[i];
      pages[at + i * 4 + 2] = front[i];
      pages[at + i * 4 + 3] = to - left[i] * rest[0] - up[i] * rest[1] - front[i] * rest[2];
    }
  }

  commit() {
    if (this.ledger) this.ledger.needsUpdate = true;
    for (const { mesh } of this.batches.values()) if (mesh) mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const { mesh } of this.batches.values()) {
      mesh?.geometry.dispose();
      mesh?.dispose();
    }
    this.cloth?.dispose();
  }
}

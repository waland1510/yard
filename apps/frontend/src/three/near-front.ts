import * as THREE from 'three';
import { MeshBatch, type UvRect } from './mesh-batch';
import { makeRng } from './rng';
import type { Outlook } from './room-glass';
import { type Layer, type Point, type Shade, StreetKit, shade } from './street-kit';

const AXES: readonly Point[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

function frameOf(kit: StreetKit): THREE.Matrix4 {
  const middle = kit.world(0, 0, 0);
  const [x, y, z] = AXES.map(([right, up, out]) => kit.world(right, up, out).sub(middle));
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(middle);
}

class RoomsOnly extends StreetKit {
  constructor(private readonly street: StreetKit) {
    super(true, makeRng(street.stalls.length * 7907 + 5));
    this.start(frameOf(street));
  }

  override room(outlook: Outlook, at: Point, size: readonly [width: number, height: number], luck = this.extra()) {
    this.street.glazing.pane(frameOf(this), outlook, at, size, luck);
  }

  override seenFrom() {
    return 0;
  }

  override stall() {
    return undefined;
  }

  override light() {
    return undefined;
  }

  protected override place() {
    return undefined;
  }
}

class Share extends StreetKit {
  private readonly spare = new MeshBatch();
  private placed = 0;

  constructor(
    private readonly whole: StreetKit,
    private readonly part: number,
    private readonly parts: number
  ) {
    super(true, whole.extra);
    this.start(frameOf(whole));
  }

  override seenFrom() {
    return 0;
  }

  override layer(name: Layer): MeshBatch {
    return this.part === 0 ? this.whole.layer(name) : this.spare;
  }

  protected override place(
    source: THREE.BufferGeometry,
    layer: Layer,
    colour: Shade,
    matrix: THREE.Matrix4,
    rect?: UvRect
  ) {
    if (this.placed++ % this.parts === this.part) this.whole.layer(layer).add(source, matrix, shade(colour), rect);
  }
}

/** The sketch must go with the last part, or a stall would be seen half built. */
export function inParts(
  kit: StreetKit,
  parts: number,
  draw: (kit: StreetKit) => void,
  { plain, afar }: { plain?: boolean; afar?: StreetKit } = {}
): void {
  if (kit instanceof Share) {
    draw(kit);
    return;
  }
  const last = parts - 1;
  for (let part = 0; part <= last; part++)
    kit.stall(
      (own) => {
        if (own.seenFrom() === 0) draw(new Share(own, part, parts));
        else if (part === last) draw(own);
      },
      { plain, afar: part === last ? afar : undefined }
    );
}

export const partsOf = (width: number): number => Math.max(1, Math.ceil(width / 1.8));

/** The farthest `reach` in landmarks.ts plus `COMES_NEAR` in stall-keeper.ts. */
const WALKED_TO = 59;

/** `draw` must use only its own kit, and with `rooms` its sketch must hide the rooms behind it. */
export function onApproach(
  kit: StreetKit,
  draw: (kit: StreetKit, close: boolean) => void,
  { parts = 1, rooms = false }: { parts?: number; rooms?: boolean } = {}
): void {
  if (!kit.fine || kit.seenFrom() > WALKED_TO) {
    draw(kit, false);
    return;
  }
  const before = kit.stalls.length;
  inParts(kit, parts, (own) => draw(own, own.seenFrom() === 0), { afar: new StreetKit(true, kit.extra, true) });
  if (rooms && kit.stalls.length > before) draw(new RoomsOnly(kit), true);
}

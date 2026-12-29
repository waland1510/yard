import * as THREE from 'three';
import { isAlive } from '../repaint';
import { boardSheet } from '../signboards';
import type { Stage } from '../world-set';

type Board = Parameters<typeof boardSheet>[0][string];

interface Boards {
  books: Board;
  records: Board;
  bakery: Board;
  street: Board;
  /** Wide enough for the painted shops of the plain tier. */
  title: (text: 'books' | 'records' | 'bakery') => THREE.Texture;
  plate: () => THREE.Texture;
}

const EYE = 1.34;

export const isUpright = () => window.innerHeight > window.innerWidth;

interface Hung {
  y: number;
  z: number;
  wide: number;
  high: number;
}

/** London's trees each hold a bough into an upright picture, so there the name hangs before the boughs, looking as big. */
export function beforeTheBoughs(board: Hung): Hung {
  if (!isUpright()) return board;
  const near = 0.66;
  const { y, z, wide, high } = board;
  return { y: EYE + (y - EYE) * near, z: z * near, wide: wide * near, high: high * near };
}

const isSheet = (map: THREE.Texture | null, w: number, h: number) =>
  map?.image instanceof HTMLCanvasElement && map.image.width === w && map.image.height === h;

/** The clocks and paintings of the antiques stall lie on the foot of London's sheet of shop names. */
const stallPictures = (sheet: THREE.Texture | null): Board => ({
  tall: 192,
  paint: (ctx, w, h) => {
    if (sheet?.image instanceof HTMLCanvasElement)
      ctx.drawImage(sheet.image, 0, sheet.image.height - h, w, h, 0, 0, w, h);
  },
});

/** London paints its shop names on pictures of its own; these are the same pictures with other names on them. */
export function hangBoards({ london, keep, fine }: Stage, boards: Boards) {
  if (fine) {
    const pane = london.getObjectByName('set-pane');
    if (!(pane instanceof THREE.Mesh && pane.material instanceof THREE.MeshStandardMaterial)) return;
    const { books, records, bakery, street } = boards;
    pane.material.map = keep(
      boardSheet({ books, records, bakery, street, bits: stallPictures(pane.material.map) }).texture
    );
    return;
  }
  const at = new THREE.Matrix4();
  london.traverse((part) => {
    if (!(part instanceof THREE.InstancedMesh && part.material instanceof THREE.MeshBasicMaterial)) return;
    const { material } = part;
    if (isSheet(material.map, 1280, 256)) material.map = keep(boards.plate());
    if (!isSheet(material.map, 1536, 192)) return;
    part.getMatrixAt(0, at);
    const x = at.elements[12];
    material.map = keep(boards.title(Math.abs(x) < 1 ? 'books' : x > 0 ? 'records' : 'bakery'));
  });
}

/** The plain tier repeats boxes instead of joining them, so there whole boxes go, judged by their middles. */
export function clearBoxes(london: THREE.Group, gone: (x: number, y: number, z: number) => boolean) {
  const at = new THREE.Matrix4();
  london.traverse((part) => {
    if (!(part instanceof THREE.InstancedMesh) || isAlive(part)) return;
    let kept = 0;
    for (let i = 0; i < part.count; i++) {
      part.getMatrixAt(i, at);
      if (gone(at.elements[12], at.elements[13], at.elements[14])) continue;
      part.setMatrixAt(kept++, at);
    }
    if (kept === 0) part.visible = false;
    part.count = Math.max(1, kept);
  });
}

import { beam } from './front-shapes';
import type { UvRect } from './mesh-batch';
import type { Painter, StreetAtlas } from './street-atlas';
import type { Shade, StreetKit } from './street-kit';
import { PICTURE, type PicturePainter, teaFirst, theatre, wanted } from './tube-art';

const FACES = { wanted, 'tea-first': teaFirst, theatre } as const;
const SHAPE = PICTURE.height / PICTURE.width;
const FRAME = 0.055;

const printed =
  (paint: PicturePainter, shine: number): Painter =>
  (ctx, glow, w, h) => {
    for (const layer of [ctx, glow]) {
      if (layer === glow) layer.globalAlpha = shine;
      layer.scale(w / PICTURE.width, h / PICTURE.height);
      paint(layer);
    }
  };

/** None of them names a town: they hang in every world. */
export function posterCells(atlas: StreetAtlas, width: number, shine = 0.3): readonly UvRect[] {
  return Object.entries(FACES).map(([name, paint]) =>
    atlas.cell(`poster-${name}`, width, Math.round(width * SHAPE), printed(paint, shine))
  );
}

export function framedPrint(kit: StreetKit, print: UvRect, x: number, y: number, width: number, frame: Shade) {
  const [half, high] = [width / 2, width * SHAPE];
  kit.pane(print, x, y, 0.02, width, high);
  for (const edge of [
    [x - half - FRAME, y - FRAME, x + half + FRAME, y],
    [x - half - FRAME, y + high, x + half + FRAME, y + high + FRAME],
    [x - half - FRAME, y, x - half, y + high],
    [x + half, y, x + half + FRAME, y + high],
  ] as const)
    beam(kit, 'trim', frame, edge, 0, 0.05);
}

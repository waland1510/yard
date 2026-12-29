export interface Place {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function packed(sizes: readonly (readonly [w: number, h: number])[], width: number, gutter: number) {
  const places: Place[] = new Array(sizes.length);
  const order = sizes.map((_, i) => i).sort((a, b) => sizes[b][1] - sizes[a][1]);
  let [x, y, row] = [0, 0, 0];
  for (const i of order) {
    const [w, h] = sizes[i];
    if (x + w > width) [x, y, row] = [0, y + row, 0];
    places[i] = { x, y, w, h };
    row = Math.max(row, h + gutter);
    x += w + gutter;
  }
  return { places, height: y + row };
}

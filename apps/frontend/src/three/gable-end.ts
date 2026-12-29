import { type Hole, ledge, pierced, TRIANGLE, wallSkin } from './front-shapes';
import { type Shade, type StreetKit, wallUv } from './street-kit';

export interface GableEnd {
  deep: number;
  eaves: number;
  rise: number;
  set: number;
  wall: Shade;
  trim: Shade;
  floors?: readonly number[];
  holes?: readonly Hole[];
}

export function gableEnd(
  kit: StreetKit,
  { deep, eaves, rise, set, wall, trim, floors = [], holes = [] }: GableEnd
): void {
  const roof = deep - set * 2;
  pierced(deep, eaves, holes, wallSkin(kit, wall));
  kit.shape(TRIANGLE, 'wall', wall, [0, eaves, 0], [roof, rise, 1], [0, 0, 0], wallUv(0, eaves, roof, eaves + rise));
  for (const y of floors) ledge(kit, trim, [0, y - 0.09, 0], [deep, 0.18, 0.1]);
  ledge(kit, trim, [0, eaves - 0.2, 0], [deep, 0.24, 0.16]);
  for (const end of [-1, 1])
    kit.slab(
      'trim',
      trim,
      [(end * roof) / 4, eaves + rise / 2 + 0.08, 0],
      [Math.hypot(roof / 2, rise) + 0.12, 0.12, 0.36],
      [0, 0, -end * Math.atan2(rise, roof / 2)]
    );
}
